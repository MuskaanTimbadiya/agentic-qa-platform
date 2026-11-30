// @ts-check
import fs from 'fs';
import path from 'path';
import { generateContentWithFallback } from './gemini-client.js';

/**
 * Defect Root Cause Analysis (RCA) & Diagnostics Agent
 * Analyzes automated test failures, classifies failure types, identifies root cause,
 * and generates actionable remediation diffs and JIRA defect drafts.
 */
export class DefectRcaAgent {
  constructor(options = {}) {
    this.rootDir = options.rootDir || process.cwd();
  }

  /**
   * Automatically extracts the latest failure context from reports/index.html
   * @returns {{ testTitle: string, errorMessage: string, stackTrace: string, file: string } | null}
   */
  getLatestFailureFromReport() {
    const reportPath = path.join(this.rootDir, 'reports', 'index.html');
    if (!fs.existsSync(reportPath)) return null;

    try {
      const html = fs.readFileSync(reportPath, 'utf8');

      // Look for critical exception sections in report
      const errorRegex = /<div class="defect-message">([\s\S]*?)<\/div>/g;
      const match = errorRegex.exec(html);

      const titleMatch = html.match(/<span class="test-item-title">([\s\S]*?)<\/span>/);
      const fileMatch = html.match(/data-file="([\s\S]*?)"/);

      if (match) {
        const rawErr = match[1].replace(/<[^>]+>/g, '').trim();
        return {
          testTitle: titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : 'Latest Failed Scenario',
          errorMessage: rawErr.split('\n')[0] || rawErr,
          stackTrace: rawErr,
          file: fileMatch ? fileMatch[1] : 'tests/suite.spec.js',
        };
      }
    } catch {
      // Fallback
    }
    return null;
  }

  /**
   * Perform comprehensive RCA analysis
   * @param {object} input
   * @param {string} [input.errorMessage]
   * @param {string} [input.stackTrace]
   * @param {string} [input.testTitle]
   * @param {string} [input.file]
   * @param {string} [input.context]
   */
  async analyze(input = {}) {
    const data = input && typeof input === 'object' ? input : {};
    let errorMessage = String(data.errorMessage || '').trim();
    let stackTrace = String(data.stackTrace || '').trim();
    let testTitle = String(data.testTitle || '').trim();
    let file = String(data.file || '').trim();

    // Auto-detect failure from report if none provided
    if (!errorMessage && !stackTrace) {
      const detected = this.getLatestFailureFromReport();
      if (detected) {
        testTitle = detected.testTitle;
        errorMessage = detected.errorMessage;
        stackTrace = detected.stackTrace;
        file = detected.file;
      } else {
        errorMessage = 'AssertionError: API returned status code 503 instead of expected 200';
        stackTrace = 'at Object.<anonymous> (tests/api/api.spec.js:22:31)';
        testTitle = 'GET all products list';
        file = 'tests/api/api.spec.js';
      }
    }

    const systemPrompt = `You are an elite QA Automation & Reliability Architect specializing in Root Cause Analysis (RCA) for Playwright test automation frameworks in multinational corporations (MNC).
Your task is to analyze the failure, diagnose the precise root cause, classify the failure category (PRODUCT_BUG, SELECTOR_DRIFT, ENVIRONMENT_TIMEOUT, API_CONTRACT_DRIFT, TEST_DATA_DRIFT, or FLAKINESS), and provide concrete code fixes and a JIRA defect ticket.
Respond in strict JSON with keys:
{
  "defectCategory": "PRODUCT_BUG" | "SELECTOR_DRIFT" | "ENVIRONMENT_TIMEOUT" | "API_CONTRACT_DRIFT" | "TEST_DATA_DRIFT" | "FLAKINESS",
  "confidenceScore": number (0-100),
  "rootCauseSummary": "Concise 1-2 sentence root cause",
  "detailedTechnicalAnalysis": "In-depth explanation",
  "actionableRemediation": "Exact code change or configuration fix needed",
  "jiraTicket": {
    "summary": "[BUG] Summary",
    "severity": "CRITICAL" | "MAJOR" | "MINOR",
    "priority": "P1" | "P2" | "P3",
    "component": "E2E Automation / Checkout",
    "stepsToReproduce": ["Step 1", "Step 2"],
    "expectedBehavior": "...",
    "actualBehavior": "..."
  }
}`;

    const userPrompt = `Analyze this Playwright test failure:
Test Scenario: "${testTitle}"
Spec File: "${file}"
Error Message:
${errorMessage}

Stack Trace / Failure Log:
${stackTrace}
`;

    let aiResult = null;
    try {
      aiResult = await generateContentWithFallback(userPrompt, systemPrompt, { temperature: 0.2 });
    } catch {
      // Fallback
    }

    if (aiResult?.content) {
      try {
        const cleaned = aiResult.content.replace(/```json\n?|\n?```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        return {
          success: true,
          agent: 'DefectRcaAgent',
          modelUsed: aiResult.modelUsed,
          isAiFallback: aiResult.isFallback,
          analysis: parsed,
        };
      } catch {
        // Fall through to heuristic engine
      }
    }

    // High-Precision Offline Heuristic Rule Engine
    return {
      success: true,
      agent: 'DefectRcaAgent',
      modelUsed: 'offline-heuristic-engine',
      isAiFallback: true,
      analysis: this.runOfflineHeuristic(errorMessage, stackTrace, testTitle, file),
    };
  }

  /**
   * Deterministic Offline Rule-Based Fallback Engine
   */
  runOfflineHeuristic(errorMessage, stackTrace, testTitle, file) {
    let category = 'PRODUCT_BUG';
    let confidence = 85;
    let summary = 'Execution failed due to unexpected application response or assertion mismatch.';
    let remediation = 'Inspect application logs and verify state expectations.';
    let severity = 'MAJOR';

    const errLower = (errorMessage + ' ' + stackTrace).toLowerCase();

    if (errLower.includes('unexpected token \'<\'') || errLower.includes('<!doctype') || errLower.includes('is not valid json')) {
      category = 'API_GATEWAY_INTERCEPTION';
      confidence = 96;
      summary = 'Backend API returned an HTML document (Cloudflare / WAF challenge or 503/502 Gateway page) instead of valid JSON.';
      remediation = 'Inject realistic browser headers (User-Agent, Accept) into HTTP context and configure automated HTML payload detection with exponential backoff retries.';
      severity = 'CRITICAL';
    } else if (errLower.includes('net::err_name_not_resolved') || errLower.includes('timeout') || errLower.includes('econnrefused')) {
      category = 'ENVIRONMENT_TIMEOUT';
      confidence = 95;
      summary = 'Network or connection timeout encountered while reaching endpoint.';
      remediation = 'Verify target host availability, DNS resolution, and ensure sandbox or proxy permits outbound traffic.';
      severity = 'CRITICAL';
    } else if (errLower.includes('waiting for locator') || errLower.includes('strict mode violation') || errLower.includes('element is not visible')) {
      category = 'SELECTOR_DRIFT';
      confidence = 90;
      summary = 'Element selector could not resolve to a visible interactable node in the DOM.';
      remediation = 'Update locator in pages/*.json to utilize user-facing getByRole, text anchor, or resilient data attributes.';
      severity = 'MAJOR';
    } else if (errLower.includes('cannot find module') || errLower.includes('enoent')) {
      category = 'TEST_DATA_DRIFT';
      confidence = 95;
      summary = 'Module or fixture file path resolution failure, often caused by case-sensitivity or missing import.';
      remediation = 'Verify exact file casing on disk and normalize import paths in spec file.';
      severity = 'CRITICAL';
    } else if (errLower.includes('responsecode') || errLower.includes('404') || errLower.includes('500') || errLower.includes('400')) {
      category = 'API_CONTRACT_DRIFT';
      confidence = 92;
      summary = 'Backend REST API endpoint returned unexpected HTTP status or payload schema mismatch.';
      remediation = 'Verify API payload parameters and ensure test user account is dynamically provisioned prior to invocation.';
      severity = 'MAJOR';
    }

    return {
      defectCategory: category,
      confidenceScore: confidence,
      rootCauseSummary: summary,
      detailedTechnicalAnalysis: `The failure originated in ${file} during "${testTitle}". Error trace indicates: ${errorMessage.substring(0, 200)}.`,
      actionableRemediation: remediation,
      jiraTicket: {
        summary: `[${category}] ${testTitle} - ${errorMessage.substring(0, 60)}`,
        severity,
        priority: severity === 'CRITICAL' ? 'P1' : 'P2',
        component: file.includes('api') ? 'REST API Contracts' : 'E2E Web UI',
        stepsToReproduce: [
          `Execute test: npx playwright test ${file} -g "${testTitle}"`,
          'Observe failure step',
          'Inspect network and console logs',
        ],
        expectedBehavior: 'Scenario executes to completion with all assertions passing.',
        actualBehavior: errorMessage,
      },
    };
  }
}
