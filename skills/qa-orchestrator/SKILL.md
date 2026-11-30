---
name: qa-orchestrator
description: "Master autonomous QA orchestration engine coordinating specialized subagents (Defect RCA, Self-Healing, Spec Authoring, and Quality Gate) for full-lifecycle automated testing, self-healing closed loops, and enterprise release certification."
version: "1.0.0"
risk: low
source: enterprise-qa-engineering
tags: [qa, test-automation, playwright, multi-agent, self-healing, rca, quality-gate, orchestrator]
---

# Enterprise QA Orchestrator Specification

## 1. Executive Summary & Architecture Topology

The **QA Orchestrator** (`qa-orchestrator`) is the central control plane of the autonomous quality engineering squad within the E-Commerce E2E Automation Framework. Rather than operating in isolated silos, the orchestrator manages a specialized squad of autonomous subagents to achieve closed-loop continuous testing, intelligent failure remediation, and automated release governance:

```mermaid
flowchart TD
    Trigger["Pipeline Event / User Action"] --> Orch["QA Orchestrator (QaOrchestratorAgent)"]
    
    subgraph Squad["Specialized Autonomous Subagents"]
        direction TB
        RCA["Defect RCA Subagent<br/><code>defect-rca-agent</code>"]
        Heal["Self-Healing Subagent<br/><code>self-healing-agent</code>"]
        Gen["Test Generator Subagent<br/><code>test-generator-agent</code>"]
        Gate["Quality Gate Subagent<br/><code>quality-gate-agent</code>"]
    end

    Orch -->|Failure Ingestion| RCA
    RCA -->|Selector Drift Detected| Heal
    Heal -->|Patch pages/*.json| Locators[("Locator Repository")]
    Orch -->|User Story Ingestion| Gen
    Gen -->|Synthesize Spec| Tests[("Playwright Test Suites")]
    Orch -->|Execution Telemetry| Gate
    Gate -->|Sign-Off Verdict| CI["CI/CD Pipeline Decision (GO / NO_GO)"]
```

---

## 2. Invocation Triggers & Operational Gates

Use this skill when managing autonomous multi-step testing operations requiring coordination between failure diagnosis, selector maintenance, test authoring, or release compliance.

```mermaid
flowchart TD
    Event{"Incoming QA Request / Event"}
    
    Event -->|"Test Failure in CI or Local Run"| W1["Workflow A: Autonomous Triage & Healing"]
    Event -->|"New Feature / User Story Authoring"| W2["Workflow B: Spec Authoring Pipeline"]
    Event -->|"Pre-Deployment / Staging Gate"| W3["Workflow C: Release Sign-Off Audit"]
    Event -->|"Natural Language QA Query"| W4["Workflow D: Intelligent Task Router"]
    
    W1 --> Manifest["Return Structured Execution Manifest"]
    W2 --> Manifest
    W3 --> Manifest
    W4 --> Manifest
```

| Operational Trigger | Primary Objective | Dispatched Subagents | Typical SLA / Runtime |
| :--- | :--- | :--- | :--- |
| **CI Test Failure** | Classify root cause, isolate drift, and heal brittle selectors | `defect-rca` &rarr; `self-healing-locator` | $\le 3.5\text{s}$ |
| **Feature Story** | Generate Page Object Model test spec from acceptance criteria | `test-generator` | $\le 4.0\text{s}$ |
| **Pipeline Gate** | Audit execution against SLA thresholds and issue signed release token | `quality-gate-audit` | $\le 1.2\text{s}$ |
| **Ad-Hoc Request** | Route natural language testing intent to optimal subagent | Dynamic Dispatch | $\le 2.0\text{s}$ |

---

## 3. Core Autonomous Workflows

### Workflow A: Autonomous Failure Triage & Self-Healing (`triageAndHeal`)

Triggered when an automated test fails during pipeline or local execution.

#### State Machine Sequence
```mermaid
sequenceDiagram
    autonumber
    participant Runner as Test Runner / CI
    participant Orch as QA Orchestrator
    participant RCA as Defect RCA Subagent
    participant Heal as Self-Healing Subagent
    participant Repo as Locator Repo (pages/*.json)
    participant Gate as Quality Gate Subagent

    Runner->>Orch: triageAndHeal(failureContext)
    Note over Orch: Step 1: Diagnose Root Cause
    Orch->>RCA: analyze(errorMessage, stackTrace, domSnippet)
    RCA-->>Orch: rcaResult (defectCategory, confidence, JIRA ticket)
    
    opt defectCategory == "SELECTOR_DRIFT" or "ENVIRONMENT_TIMEOUT"
        Note over Orch: Step 2: Auto-Heal Locator Drift
        Orch->>Heal: heal(brokenSelector, domSnippet, pageName)
        Heal->>Repo: Validate & Patch Selector Key
        Repo-->>Heal: Confirm File Write
        Heal-->>Orch: healResult (bestLocator, confidenceScore, candidates)
    end

    Note over Orch: Step 3: Assess Quality Impact
    Orch->>Gate: evaluate(currentRunMetrics)
    Gate-->>Orch: gateAudit (releaseDecision, riskScore)
    
    Orch-->>Runner: Aggregated Triage Manifest (Status: SUCCESS)
```

#### Input Contract
```json
{
  "testName": "Place Order - Registered Checkout Flow",
  "errorMessage": "Timeout 5000ms waiting for locator button.confirm-order",
  "failedLocator": "button.confirm-order",
  "domSnippet": "<button class=\"btn btn-primary\" data-test=\"submit-order\">Place Order</button>",
  "pageName": "cart.json",
  "elementKey": "submitOrderBtn"
}
```

#### Output Contract
```json
{
  "success": true,
  "status": "SUCCESS",
  "orchestrator": "QaOrchestratorAgent",
  "workflow": "autonomous-triage-and-heal",
  "durationMs": 1420,
  "summary": {
    "defectCategory": "SELECTOR_DRIFT",
    "confidence": 0.95,
    "releaseVerdict": "CONDITIONAL_GO",
    "hasHealedLocator": true
  },
  "rca": {
    "defectCategory": "SELECTOR_DRIFT",
    "rootCauseSummary": "Element class 'confirm-order' was refactored to data-test='submit-order'",
    "flakinessScore": 10,
    "actionableRemediation": "Update cart.json locator to page.locator('[data-test=\"submit-order\"]')",
    "jiraTicket": "h2. [BUG] Place Order - Selector Drift..."
  },
  "healing": {
    "status": "HEALED",
    "originalSelector": "button.confirm-order",
    "bestLocator": "page.locator('[data-test=\"submit-order\"]')",
    "confidence": 0.95,
    "patched": true
  },
  "manifest": {
    "workflow": "autonomous-triage-and-heal",
    "failureDiagnosis": { /* RCA object */ },
    "healing": { /* Healing object */ },
    "gateAudit": { /* Gate audit object */ }
  }
}
```

---

### Workflow B: User Story to POM Spec Synthesis (`authorSpec`)

Triggered when new acceptance criteria or user flows require automated test coverage.

#### Input Contract
```json
{
  "title": "Customer Checkout with Coupon Code",
  "suiteType": "e2e",
  "targetPage": "cart.page.js",
  "acceptanceCriteria": [
    "User navigates to cart with active line items",
    "User enters coupon code 'DISCOUNT20'",
    "Subtotal reflects a 20% deduction",
    "User completes order via registered account"
  ]
}
```

#### Generation Standards Enforced
1. **Zero Hardcoded Accounts**: Requires pre-seeding via `createAccountViaApi` to maintain atomic independence.
2. **Page Object Abstraction**: Requires imports from `../../scripts/*.page.js` and declarative locators from `../../pages/*.json`.
3. **Web-First Assertions**: Employs auto-retrying assertions (`await expect(locator).toBeVisible()`).

---

### Workflow C: Enterprise Release Sign-off (`generateReleaseSignoff`)

Triggered as the final gate in continuous delivery pipelines prior to environment promotion.

#### SLA Threshold Compliance Engine

| Dimension | Enterprise Target | Warning Ceiling | Blocking Condition |
| :--- | :--- | :--- | :--- |
| **Pass Rate** | $\ge 98.0\%$ | $95.0\% \le \text{Rate} < 98.0\%$ | $< 95.0\%$ |
| **Flakiness Index** | $0.0\%$ | $1.0\% - 2.0\%$ | $> 2.0\%$ |
| **Duration Limit** | $\le 300\text{s}$ | $301\text{s} - 480\text{s}$ | $> 600\text{s}$ |
| **Zero-Defect Flow** | $0$ failures in checkout/auth | N/A | $\ge 1$ failure |

#### Output Manifest
```json
{
  "success": true,
  "status": "SUCCESS",
  "workflow": "enterprise-release-signoff",
  "verdict": "GO",
  "riskLevel": "LOW",
  "slaMetrics": {
    "totalTests": 40,
    "passed": 40,
    "failed": 0,
    "flaky": 0,
    "passRate": 100
  },
  "manifest": {
    "gateAudit": {
      "verdict": "PASSED",
      "passRate": "100%",
      "riskScore": 10,
      "signOffToken": "sig_0b7f8e91d3c2a",
      "summary": "All 40 scenarios satisfied enterprise MNC quality thresholds."
    }
  }
}
```

---

## 4. Subagent Delegation & Protocol Mapping

The orchestrator interfaces with specialized subagents through standardized Antigravity delegation conventions:

| Subagent Key | Subagent TypeName | Primary Responsibility | Interface Method |
| :--- | :--- | :--- | :--- |
| `rca` | `defect-rca-agent` | Extract logs, classify failure vector, compute flakiness risk | `analyze(input)` |
| `heal` | `self-healing-agent` | DOM snapshot analysis, candidate ranking, locator patching | `heal(input)` |
| `generate` | `test-generator-agent` | Prompt normalization, POM spec synthesis, file scaffolding | `generate(input)` |
| `audit` | `quality-gate-agent` | Report telemetry evaluation, SLA validation, sign-off hashing | `evaluate(metrics)` |

---

## 5. Security Directives & Agentic Threat Model

In strict conformance with **Production Directives**, the orchestrator enforces comprehensive mitigations across all 5 threat zones:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                       5-ZONE AGENTIC THREAT DEFENSE                         │
├──────────────────────────┬──────────────────────────────────────────────────┤
│ Zone 1: Input Surfaces   │ Defensive null-safe destructuring; strict schema │
│                          │ validation; sanitization of all HTML/DOM payloads│
├──────────────────────────┼──────────────────────────────────────────────────┤
│ Zone 2: Planning / Rules │ Delimited prompts preventing indirect injection; │
│                          │ verification of release verdicts against metrics │
├──────────────────────────┼──────────────────────────────────────────────────┤
│ Zone 3: Tool Execution   │ Sandboxed filesystem writes restricted to pages/ │
│                          │ with atomic write backups; zero arbitrary eval() │
├──────────────────────────┼──────────────────────────────────────────────────┤
│ Zone 4: Memory & State   │ Per-invocation isolated execution telemetry;     │
│                          │ clean teardown; immutable audit token issuance   │
├──────────────────────────┼──────────────────────────────────────────────────┤
│ Zone 5: Inter-System     │ Zero hardcoding; runtime environment injection of│
│                          │ GEMINI_API_KEY; TLS 1.3 encryption across calls  │
└──────────────────────────┴──────────────────────────────────────────────────┘
```

---

## 6. Gemini Resilient Model Fallback Ladder

To guarantee uninterrupted service in production CI/CD pipelines, all orchestrator subagents operate through the resilient fallback ladder:

```mermaid
graph LR
    P["Primary Model<br/><b>gemini-3.6-flash</b>"] -->|429/503/Timeout| F1["HA Fallback<br/><b>gemini-3.1-flash-lite</b>"]
    F1 -->|429/503/Timeout| F2["Dynamic Alias<br/><b>gemini-flash-latest</b>"]
    F2 -->|429/503/Timeout| F3["Deep Reasoning<br/><b>gemini-3.7-flash</b>"]
    F3 -->|All APIs Unavailable| RuleEngine["Deterministic Local<br/><b>Rule/Heuristic Engine</b>"]
```

- **Error Recovery Matrix**: Catches `503 UNAVAILABLE`, `429 RESOURCE_EXHAUSTED`, `404 NOT_FOUND`, and network timeouts.
- **Offline Continuity**: Falls back transparently to local deterministic regex heuristic engines if credentials are not provisioned.

---

## 7. Production CLI & Programmatic Reference

### Command Line Execution
```bash
# Execute end-to-end failure triage and self-healing workflow
npm run agent:orchestrate triage

# Synthesize a new Playwright Page Object Model spec
npm run agent:orchestrate author

# Perform release quality gate compliance audit
npm run agent:orchestrate signoff
```

### Programmatic Integration
```javascript
import { QaOrchestratorAgent } from './agents/orchestrator-agent.js';

const orchestrator = new QaOrchestratorAgent();

// 1. Triage and Heal Pipeline
const triageResult = await orchestrator.triageAndHeal({
  testName: 'Checkout Line Item Flow',
  errorMessage: 'Timeout 5000ms waiting for locator button.btn-pay',
  brokenSelector: 'button.btn-pay',
  domSnippet: '<button class="btn btn-primary" data-test="submit-payment">Pay Now</button>',
  pageName: 'cart.json'
});

// 2. Automated Spec Generation
const specResult = await orchestrator.authorSpec({
  title: 'Guest Checkout Flow',
  acceptanceCriteria: ['Guest adds item', 'Proceeds to checkout', 'Fills address', 'Places order']
});

// 3. Release Quality Gate Audit
const signoff = await orchestrator.generateReleaseSignoff({
  total: 40,
  passed: 40,
  failed: 0,
  durationMs: 38000
});
```

---

## 8. Verification & Operational KPIs

| Operational Metric | Target Benchmark | Verification Procedure |
| :--- | :--- | :--- |
| **Triage Execution Latency** | $< 2.5\text{s}$ per failure | Run `npm run agent:orchestrate triage` and measure elapsed duration |
| **Locator Healing Accuracy** | $\ge 90\%$ confidence score | Verify candidate rankings against Playwright semantic best practices |
| **Zero Code Pollution** | Clean test isolation | Validate that generated specs instantiate dynamic users without state residue |
| **Pipeline Reliability** | 100% SLA verification | Ensure Quality Gate aborts pipeline on critical path failures |
