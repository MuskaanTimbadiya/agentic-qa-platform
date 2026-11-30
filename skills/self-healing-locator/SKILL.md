---
name: self-healing-locator
description: "Autonomous self-healing locator skill that repairs drifted, broken, or brittle Playwright selectors using live DOM snapshot analysis, Playwright semantic locator ranking, and atomic patching of page object repositories."
version: "1.0.0"
risk: medium
source: enterprise-qa-engineering
tags: [self-healing, locators, selectors, playwright, pom, dom-analysis]
---

# Enterprise Self-Healing Locator Specification

## 1. Executive Summary

The `self-healing-locator` skill repairs broken or drifted element locators in Playwright test suites without human intervention. When frontend deployments alter CSS class names, element IDs, or DOM hierarchies, this skill analyzes the broken selector alongside the target DOM snippet to generate semantic, drift-resistant Playwright locators and safely patch `pages/*.json` repositories.

```mermaid
flowchart TD
    Fail["Broken Selector Detected in Test"] --> Ingest["Ingest DOM Snippet & Broken Locator"]
    Ingest --> Engine{"Semantic Ranking Engine<br/>(Playwright Best Practices)"}
    
    Engine --> R1["1. Accessible Role & Name"]
    Engine --> R2["2. Data Test Attributes"]
    Engine --> R3["3. Text Content Anchor"]
    Engine --> R4["4. Semantic Tag Hierarchy"]
    
    R1 --> Scorer["Confidence Scorer (0.00 - 1.00)"]
    R2 --> Scorer
    R3 --> Scorer
    R4 --> Scorer
    
    Scorer --> Patch{"Confidence >= 0.85?"}
    Patch -->|Yes| AutoWrite["Atomic Patch pages/*.json"]
    Patch -->|No| Candidates["Output Ranked Candidates for Review"]
```

---

## 2. Playwright Semantic Locator Hierarchy

Candidates are ranked in strict accordance with modern Playwright testing philosophy:

| Rank | Strategy Type | Playwright Syntax Example | Resiliency Index |
| :---: | :--- | :--- | :---: |
| **1** | User-Facing Role | `page.getByRole('button', { name: 'Submit' })` | 98% |
| **2** | Test Attribute | `page.locator('[data-test="submit-btn"]')` | 95% |
| **3** | Form Label | `page.getByLabel('Password')` | 92% |
| **4** | Placeholder | `page.getByPlaceholder('Enter address')` | 88% |
| **5** | Exact Text | `page.getByText('Place Order', { exact: true })` | 85% |
| **6** | Scoped CSS | `form#checkout-form button[type="submit"]` | 75% |
| **Anti-Pattern** | Brittle XPath / Deep CSS | `div > div.css-1f9 > button.btn-primary` | < 30% |

---

## 3. Input & Output Contracts

### Input Contract
```json
{
  "brokenSelector": "button.btn-login-submit",
  "domSnippet": "<button type=\"submit\" data-test=\"login-button\" class=\"btn btn-default\">Login</button>",
  "pageName": "login.json",
  "elementKey": "loginSubmitButton"
}
```

### Output Contract
```json
{
  "success": true,
  "healingResult": {
    "status": "HEALED",
    "originalSelector": "button.btn-login-submit",
    "bestLocator": "page.locator('[data-test=\"login-button\"]')",
    "confidence": 0.95,
    "candidates": [
      {
        "rank": 1,
        "strategy": "data-test attribute",
        "playwrightSyntax": "page.locator('[data-test=\"login-button\"]')",
        "confidenceScore": 95,
        "rationale": "High-confidence explicit test automation attribute."
      },
      {
        "rank": 2,
        "strategy": "Role with text",
        "playwrightSyntax": "page.getByRole('button', { name: 'Login' })",
        "confidenceScore": 90,
        "rationale": "Accessible semantic role matching user visible text."
      }
    ],
    "patched": true,
    "targetFile": "pages/login.json"
  }
}
```

---

## 4. Safety Guardrails & Atomic Patching

To prevent repository corruption, the healing subagent enforces the following constraints:
1. **Directory Whitelist**: File writes are strictly confined to `pages/*.json`. Never modifies files outside this directory.
2. **Pre-Write Backup**: Creates an in-memory verification copy before applying JSON mutations.
3. **Format Integrity**: Preserves 2-space indentation and JSON syntax validity.

---

## 5. CLI & Programmatic Reference

```bash
# Execute standalone self-healing on sample selector
npm run agent:heal
```

```javascript
import { SelfHealingAgent } from './agents/self-healing-agent.js';

const healingAgent = new SelfHealingAgent();
const result = await healingAgent.heal({
  brokenSelector: 'a.cart-checkout-btn',
  domSnippet: '<a href="/checkout" data-test="proceed-checkout" class="btn btn-success">Proceed To Checkout</a>',
  pageName: 'cart.json',
  elementKey: 'checkoutButton'
});

console.log(result.healingResult.bestLocator); // "page.locator('[data-test=\"proceed-checkout\"]')"
```
