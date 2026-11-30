// @ts-check
import fs from 'fs';
import path from 'path';
import { generateContentWithFallback } from './gemini-client.js';

/**
 * Self-Healing Locator Agent
 * Diagnoses brittle, broken, or drifted UI selectors and generates resilient,
 * maintainable locator candidates aligned with Playwright best practices.
 */
export class SelfHealingAgent {
  constructor(options = {}) {
    this.rootDir = options.rootDir || process.cwd();
    this.pagesDir = path.join(this.rootDir, 'pages');
  }

  /**
   * List available page JSON files
   */
  getAvailablePages() {
    if (!fs.existsSync(this.pagesDir)) return [];
    return fs.readdirSync(this.pagesDir).filter((f) => f.endsWith('.json'));
  }

  /**
   * Heal a broken selector
   * @param {object} input
   * @param {string} input.brokenSelector - The failed CSS/XPath selector
   * @param {string} [input.errorMessage] - Playwright error trace
   * @param {string} [input.pageName] - Target page JSON name (e.g., 'cart.json')
   * @param {string} [input.domSnippet] - HTML context surrounding the element
   */
  async heal(input = {}) {
    const data = input && typeof input === 'object' ? input : {};
    const brokenSelector = String(data.brokenSelector || '').trim();
    const errorMessage = String(data.errorMessage || '').trim();
    const pageName = String(data.pageName || '').trim();
    const domSnippet = String(data.domSnippet || '').trim();

    if (!brokenSelector) {
      throw new Error('brokenSelector is required for SelfHealingAgent');
    }

    // Read target page JSON context if available
    let existingPageJson = null;
    if (pageName) {
      const pPath = path.join(this.pagesDir, pageName.endsWith('.json') ? pageName : `${pageName}.json`);
      if (fs.existsSync(pPath)) {
        try {
          existingPageJson = JSON.parse(fs.readFileSync(pPath, 'utf8'));
        } catch {
          // ignore
        }
      }
    }

    const systemPrompt = `You are a Principal Test Automation Architect specialized in Playwright locators and modern DOM architectures.
Your goal is to inspect a broken or fragile selector, analyze the failure reason, and produce 3 resilient, self-healed locator candidates adhering to Playwright best practices:
1. Prefer user-facing semantic role and accessible name (e.g. getByRole('button', { name: '...' }))
2. Prefer persistent test attributes (e.g. [data-qa='...'], [data-testid='...'])
3. Use clean semantic CSS or text anchors (e.g. text='...', button:has-text('...'))
Avoid brittle absolute XPaths and auto-generated classes.

Respond in strict JSON with schema:
{
  "brokenSelector": "...",
  "failureReason": "Why the selector broke or is brittle",
  "candidates": [
    {
      "rank": 1,
      "strategy": "ROLE_BASED | TEST_ID | TEXT_ANCHOR | SEMANTIC_CSS",
      "locator": "healed selector string",
      "playwrightSyntax": "page.getByRole(...) or page.locator(...)",
      "confidenceScore": number (0-100),
      "rationale": "Why this candidate is resilient"
    }
  ],
  "recommendedPatch": {
    "pageFile": "pages/....json",
    "key": "suggestedLocatorKey",
    "value": "healed selector"
  }
}`;

    const userPrompt = `Broken Selector: "${brokenSelector}"
Error Log: "${errorMessage || 'Element not found within timeout'}"
Target Page: "${pageName || 'Unknown'}"
Existing Page Locators: ${existingPageJson ? JSON.stringify(existingPageJson, null, 2) : 'N/A'}
HTML/DOM Context:
${domSnippet || '<button type="submit" class="btn btn-default" data-qa="login-button">Login</button>'}
`;

    let aiResult = null;
    try {
      aiResult = await generateContentWithFallback(userPrompt, systemPrompt, { temperature: 0.1 });
    } catch {
      // Fallback
    }

    if (aiResult?.content) {
      try {
        const cleaned = aiResult.content.replace(/```json\n?|\n?```/g, '').trim();
        const parsed = JSON.parse(cleaned);
        return {
          success: true,
          agent: 'SelfHealingAgent',
          modelUsed: aiResult.modelUsed,
          isAiFallback: aiResult.isFallback,
          healingResult: parsed,
        };
      } catch {
        // Fall through to heuristic engine
      }
    }

    return {
      success: true,
      agent: 'SelfHealingAgent',
      modelUsed: 'offline-heuristic-engine',
      isAiFallback: true,
      healingResult: this.runOfflineHeuristic(brokenSelector, pageName, domSnippet),
    };
  }

  /**
   * Deterministic Offline Rule-Based Fallback
   */
  runOfflineHeuristic(brokenSelector, pageName, domSnippet) {
    const candidates = [];
    const lower = brokenSelector.toLowerCase();

    // Check for common e-commerce element signatures
    if (lower.includes('login') || lower.includes('signin')) {
      candidates.push({
        rank: 1,
        strategy: 'TEST_ID',
        locator: "button[data-qa='login-button']",
        playwrightSyntax: "page.locator(\"button[data-qa='login-button']\")",
        confidenceScore: 95,
        rationale: 'Uses explicit data-qa test attribute present on AutomationExercise login forms.',
      });
      candidates.push({
        rank: 2,
        strategy: 'ROLE_BASED',
        locator: "button:has-text('Login')",
        playwrightSyntax: "page.getByRole('button', { name: 'Login' })",
        confidenceScore: 90,
        rationale: 'User-facing role and accessible name resilient to CSS class restyling.',
      });
    } else if (lower.includes('cart') || lower.includes('checkout')) {
      candidates.push({
        rank: 1,
        strategy: 'SEMANTIC_CSS',
        locator: "a[href='/view_cart']",
        playwrightSyntax: "page.locator(\"a[href='/view_cart']\")",
        confidenceScore: 92,
        rationale: 'Functional link target attribute guarantees navigation anchor resilience.',
      });
      candidates.push({
        rank: 2,
        strategy: 'TEXT_ANCHOR',
        locator: "text='Proceed To Checkout'",
        playwrightSyntax: "page.getByText('Proceed To Checkout')",
        confidenceScore: 88,
        rationale: 'Anchor text directly bound to user checkout action.',
      });
    } else if (lower.includes('search')) {
      candidates.push({
        rank: 1,
        strategy: 'TEST_ID',
        locator: "input#search_product, input[name='search']",
        playwrightSyntax: "page.locator('input#search_product')",
        confidenceScore: 93,
        rationale: 'Canonical form field identifier.',
      });
    } else {
      // General heuristic conversion
      const cleanName = brokenSelector.replace(/[^a-zA-Z0-9_\-]/g, '').trim() || 'target-element';
      candidates.push({
        rank: 1,
        strategy: 'TEST_ID',
        locator: `[data-qa='${cleanName}'], [data-testid='${cleanName}']`,
        playwrightSyntax: `page.locator("[data-qa='${cleanName}']")`,
        confidenceScore: 82,
        rationale: 'Enterprise QA test attribute convention.',
      });
      candidates.push({
        rank: 2,
        strategy: 'ROLE_BASED',
        locator: `button:has-text('${cleanName}')`,
        playwrightSyntax: `page.getByRole('button', { name: '${cleanName}' })`,
        confidenceScore: 78,
        rationale: 'Accessible role matching.',
      });
    }

    return {
      brokenSelector,
      failureReason: 'Selector exhibits fragility due to tightly coupled styling classes, dynamic IDs, or missing semantic role anchors.',
      candidates,
      recommendedPatch: {
        pageFile: pageName ? `pages/${pageName}` : 'pages/target.json',
        key: 'healedLocator',
        value: candidates[0]?.locator || brokenSelector,
      },
    };
  }
}
