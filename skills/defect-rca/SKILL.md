---
name: defect-rca
description: "Root Cause Analysis (RCA) agent skill for automated test failures. Extracts error stacks, classifies failures (Selector Drift, Assertion Failure, Timeout/Timing, Environment Flake, API/Backend Error), assesses flakiness likelihood, and formats production JIRA bug reports."
version: "1.0.0"
risk: low
source: enterprise-qa-engineering
tags: [rca, diagnostics, failure-analysis, jira, flakiness, playwright]
---

# Enterprise Defect RCA (Root Cause Analysis) Specification

## 1. Executive Summary

The `defect-rca` skill is the diagnostic engine of the test automation framework. It ingests test execution telemetry—including raw error messages, stack traces, Playwright step logs, and optional DOM snapshots—and performs automated triage to classify failures, assess non-deterministic flakiness, recommend actionable remediation, and generate ready-to-paste JIRA bug tickets.

```mermaid
flowchart TD
    RawLog["Raw Failure Log & Stack Trace"] --> Parser["Telemetry Parser & Extractor"]
    Parser --> Classifier{"AI Inference Engine<br/>(Gemini Fallback Ladder)"}
    
    Classifier -->|Selector Timeout / Not Found| Cat1["SELECTOR_DRIFT"]
    Classifier -->|Assertion Mismatch| Cat2["PRODUCT_BUG / ASSERTION"]
    Classifier -->|Gateway / Network Drop| Cat3["ENVIRONMENT_TIMEOUT"]
    Classifier -->|Non-deterministic behavior| Cat4["FLAKINESS"]
    
    Cat1 --> TicketGen["Synthesize JIRA Ticket & Action Plan"]
    Cat2 --> TicketGen
    Cat3 --> TicketGen
    Cat4 --> TicketGen
    
    TicketGen --> Output[("Structured RCA Output")]
```

---

## 2. Failure Classification Taxonomy

Failures are categorized into standardized enterprise classifications:

| Category Code | Description & Typical Symptoms | Immediate Action Protocol |
| :--- | :--- | :--- |
| `SELECTOR_DRIFT` | Locator timeout, element not found, or strict mode violation due to UI refactoring. | Hand off to `self-healing-locator` subagent to patch `pages/*.json`. |
| `PRODUCT_BUG` | Actual application failure where expected value differs from received value. | File high-priority JIRA defect ticket with reproduction steps. |
| `ASSERTION_FAILURE` | Test contract failed due to business logic update or schema changes. | Review PR diff and align test expectation with revised business spec. |
| `ENVIRONMENT_TIMEOUT` | Network reset, 502/503/504 Bad Gateway, or execution thread stall. | Trigger pipeline retry; notify DevOps/SRE of runner degradation. |
| `FLAKINESS` | Non-deterministic test outcome caused by unhandled async timing or race condition. | Refactor with web-first auto-retrying assertions (`toBeVisible()`). |

---

## 3. Input & Output Contracts

### Input Contract
```json
{
  "testName": "User Registration - Duplicate Email Handling",
  "errorMessage": "Error: expect(received).toBe(expected) // Expected: 400, Received: 200",
  "stackTrace": "at tests/api/api.spec.js:84:32",
  "pageUrl": "https://automationexercise.com/api/createAccount",
  "domSnippet": "<div class=\"alert alert-danger\">Email already exists!</div>"
}
```

### Output Contract
```json
{
  "success": true,
  "analysis": {
    "defectCategory": "PRODUCT_BUG",
    "confidenceScore": 95,
    "rootCauseSummary": "API returned status code 200 instead of expected 400 when submitting a duplicate email.",
    "flakinessLikelihood": "LOW",
    "actionableRemediation": "Verify backend email uniqueness validation in POST /api/createAccount.",
    "jiraTicket": "h2. [BUG] User Registration - Duplicate Email Handling\n\n*Severity:* High\n*Component:* Backend API\n\n*Description:*\nAPI returned status 200 instead of 400.\n\n*Reproduction Steps:*\n1. POST /api/createAccount with registered email.\n2. Observe response code."
  }
}
```

---

## 4. Operational Procedures & Fallback Ladder

1. **Telemetry Parsing**: Sanitizes raw input, strips ANSI color escape sequences, and isolates the failing line number and source file.
2. **AI Inference**: Calls `generateContentWithFallback` traversing the resilient ladder:
   - `gemini-3.6-flash` &rarr; `gemini-3.1-flash-lite` &rarr; `gemini-flash-latest` &rarr; `gemini-3.7-flash`
3. **Deterministic Heuristic Engine**: If unauthenticated or offline, applies regular expression pattern matching on known failure signatures (`Timeout \d+ms`, `expect\(received\)`, `ECONNREFUSED`).

---

## 5. CLI & Programmatic Reference

```bash
# Execute standalone Defect RCA on latest execution report
npm run agent:rca
```

```javascript
import { DefectRcaAgent } from './agents/rca-agent.js';

const rcaAgent = new DefectRcaAgent();
const result = await rcaAgent.analyze({
  testName: 'Invoice Download Flow',
  errorMessage: 'Error: net::ERR_CONNECTION_REFUSED at https://automationexercise.com/download_invoice',
});

console.log(result.analysis.defectCategory); // 'ENVIRONMENT_TIMEOUT'
```
