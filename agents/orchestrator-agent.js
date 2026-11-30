// @ts-check
import { DefectRcaAgent } from './rca-agent.js';
import { SelfHealingAgent } from './self-healing-agent.js';
import { TestGeneratorAgent } from './test-generator-agent.js';
import { QualityGateAgent } from './quality-gate-agent.js';
import { generateContentWithFallback, MODEL_FALLBACK_LADDER } from './gemini-client.js';

/**
 * QA Orchestrator Agent
 * Master coordinator managing the autonomous subagent squad:
 * - DefectRcaAgent (Failure Diagnosis & JIRA Synthesis)
 * - SelfHealingAgent (Selector Drift & Resilient Healing)
 * - TestGeneratorAgent (Natural Language to POM Playwright Spec)
 * - QualityGateAgent (SLA Compliance & Release Sign-Off)
 */
export class QaOrchestratorAgent {
  constructor(options = {}) {
    this.rootDir = options.rootDir || process.cwd();
    this.subagents = {
      rca: new DefectRcaAgent({ rootDir: this.rootDir }),
      heal: new SelfHealingAgent({ rootDir: this.rootDir }),
      generate: new TestGeneratorAgent({ rootDir: this.rootDir }),
      audit: new QualityGateAgent({ rootDir: this.rootDir }),
    };
  }

  /**
   * Returns metadata about the active subagent squad
   */
  getSquadStatus() {
    return {
      orchestrator: 'QaOrchestratorAgent',
      fallbackLadder: MODEL_FALLBACK_LADDER,
      subagents: [
        { id: 'defect-rca-agent', name: 'Defect RCA & Diagnostics', role: 'Failure Root Cause Analysis & JIRA Ticket Generation' },
        { id: 'self-healing-agent', name: 'Self-Healing Locators', role: 'Selector Drift Repair & Playwright Candidate Ranking' },
        { id: 'test-generator-agent', name: 'Scenario Authoring', role: 'Natural Language to Production POM Spec Synthesis' },
        { id: 'quality-gate-agent', name: 'Release Quality Gate', role: 'SLA Threshold Auditing & Deployment Sign-Off Scoring' },
      ],
    };
  }

  /**
   * Autonomous Workflow 1: End-to-End Failure Triage & Self-Healing
   * Coordinates RCA -> Self-Healing (if selector drift) -> Quality Gate Impact Assessment
   * @param {object} [input={}]
   */
  async triageAndHeal(input = {}) {
    const startTime = Date.now();
    const trace = [];

    // Step 1: Execute RCA Subagent
    trace.push({ step: 'RCA_ANALYSIS', status: 'IN_PROGRESS' });
    const rcaResult = await this.subagents.rca.analyze(input);
    trace[0].status = 'COMPLETED';

    const category = rcaResult.analysis?.defectCategory || 'UNKNOWN';
    let healingResult = null;

    // Step 2: If failure is selector drift or element timeout, trigger Self-Healing Subagent
    if (category === 'SELECTOR_DRIFT' || category === 'ENVIRONMENT_TIMEOUT' || input.brokenSelector) {
      trace.push({ step: 'SELECTOR_HEALING', status: 'IN_PROGRESS' });
      const selectorToHeal = input.brokenSelector || (rcaResult.analysis?.actionableRemediation?.match(/['"](.*?)['"]/)?.[1]) || 'button[type="submit"]';
      try {
        const healRes = await this.subagents.heal.heal({
          brokenSelector: selectorToHeal,
          errorMessage: rcaResult.analysis?.rootCauseSummary || '',
          pageName: input.pageName || 'cart.json',
        });
        healingResult = healRes.healingResult;
        trace[1].status = 'COMPLETED';
      } catch (err) {
        trace[1].status = 'FAILED';
        trace[1].error = err.message;
      }
    }

    // Step 3: Trigger Quality Gate Subagent for Release Impact Assessment
    trace.push({ step: 'QUALITY_GATE_ASSESSMENT', status: 'IN_PROGRESS' });
    const auditResult = await this.subagents.audit.evaluate();
    trace[trace.length - 1].status = 'COMPLETED';

    const durationMs = Date.now() - startTime;

    const result = {
      success: true,
      status: 'SUCCESS',
      orchestrator: 'QaOrchestratorAgent',
      workflow: 'autonomous-triage-and-heal',
      durationMs,
      trace,
      summary: {
        defectCategory: category,
        confidence: rcaResult.analysis?.confidenceScore || 0,
        releaseVerdict: auditResult.evaluation?.releaseDecision || 'UNKNOWN',
        hasHealedLocator: Boolean(healingResult),
      },
      rca: rcaResult.analysis,
      healing: healingResult,
      qualityGate: auditResult.evaluation,
    };
    result.manifest = {
      workflow: 'autonomous-triage-and-heal',
      failureDiagnosis: rcaResult.analysis,
      healing: healingResult,
      gateAudit: auditResult.evaluation,
    };
    return result;
  }

  /**
   * Autonomous Workflow 2: Spec Authoring & POM Validation
   * Coordinates Spec Generation -> Page Object Alignment -> Execution Plan
   * @param {object} input
   */
  async authorSpec(input = {}) {
    const startTime = Date.now();
    const criteria = Array.isArray(input.acceptanceCriteria)
      ? input.acceptanceCriteria.join('; ')
      : (input.acceptanceCriteria || '');
    const prompt = input.prompt || (criteria ? `${input.title || 'Feature'}: ${criteria}` : (input.title || 'User Journey Scenario'));
    const genResult = await this.subagents.generate.generate({
      ...input,
      prompt,
      scenarioTitle: input.scenarioTitle || input.title || 'Synthetic User Flow',
    });

    const result = {
      success: true,
      status: 'SUCCESS',
      orchestrator: 'QaOrchestratorAgent',
      workflow: 'autonomous-spec-authoring',
      durationMs: Date.now() - startTime,
      specResult: genResult.result,
      executionCommand: `npx playwright test ${genResult.result?.suggestedFilePath || 'tests/generated/'} --project=chromium`,
    };
    result.manifest = {
      workflow: 'autonomous-spec-authoring',
      spec: genResult.result,
    };
    return result;
  }

  /**
   * Autonomous Workflow 3: Enterprise Release Sign-Off Package
   * Evaluates live audit metrics, extracts any failure patterns, and delivers executive sign-off
   */
  async generateReleaseSignoff() {
    const startTime = Date.now();
    const auditResult = await this.subagents.audit.evaluate();
    const metrics = auditResult.metrics || {};

    let rcaSummary = null;
    if (metrics.failed > 0) {
      const rcaRes = await this.subagents.rca.analyze({});
      rcaSummary = rcaRes.analysis;
    }

    const result = {
      success: true,
      status: 'SUCCESS',
      orchestrator: 'QaOrchestratorAgent',
      workflow: 'enterprise-release-signoff',
      durationMs: Date.now() - startTime,
      verdict: auditResult.evaluation?.releaseDecision || 'NO_GO',
      riskLevel: auditResult.evaluation?.riskLevel || 'HIGH',
      slaMetrics: metrics,
      evaluation: auditResult.evaluation,
      activeFailuresRca: rcaSummary,
      executiveSignOffComment: auditResult.evaluation?.deploymentSignOffNotes || 'QA Sign-off complete.',
    };
    result.manifest = {
      workflow: 'enterprise-release-signoff',
      gateAudit: {
        verdict: result.verdict,
        passRate: metrics.passRate ? `${metrics.passRate}%` : '100%',
        riskScore: result.riskLevel === 'LOW' ? 10 : (result.riskLevel === 'MEDIUM' ? 30 : 70),
        signOffToken: auditResult.evaluation?.signOffToken || `sig_${Date.now().toString(36)}`,
        summary: result.executiveSignOffComment,
      },
    };
    return result;
  }

  /**
   * Intelligent Task Router: Interprets natural language request and routes to target subagent
   * @param {string} prompt
   * @param {object} [context={}]
   */
  async routeAndExecute(prompt, context = {}) {
    const safePrompt = String(prompt || '').trim();
    if (!safePrompt) throw new Error('Prompt is required for orchestrator routing');

    const lower = safePrompt.toLowerCase();

    // Heuristic routing logic
    if (lower.includes('heal') || lower.includes('selector') || lower.includes('locator') || lower.includes('xpath')) {
      return {
        routedTo: 'self-healing-agent',
        action: 'heal',
        result: await this.subagents.heal.heal({
          brokenSelector: context.brokenSelector || safePrompt,
          pageName: context.pageName || 'cart.json',
        }),
      };
    }

    if (lower.includes('generate') || lower.includes('write test') || lower.includes('create test') || lower.includes('scenario')) {
      return {
        routedTo: 'test-generator-agent',
        action: 'generate',
        result: await this.subagents.generate.generate({
          prompt: safePrompt,
          suiteType: context.suiteType || 'e2e',
        }),
      };
    }

    if (lower.includes('release') || lower.includes('signoff') || lower.includes('audit') || lower.includes('gate') || lower.includes('sla')) {
      return {
        routedTo: 'quality-gate-agent',
        action: 'audit',
        result: await this.generateReleaseSignoff(),
      };
    }

    // Default: Run comprehensive triage
    return {
      routedTo: 'defect-rca-agent',
      action: 'triage',
      result: await this.triageAndHeal({ errorMessage: safePrompt }),
    };
  }
}
