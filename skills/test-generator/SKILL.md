---
name: test-generator
description: "AI-assisted Playwright test generation skill that translates natural language user stories, acceptance criteria, or API schemas into production Page Object Model (POM) test specs with dynamic API test user pre-seeding."
version: "1.0.0"
risk: low
source: enterprise-qa-engineering
tags: [test-generator, playwright, pom, spec-authoring, code-synthesis, api-seeding]
---

# Enterprise Test Generator Specification

## 1. Executive Summary

The `test-generator` skill translates high-level functional specifications, business user stories, or acceptance criteria into production-grade Playwright automated test suites. The generated code strictly adheres to the repository's established Page Object Model (POM) architecture, leverages declarative locators from `pages/*.json`, and incorporates dynamic REST API account seeding (`createAccountViaApi`) to eliminate test flakiness and state dependencies.

```mermaid
flowchart TD
    Req["Natural Language User Story & Acceptance Criteria"] --> Parser["Requirements Analyzer"]
    Parser --> ArchEnforcer["POM Architecture & Convention Enforcer"]
    ArchEnforcer --> GenEngine{"Gemini Model Fallback Ladder"}
    
    GenEngine --> Scaffold["Synthesize Playwright Spec (*.spec.js)"]
    Scaffold --> SeedingCheck["Inject Dynamic User Seeding via API"]
    SeedingCheck --> Formatter["Apply ESLint & Playwright Standards"]
    Formatter --> Output[("Executable Test Suite in tests/e2e/")]
```

---

## 2. Enterprise Coding Standards Enforced

All generated test specifications must comply with the following architectural rules:

1. **Page Object Model Abstraction**: Page actions must be delegated to classes in `scripts/*.page.js`; UI locators must reference declarative `pages/*.json` schemas.
2. **Dynamic API User Pre-Seeding**: Registered journeys must never depend on shared static credentials. The generator automatically includes:
   ```javascript
   const user = {
     ...userData,
     email: `${userData.emailPrefix}.${Date.now()}@example.com`,
   };
   await createAccountViaApi(user);
   ```
3. **Web-First Auto-Retrying Assertions**: Avoid arbitrary timeouts (`page.waitForTimeout`); always use:
   ```javascript
   await expect(page.locator('...')).toBeVisible();
   ```
4. **Lifecycle Teardown**: Must implement `test.beforeEach` and `test.afterEach` hooks for atomic isolation.

---

## 3. Input & Output Contracts

### Input Contract
```json
{
  "scenarioTitle": "Product Search and Category Filtering",
  "suiteType": "e2e",
  "prompt": "User searches for 'Dress', verifies results header displays SEARCHED PRODUCTS, and adds first item to cart."
}
```

### Output Contract
```json
{
  "success": true,
  "result": {
    "scenarioTitle": "Product Search and Category Filtering",
    "suggestedFilePath": "tests/e2e/product-search-and-category-filtering.spec.js",
    "testCoverageSummary": "Validates catalog search, result header assertions, and cart addition.",
    "generatedCode": "// @ts-check\nimport { test, expect } from '@playwright/test';\nimport { HomePage } from '../../scripts/home.page.js';\n..."
  }
}
```

---

## 4. CLI & Programmatic Reference

```bash
# Generate sample test spec from user story
npm run agent:generate
```

```javascript
import { TestGeneratorAgent } from './agents/test-generator-agent.js';

const generator = new TestGeneratorAgent();
const spec = await generator.generate({
  scenarioTitle: 'Customer Review Submission',
  prompt: 'User opens product details page, submits a 5-star review with name and email, and verifies success toast.',
  suiteType: 'ui'
});

console.log(spec.result.suggestedFilePath);
```
