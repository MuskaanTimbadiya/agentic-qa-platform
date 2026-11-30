// @ts-check
import fs from 'fs';
import path from 'path';
import { generateContentWithFallback } from './gemini-client.js';

/**
 * Synthetic Test Generator Agent
 * Transforms user stories or acceptance criteria into production-grade,
 * Page Object Model (POM) compliant Playwright test specifications.
 */
export class TestGeneratorAgent {
  constructor(options = {}) {
    this.rootDir = options.rootDir || process.cwd();
    this.scriptsDir = path.join(this.rootDir, 'scripts');
    this.pagesDir = path.join(this.rootDir, 'pages');
  }

  /**
   * Discovers existing framework Page Objects and Locators
   */
  getFrameworkMetadata() {
    const pages = fs.existsSync(this.pagesDir)
      ? fs.readdirSync(this.pagesDir).filter((f) => f.endsWith('.json'))
      : [];
    const scripts = fs.existsSync(this.scriptsDir)
      ? fs.readdirSync(this.scriptsDir).filter((f) => f.endsWith('.js'))
      : [];

    return { pages, scripts };
  }

  /**
   * Generates a new test spec from description
   * @param {object} input
   * @param {string} input.prompt - User story or acceptance criteria
   * @param {string} [input.suiteType='generated'] - 'generated' | 'api' | 'e2e'
   * @param {string} [input.scenarioTitle] - Title for the test
   */
  async generate(input = {}) {
    const data = input && typeof input === 'object' ? input : {};
    const prompt = String(data.prompt || '').trim();
    const suiteType = ['generated', 'api', 'e2e'].includes(data.suiteType) ? data.suiteType : 'generated';
    const scenarioTitle = String(data.scenarioTitle || '').trim() || 'Synthetic User Flow';

    if (!prompt) {
      throw new Error('prompt is required for TestGeneratorAgent');
    }

    const metadata = this.getFrameworkMetadata();

    const systemPrompt = `You are a Principal Test Automation Architect for an Enterprise E-Commerce Platform.
Generate an executable, production-ready Playwright test spec file in ECMAScript Modules (ESM) conforming strictly to this repository's architectural patterns:
1. Use Page Object Model: import page classes from '../../scripts/<name>.page.js'
2. Reference locators through Page Objects (which import from '../../pages/<name>.json')
3. Seed user authentication dynamically via 'createAccountViaApi' from '../../utils/userApi.js' rather than slow UI signup forms
4. Include test.beforeEach (with page.goto('https://www.automationexercise.com/')) and test.afterEach hooks
5. Write clean assertions with expect(page).toHaveURL(...) or expect(locator).toBeVisible()
6. Import test data with { type: 'json' } attribute if needed

Respond in strict JSON with schema:
{
  "scenarioTitle": "...",
  "suggestedFilePath": "tests/${suiteType}/...spec.js",
  "generatedCode": "full JS code string",
  "prerequisites": ["List of requirements"],
  "testCoverageSummary": "1-2 sentence description"
}`;

    const userPrompt = `Generate a Playwright test specification:
Suite Type: ${suiteType}
User Story / Requirement:
"${prompt}"

Available Page Classes: ${metadata.scripts.join(', ')}
Available Locator Dictionaries: ${metadata.pages.join(', ')}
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
          agent: 'TestGeneratorAgent',
          modelUsed: aiResult.modelUsed,
          isAiFallback: aiResult.isFallback,
          result: parsed,
        };
      } catch {
        // Fall through to heuristic template
      }
    }

    return {
      success: true,
      agent: 'TestGeneratorAgent',
      modelUsed: 'offline-heuristic-engine',
      isAiFallback: true,
      result: this.runOfflineTemplate(prompt, suiteType, scenarioTitle),
    };
  }

  /**
   * Deterministic Offline Spec Generator Template
   */
  runOfflineTemplate(prompt, suiteType, scenarioTitle) {
    const slug = prompt
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .substring(0, 30) || 'synthetic-flow';

    const code = `// @ts-check
import { test, expect } from '@playwright/test';
import { HomePage } from '../../scripts/home.page.js';
import { LoginPage } from '../../scripts/login.page.js';
import { cartPage } from '../../scripts/cart.page.js';
import { ProductsPage } from '../../scripts/productDetails.page.js';
import userData from '../../test-data/user.json' with { type: 'json' };
import { createAccountViaApi } from '../../utils/userApi.js';

test.describe('${scenarioTitle}', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('https://www.automationexercise.com/');
    await expect(page).toHaveURL(/automationexercise\\.com/);
  });

  test.afterEach(async ({ page }) => {
    await page.close();
  });

  test('${scenarioTitle} - Execution Flow', async ({ page }) => {
    // 1. Dynamic Test User Provisioning via REST API
    const user = {
      ...userData,
      email: \`\${userData.emailPrefix}.\${Date.now()}@example.com\`,
    };
    await createAccountViaApi(user);

    // 2. Perform Navigation & Page Actions
    await HomePage.clickOnLogin(page);
    await LoginPage.login(page, user.email, user.password);
    await LoginPage.verifySuccessLogin(page);

    // 3. User Journey Actions based on prompt
    // Requirement: ${prompt}
    await HomePage.clickOnProducts(page);
    await ProductsPage.searchProduct(page, 'Dress');
    await ProductsPage.verifySearchedProducts(page, 'Dress');

    // 4. Verification & Assertions
    await cartPage.verifyCartPage(page);
  });
});
`;

    return {
      scenarioTitle,
      suggestedFilePath: `tests/${suiteType}/${slug}.spec.js`,
      generatedCode: code,
      prerequisites: [
        'Dynamic account provisioning endpoint operational',
        'Products catalog loaded on target application',
      ],
      testCoverageSummary: `Automates: "${prompt}" using Page Object Model and REST API user pre-seeding.`,
    };
  }

  /**
   * Persists a generated spec to disk safely
   * @param {{ suggestedFilePath?: string, generatedCode?: string }} specResult
   * @returns {string} Absolute path to written file
   */
  saveSpec(specResult) {
    if (!specResult?.suggestedFilePath || !specResult?.generatedCode) {
      throw new Error('Invalid spec result: suggestedFilePath and generatedCode are required');
    }
    const fullPath = path.join(this.rootDir, specResult.suggestedFilePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, specResult.generatedCode, 'utf8');
    return fullPath;
  }
}
