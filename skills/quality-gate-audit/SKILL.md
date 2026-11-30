---
name: quality-gate-audit
description: "CI/CD Quality Gate audit skill evaluating Playwright test execution results against enterprise SLA thresholds (pass rate, flakiness, duration) with automated release sign-off decisions and risk scoring."
version: "1.0.0"
risk: low
source: enterprise-qa-engineering
tags: [quality-gate, sla, release-signoff, audit, ci-cd, devops]
---

# Enterprise Quality Gate Audit Specification

## 1. Executive Summary

The `quality-gate-audit` skill acts as an automated release governor for continuous integration and delivery (CI/CD) pipelines. It extracts execution telemetry from Playwright test runs, evaluates performance against multinational enterprise SLA thresholds, calculates a deployment risk index, and issues a cryptographic release sign-off authorization token.

```mermaid
flowchart TD
    Report["Playwright Test Execution Telemetry"] --> Collector["Metrics Extraction Engine"]
    Collector --> Evaluator{"SLA Compliance Rule Engine"}
    
    Evaluator -->|"Pass Rate >= 98% & Flake == 0%"| VerdictPass["VERDICT: GO (Risk: LOW)"]
    Evaluator -->|"Pass Rate 95% - 97%"| VerdictWarn["VERDICT: CONDITIONAL_GO (Risk: MEDIUM)"]
    Evaluator -->|"Pass Rate < 95% OR Critical Failure"| VerdictBlock["VERDICT: NO_GO (Risk: CRITICAL)"]
    
    VerdictPass --> TokenGen["Generate SHA256 Sign-off Token"]
    VerdictWarn --> TokenGen
    VerdictBlock --> BlockPipeline["Abort Pipeline (Exit Code 1)"]
```

---

## 2. SLA Compliance Matrix & Scoring Model

### Quality Threshold Matrix

| Dimension | Target SLA | Warning Ceiling | Blocking Condition |
| :--- | :--- | :--- | :--- |
| **Pass Rate** | $\ge 98.0\%$ | $95.0\% \le \text{Rate} < 98.0\%$ | $< 95.0\%$ |
| **Flakiness Index** | $0.0\%$ | $1.0\% - 2.0\%$ | $> 2.0\%$ |
| **Execution Duration** | $\le 300\text{s}$ | $301\text{s} - 480\text{s}$ | $> 600\text{s}$ |
| **Critical Flows (Auth/Checkout)** | $0$ failures | N/A | $\ge 1$ failure |

### Risk Index Computation
The deployment risk score is mathematically derived across execution telemetry:
$$\text{Risk Score} = \min\left(100, (\text{failed} \times 25) + (\text{flaky} \times 15) + \text{durationPenalty}\right)$$

- **`LOW` (0 - 20)**: Full release clearance (`GO`).
- **`MEDIUM` (21 - 49)**: Conditional approval requiring lead confirmation (`CONDITIONAL_GO`).
- **`HIGH` / `CRITICAL` (50 - 100)**: Immediate pipeline veto (`NO_GO`).

---

## 3. Input & Output Contracts

### Input Contract
```json
{
  "totalTests": 40,
  "passed": 40,
  "failed": 0,
  "flaky": 0,
  "totalTimeSec": 38.5
}
```

### Output Contract
```json
{
  "success": true,
  "evaluation": {
    "releaseDecision": "GO",
    "riskLevel": "LOW",
    "executiveSummary": "All 40 scenarios met enterprise MNC quality thresholds.",
    "slaCompliance": {
      "passRateMet": true,
      "zeroDefectMet": true,
      "durationMet": true
    },
    "signOffToken": "sig_a4f89d02e3b1c",
    "deploymentSignOffNotes": "Automated QA sign-off granted for production deployment."
  }
}
```

---

## 4. CLI & Programmatic Reference

```bash
# Execute standalone Quality Gate audit on latest test run
npm run agent:audit
```

```javascript
import { QualityGateAgent } from './agents/quality-gate-agent.js';

const gateAgent = new QualityGateAgent();
const audit = await gateAgent.evaluate({
  totalTests: 40,
  passed: 40,
  failed: 0,
  flaky: 0,
  totalTimeSec: 38.5
});

console.log(audit.evaluation.releaseDecision); // 'GO'
console.log(audit.evaluation.signOffToken);     // 'sig_a4f89d02e3b1c'
```
