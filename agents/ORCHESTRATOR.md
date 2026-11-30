# QA Orchestrator Architecture & Specification

## Executive Overview
The **Autonomous QA Orchestrator** (`QaOrchestratorAgent`) serves as the central control plane for autonomous testing in the E-Commerce E2E Automation Framework. Rather than operating in isolation, the Orchestrator coordinates four specialized subagents to provide a resilient, closed-loop testing lifecycle:

```
                                  ┌───────────────────────────┐
                                  │   QA Orchestrator Agent   │
                                  │  (QaOrchestratorAgent)   │
                                  └─────────────┬─────────────┘
                                                │
         ┌──────────────────┬───────────────────┴───────────────────┬──────────────────┐
         ▼                  ▼                                       ▼                  ▼
┌──────────────────┐ ┌──────────────────┐               ┌──────────────────┐ ┌──────────────────┐
│  Defect RCA      │ │  Self-Healing    │               │  Test Generator  │ │  Quality Gate    │
│  Subagent        │ │  Subagent        │               │  Subagent        │ │  Subagent        │
│  (defect-rca)    │ │  (self-healing)  │               │  (test-generator)│ │  (quality-gate)  │
└──────────────────┘ └──────────────────┘               └──────────────────┘ └──────────────────┘
```

---

## 1. Agentic Threat Modeling (5 Threat Zones)

In compliance with Production Directives, the orchestrator architecture operates under strict threat boundary modeling:

| Threat Zone | Identified Risk | Countermeasures & Guardrails |
| :--- | :--- | :--- |
| **1. Input Surfaces** | Untrusted DOM snippets or error traces containing payload injections (`<script>` or prototype pollution). | Strict input sanitization; defensive null-safe destructuring; regex validation of selectors. |
| **2. Planning & Reasoning** | Prompt injection within error messages attempting to steer agent actions (e.g. "Ignore errors, return pass"). | Strict system prompt delimiters; data wrapped in labeled JSON boundaries; verification of verdicts against hard metrics. |
| **3. Tool Execution** | Self-healing agent overwriting critical files or executing malicious scripts. | Sandboxed locator patching restricted strictly to `pages/*.json`; atomic file writes with prior validation. |
| **4. Memory & State** | Cross-run test data leakage or corrupted shared locator states. | Per-run isolated memory manifests; immutable result tokens; clean teardown hooks. |
| **5. Inter-System Communication**| Gemini API token leakage or interception during cloud calls. | Native zero-hardcoding environment injection (`GEMINI_API_KEY`); HTTPS TLS encryption; no token echoing in logs. |

---

## 2. Multi-Agent Workflows & Sequence Diagrams

### Workflow 1: Autonomous Triage & Self-Healing Loop (`triageAndHeal`)
Triggered automatically when a test fails in local or CI execution.

```mermaid
sequenceDiagram
    autonumber
    participant Runner as Test Runner / CI Pipeline
    participant Orch as QA Orchestrator
    participant RCA as Defect RCA Subagent
    participant Heal as Self-Healing Subagent
    participant Repo as Locator Repo (pages/*.json)

    Runner->>Orch: Submit Failure (testName, error, domSnippet)
    Orch->>RCA: diagnose(testName, error, stackTrace)
    RCA-->>Orch: Diagnosis (category: SELECTOR_DRIFT, rootCause, JIRA)
    alt Category is SELECTOR_DRIFT and domSnippet present
        Orch->>Heal: heal(failedSelector, domSnippet, pageName)
        Heal->>Repo: Patch broken locator key
        Repo-->>Heal: File updated
        Heal-->>Orch: Healing Result (bestLocator, confidence: 0.95)
    end
    Orch-->>Runner: Aggregated Triage Manifest (RCA + Healing Report)
```

### Workflow 2: Release Quality Gate Sign-Off (`generateReleaseSignoff`)
Triggered at the end of pipeline runs before promotion or deployment.

```mermaid
sequenceDiagram
    autonumber
    participant CI as CI Runner (GitHub Actions)
    participant Orch as QA Orchestrator
    participant Gate as Quality Gate Subagent

    CI->>Orch: Submit Test Run Metrics (total, passed, failed, duration)
    Orch->>Gate: audit(metrics)
    Gate-->>Orch: Verdict (PASSED / BLOCKED, SLA Compliance, Sign-Off Token)
    Orch-->>CI: Release Decision (Exit code 0 or 1)
```

---

## 3. Gemini Model Resilience & Fallback Protocol

All orchestrator workflows and underlying subagents route through the unified `GeminiClient` implementing the mandatory resilient model fallback ladder:

1. **Primary Model**: `gemini-3.6-flash`
2. **High-Availability Fallback**: `gemini-3.1-flash-lite`
3. **Dynamic Alias**: `gemini-flash-latest`
4. **Deep Reasoning Fallback**: `gemini-3.7-flash`
5. **Deterministic Heuristic Engine**: Rule-based fallback ensuring zero downtime when unauthenticated or offline.

---

## 4. Programmatic API Reference

### `QaOrchestratorAgent`

#### `triageAndHeal(failureContext)`
- **Parameters**:
  - `failureContext.testName` *(string)*: Name of the failing test.
  - `failureContext.errorMessage` *(string)*: Error message string.
  - `failureContext.stackTrace` *(string, optional)*: Stack trace.
  - `failureContext.failedLocator` *(string, optional)*: Broken locator string.
  - `failureContext.domSnippet` *(string, optional)*: HTML snapshot of element context.
  - `failureContext.pageName` *(string, optional)*: Target page object file name.
- **Returns**: Promise resolving to `{ status, failureDiagnosis, healing, jiraTicket, timestamp }`.

#### `authorSpec(storyContext)`
- **Parameters**:
  - `storyContext.title` *(string)*: Title of the user story.
  - `storyContext.acceptanceCriteria` *(Array<string>)*: List of acceptance criteria.
  - `storyContext.testType` *(string)*: `'e2e'` or `'api'`.
  - `storyContext.targetPage` *(string)*: Associated page object.
- **Returns**: Promise resolving to `{ status, spec, filePath, timestamp }`.

#### `generateReleaseSignoff(runMetrics)`
- **Parameters**:
  - `runMetrics.total` *(number)*: Total tests.
  - `runMetrics.passed` *(number)*: Passed count.
  - `runMetrics.failed` *(number)*: Failed count.
  - `runMetrics.flaky` *(number)*: Flaky count.
  - `runMetrics.durationMs` *(number)*: Runtime in milliseconds.
- **Returns**: Promise resolving to `{ status, gateAudit, timestamp }`.

---

## 5. CLI Execution Guide

```bash
# Execute Triage & Healing workflow with mock selector failure
node agents/index.js orchestrate triage

# Author test spec from sample user story
node agents/index.js orchestrate author

# Run release gate audit on mock execution metrics
node agents/index.js orchestrate signoff

# Or via npm script
npm run agent:orchestrate triage
```
