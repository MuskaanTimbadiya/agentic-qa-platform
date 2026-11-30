# Subagents Catalog & Specifications

## Overview
This document catalogs the specialized subagents registered within the E-Commerce E2E Automation Framework. Each subagent is registered as a recognized Antigravity subagent and backed by an independent module in `agents/` and a dedicated skill in `skills/`.

---

## Subagents Directory

| Subagent Type Name | Role Name | Skill Path | Implementation File |
| :--- | :--- | :--- | :--- |
| `qa-orchestrator` | Autonomous QA Orchestrator | `skills/qa-orchestrator` | `agents/orchestrator-agent.js` |
| `defect-rca-agent` | QA Failure Diagnosis Specialist | `skills/defect-rca` | `agents/rca-agent.js` |
| `self-healing-agent` | Locator Drift Repair Specialist | `skills/self-healing-locator` | `agents/self-healing-agent.js` |
| `test-generator-agent` | Playwright Test Authoring Specialist | `skills/test-generator` | `agents/test-generator-agent.js` |
| `quality-gate-agent` | CI/CD Quality Gate Auditor | `skills/quality-gate-audit` | `agents/quality-gate-agent.js` |

---

## Subagent Specifications

### 1. Defect RCA Subagent (`defect-rca-agent`)
- **System Role**: Analyzes Playwright error logs, classifies root causes, calculates flakiness likelihood, and formats JIRA bug reports.
- **Inputs**:
  - `testName`: string (required)
  - `errorMessage`: string (required)
  - `stackTrace`: string (optional)
  - `pageUrl`: string (optional)
  - `domSnippet`: string (optional)
- **Output Schema**:
  ```json
  {
    "category": "SELECTOR_DRIFT | ASSERTION_FAILURE | TIMEOUT_TIMING | ENVIRONMENT_FLAKE | API_ERROR",
    "rootCause": "Detailed description of the failure cause",
    "flakinessScore": 15,
    "remediation": "Recommended fix for the engineering team",
    "jiraTicket": "# Bug Ticket in Markdown..."
  }
  ```
- **Heuristic Engine**: When offline or unauthenticated, uses pattern matching on error keywords (`Timeout`, `expect(received).toBe`, `500 Internal`, `ECONNREFUSED`).

---

### 2. Self-Healing Locator Subagent (`self-healing-agent`)
- **System Role**: Analyzes failed element selectors alongside live DOM snapshots to generate high-confidence, resilient replacement locators and automatically patch page object JSON files (`pages/*.json`).
- **Inputs**:
  - `failedSelector`: string (required)
  - `domSnippet`: string (required)
  - `pageName`: string (optional, e.g. `'checkoutPage'`)
  - `elementKey`: string (optional, e.g. `'submitBtn'`)
- **Output Schema**:
  ```json
  {
    "status": "HEALED | CANDIDATES_FOUND | NO_MATCH",
    "originalSelector": "button.submit-order-old",
    "bestLocator": "page.locator('[data-test=\"submit-order\"]')",
    "confidence": 0.95,
    "candidates": [
      { "locator": "page.locator('[data-test=\"submit-order\"]')", "score": 0.95, "type": "testId" },
      { "locator": "page.getByRole('button', { name: 'Place Order' })", "score": 0.90, "type": "role" }
    ],
    "patched": true
  }
  ```
- **Safety Boundary**: Only modifies `.json` files inside `pages/`. Never executes arbitrary file system writes.

---

### 3. Test Generator Subagent (`test-generator-agent`)
- **System Role**: Translates user requirements and API schemas into production-grade Playwright tests following the framework's Page Object Model architecture.
- **Inputs**:
  - `title`: string (required)
  - `acceptanceCriteria`: Array<string> (required)
  - `testType`: `'e2e' | 'api'` (default: `'e2e'`)
  - `targetPage`: string (optional)
- **Output Schema**:
  ```json
  {
    "status": "GENERATED",
    "testName": "User Checkout Flow",
    "filePath": "tests/e2e/generated/user-checkout-flow.spec.js",
    "generatedCode": "import { test, expect } from '@playwright/test'..."
  }
  ```
- **Code Standards**: Enforces web-first assertions (`toBeVisible`), dynamic user creation to prevent collision, and strict imports from `pages/`.

---

### 4. Quality Gate Subagent (`quality-gate-agent`)
- **System Role**: Evaluates test execution telemetry against strict enterprise quality SLAs and generates cryptographic sign-off hashes for CI/CD pipeline automation.
- **Inputs**:
  - `total`: number (required)
  - `passed`: number (required)
  - `failed`: number (required)
  - `flaky`: number (optional, default: 0)
  - `durationMs`: number (required)
- **Output Schema**:
  ```json
  {
    "verdict": "PASSED | WARNING | BLOCKED",
    "passRate": "98.5%",
    "flakinessRate": "0.5%",
    "riskScore": 15,
    "slaCompliance": {
      "passRateSla": true,
      "durationSla": true,
      "flakinessSla": true
    },
    "blockingReasons": [],
    "signOffToken": "a3f5b...sha256"
  }
  ```
- **Pipeline Integration**: Returns exit code 0 when `PASSED` or `WARNING`, and exit code 1 when `BLOCKED`.
