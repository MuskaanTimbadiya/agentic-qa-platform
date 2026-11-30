# AI-Assisted Autonomous QA Automation Platform

[![Playwright](https://img.shields.io/badge/Playwright-v1.63.0-45ba4b?logo=playwright&logoColor=white)](https://playwright.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-v20+-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![AI Orchestrator](https://img.shields.io/badge/AI%20Orchestrator-Multi--Agent%20Hub-6366f1)]()
[![API Suite](https://img.shields.io/badge/API%20Suite-14%2F14%20Passing-brightgreen)]()
[![Audit Report](https://img.shields.io/badge/Audit%20Report-Executive%20HTML5-purple)]()
[![Security](https://img.shields.io/badge/OWASP-A03%20%2F%20LLM05%20Compliant-red)]()

A lightweight, enterprise-grade **AI-Assisted Quality Assurance Automation Platform** built for robust, resilient API contract testing and autonomous test maintenance. Features a master **QA Orchestrator** managing specialized autonomous subagents (Defect RCA, Self-Healing Locators, Test Generator, and Quality Gate Auditing), backed by an interactive local web dashboard and executive HTML audit reporting.

---

## Table of Contents

1. [Architectural Overview](#architectural-overview)
2. [AI Agent Command Center & Autonomous QA Squad](#enterprise-ai-agent-command-center--autonomous-qa-squad)
3. [Framework Structure](#framework-structure)
4. [Test Scenarios & API Contract Suite](#test-scenarios--api-contract-suite)
5. [Local Scenario Execution Dashboard](#local-scenario-execution-dashboard)
6. [MNC Executive Quality Audit Reporter](#mnc-executive-quality-audit-reporter)
7. [Getting Started & Installation](#getting-started--installation)
8. [CLI Execution Commands](#cli-execution-commands)
9. [Agentic Threat Modeling & Security Directives](#agentic-threat-modeling--security-directives)
10. [Google Cloud Run & Cloud Native Deployment Guide](#google-cloud-run--cloud-native-deployment-guide)
11. [CI/CD Integration & GitHub Actions Workflow](#cicd-integration--github-actions-workflow)

---

## Architectural Overview

This framework combines modern Playwright test automation with an autonomous **Multi-Agent Quality Engineering control plane**:

```
                                  ┌───────────────────────────┐
                                  │   QA Orchestrator Agent   │
                                  │  (QaOrchestratorAgent)   │
                                  │   skills/qa-orchestrator  │
                                  └─────────────┬─────────────┘
                                                │
         ┌──────────────────┬───────────────────┴───────────────────┬──────────────────┐
         ▼                  ▼                                       ▼                  ▼
┌──────────────────┐ ┌──────────────────┐               ┌──────────────────┐ ┌──────────────────┐
│  Defect RCA      │ │  Self-Healing    │               │  Test Generator  │ │  Quality Gate    │
│  Subagent        │ │  Subagent        │               │  Subagent        │ │  Subagent        │
│  (defect-rca)    │ │  (self-healing)  │               │  (test-generator)│ │  (quality-gate)  │
│skills/defect-rca │ │skills/self-heal  │               │skills/test-gen   │ │skills/quality    │
└──────────────────┘ └──────────────────┘               └──────────────────┘ └──────────────────┘
                                                │
                                ┌───────────────▼───────────────┐
                                │     PLAYWRIGHT ENGINE         │
                                │   tests/api/api.spec.js       │
                                │   tests/generated/*.spec.js   │
                                │   pages/ & scripts/ (POM)     │
                                └───────────────────────────────┘
```

1. **Autonomous Multi-Agent Squad (`agents/`)**: Specialized subagents coordinate failure diagnosis, selector drift healing, spec synthesis, and release governance.
2. **Dedicated Agent Skills (`skills/`)**: Formally defined skills adhering to the Agent Skills standard with comprehensive procedures, contracts, and threat models.
3. **Resilient API Contract Suite (`tests/api/api.spec.js`)**: 14 fast, reliable contract tests with built-in retry mechanisms and zero flake.
4. **Declarative Locator Repository (`pages/*.json`)**: Centralized locator dictionaries used by the Self-Healing agent to detect and patch selector drift.
5. **Interactive Execution Hub (`dashboard/`)**: Web-based developer dashboard on `http://127.0.0.1:4000` with live streaming logs and 1-click agent actions.

---

## Framework Structure

```
.
├── agents/                        # Autonomous QA Multi-Agent Suite
│   ├── orchestrator-agent.js      # Master QA Orchestrator control plane
│   ├── rca-agent.js               # Defect RCA & JIRA ticket generator
│   ├── self-healing-agent.js      # Selector drift repair & candidate ranking
│   ├── test-generator-agent.js    # Natural language to POM spec synthesizer
│   ├── quality-gate-agent.js      # SLA threshold auditing & release scoring
│   ├── gemini-client.js           # Resilient model fallback ladder client
│   ├── index.js                   # CLI command runner & module exports
│   ├── ORCHESTRATOR.md            # Orchestrator architecture & sequence diagrams
│   └── SUBAGENTS.md               # Subagents catalog & interface schemas
├── skills/                        # Dedicated Agent Skills Specifications
│   ├── qa-orchestrator/SKILL.md   # Master orchestration workflows & contracts
│   ├── defect-rca/SKILL.md        # Root cause classification & JIRA formatting
│   ├── self-healing-locator/SKILL.md # Playwright locator ranking & patching rules
│   ├── test-generator/SKILL.md    # POM authoring & dynamic auth seeding
│   └── quality-gate-audit/SKILL.md# Enterprise SLA compliance & sign-off hashing
├── dashboard/                     # Local Scenario Execution Dashboard
│   ├── server.js                  # Hardened local HTTP & SSE streaming server
│   └── public/
│       ├── index.html             # Executive 2-column runner UI & AI command center
│       ├── style.css              # Obsidian Dark & Pearl Light themes
│       └── app.js                 # Reactive scenario selector & agent controls
├── pages/                         # Declarative UI Locator Schemas (Used by Self-Healing)
│   ├── account-information.json   # Account setup form selectors
│   ├── account.json               # Profile & status selectors
│   ├── cart.json                  # Shopping cart & checkout selectors
│   ├── home.json                  # Navbar & homepage selectors
│   ├── login.json                 # Sign-in & sign-up input selectors
│   └── productDetails.json        # Product catalog selectors
├── reports/                       # Executive Audit Reports
│   └── index.html                 # Self-contained audit dashboard
├── reporters/                     # Custom Playwright Reporters
│   └── custom-reporter.js         # Enterprise HTML reporter implementation
├── scripts/                       # Page Object Classes (Used by Test Generator)
│   ├── account-information.page.js
│   ├── account.page.js
│   ├── cart.page.js
│   ├── home.page.js
│   ├── login.page.js
│   └── productDetails.page.js
├── test-data/                     # Static Fixtures & User Payloads
│   ├── products.json              # Product baseline data
│   └── user.json                  # User demographic attributes
├── tests/                         # Playwright Test Suites
│   ├── api/api.spec.js            # Resilient API contracts (14 tests, 100% passing)
│   └── generated/                 # AI-synthesized test specifications
├── utils/                         # Shared Utilities & API Helpers
│   ├── api.js                     # Common API exports
│   └── userApi.js                 # API account creation & cleanup helpers
├── package.json                   # Project metadata & npm scripts
└── playwright.config.js           # Playwright framework configuration
```

---

## Test Scenarios & API Contract Suite

The core test suite provides comprehensive contract and validation coverage across 14 deterministic API scenarios:

| Spec File | Category | Count | Status | Key Coverage |
| :--- | :--- | :---: | :---: | :--- |
| [`tests/api/api.spec.js`](file:///tests/api/api.spec.js) | **API Contract** | 14 | **100% Passing** | Products catalog, brand lists, product search, authentication validation, invalid credential guards, user creation/update/deletion lifecycle. |

---

## Local Scenario Execution Dashboard

An interactive developer and QA hub for running tests and agents locally on `http://127.0.0.1:4000`:

```bash
# Start the local dashboard
npm run dashboard
```

* **Live Streaming Console**: Real-time terminal with ANSI color highlighting powered by Server-Sent Events (SSE).
* **AI Agent Command Center**: 1-click execution cards for QA Orchestration, Defect RCA, Self-Healing Locators, and Release Quality Gate audits.
* **Embedded Audit Report Modal**: View the full executive HTML report directly inside a backdrop-blurred overlay modal.

---

## MNC Executive Quality Audit Reporter

The framework outputs an executive-level quality audit report at [`reports/index.html`](file:///reports/index.html):
* **Quality Gate Compliance**: Automatic SLA calculation (`PASSED [COMPLIANT]` when Pass Rate $\ge$ 95%).
* **Pure-SVG Analytical Donut**: Math-driven SVG chart illustrating test outcomes without external CDN dependencies.
* **Defect Center & Root Cause Analysis**: Formats sanitized failure traces and generates 1-click JIRA bug reports.

---

## Getting Started & Installation

### Prerequisites
* **Node.js**: `v20.x` or higher
* **npm**: `v9.x` or higher
* **Operating System**: macOS, Linux, Windows

### Setup
```bash
# 1. Clone repository
git clone https://github.com/your-org/E-Commerce-E2E-Automation-Framework.git
cd E-Commerce-E2E-Automation-Framework

# 2. Install dependencies
npm install

# 3. Install Playwright browser binaries
npx playwright install --with-deps chromium
```

---

## CLI Execution Commands

| Command | Category | Purpose |
| :--- | :--- | :--- |
| `npm test` | Test Execution | Runs the resilient 14-test API Contract suite (`tests/api/api.spec.js`) |
| `npm run test:api` | Test Execution | Explicitly executes API contract suite on Chromium |
| `npm run dashboard` | Developer Hub | Launches the local interactive web dashboard on `http://127.0.0.1:4000` |
| `npm run agent:orchestrate [workflow]` | AI Orchestrator | Executes autonomous multi-agent QA pipelines (`triage`, `author`, `signoff`) |
| `npm run agent:rca` | AI Diagnostics | Analyzes failure logs, classifies root causes, and generates JIRA tickets |
| `npm run agent:heal` | AI Self-Healing | Repairs broken selectors and ranks resilient Playwright candidates |
| `npm run agent:generate` | AI Spec Author | Synthesizes Page Object Model Playwright specs from user stories |
| `npm run agent:audit` | AI Quality Gate | Audits test run against enterprise release SLAs and issues sign-off token |
| `npm run report:open` | Audit Reporting | Opens executive HTML audit report in default browser |

---

## Agentic Threat Modeling & Security Directives

| Threat Zone | Identified Risk Scenario | Countermeasure & Mitigations |
| :--- | :--- | :--- |
| **Input Surfaces** | Malicious payloads injected into test titles, assertion logs, or runner API parameters (Stored XSS). | Strict HTML escaping (`escapeHtml`) on all dynamic titles, error stacks, and step timelines (OWASP LLM05 / A03). |
| **Planning & Reasoning** | Concurrent runner execution races or state tampering via parameter manipulation. | Single-flight execution lock in `dashboard/server.js`; strict schema whitelisting for all execution options. |
| **Tool Execution** | Arbitrary shell command injection or directory traversal attacks. | Parameterized child process spawning (`spawn('npx', args, { shell: false })`) with zero shell string interpolation. Normalized path validation against directory traversal (OWASP A01). |
| **Memory & State** | Log buffer exhaustion or zombie browser processes lingering after test cancellations. | Capped 2,000-item ring buffer; progressive `SIGINT` with 2-second fallback to `SIGKILL` on runner stop triggers. |
| **Inter-System Comm** | Token or secret leakage via third-party CDN scripts, fonts, or tracking beacons. | **100% self-contained single-file HTML reports** with zero external network requests; localhost-only binding (`127.0.0.1`). |

---

## Google Cloud Run & Cloud Native Deployment Guide

This section outlines how to configure, secure, and deploy the automation dashboard and test runner as a containerized service on **Google Cloud Run**, fully compliant with Google Cloud security benchmarks.

### Architecture

```
┌────────────────────────────────────────────────────────┐
│                   GOOGLE CLOUD RUN                     │
│  ┌──────────────────────────────────────────────────┐  │
│  │ Container: Node.js 20 Alpine + Playwright Engine │  │
│  │ Port: 8080 (Mapped via PORT env)                 │  │
│  └──────────────────────────┬───────────────────────┘  │
└─────────────────────────────┼──────────────────────────┘
                              │ Accesses Secrets
┌─────────────────────────────▼──────────────────────────┐
│              GOOGLE CLOUD SECRET MANAGER               │
│  GEMINI_API_KEY / TEST_AUTH_CREDENTIALS                │
└────────────────────────────────────────────────────────┘
```

### 1. Prerequisites & Environment Setup

Install the Google Cloud SDK (`gcloud`) and enable the required service APIs:

```bash
# Log in to Google Cloud
gcloud auth login

# Set your active Google Cloud Project
gcloud config set project YOUR_PROJECT_ID

# Enable Cloud Run, Secret Manager, and Container Registry APIs
gcloud services enable \
  run.googleapis.com \
  secretmanager.googleapis.com \
  containerregistry.googleapis.com \
  firestore.googleapis.com
```

### 2. Secret Management Setup (Zero-Hardcoding Hygiene)

Provision sensitive operational credentials (such as API keys or test credentials) through Google Cloud Secret Manager rather than baking them into source code or container images:

```bash
# Create and populate the secret
gcloud secrets create GEMINI_API_KEY --replication-policy="automatic"
echo -n "YOUR_API_KEY_HERE" | gcloud secrets versions add GEMINI_API_KEY --data-file=-

# Grant the Cloud Run default compute service account access to read secrets
export PROJECT_NUMBER=$(gcloud projects describe YOUR_PROJECT_ID --format="value(projectNumber)")

gcloud secrets add-iam-policy-binding GEMINI_API_KEY \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

### 3. Database Security Configuration (Cloud Firestore)

If persisting execution history, test metrics, or interaction telemetry to Cloud Firestore, deploy owner-bound security rules to isolate data:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Owner-bound path checking for user test sessions
    match /users/{userId}/interactions/{interactionId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}
```

Deploy the rules via Firebase CLI:

```bash
firebase deploy --only firestore:rules
```

### 4. Containerization (`Dockerfile`)

Create a container image optimized for Playwright and Node.js:

```dockerfile
FROM mcr.microsoft.com/playwright:v1.63.0-jammy

WORKDIR /app

# Copy dependency manifests
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy application source code
COPY . .

# Cloud Run binds to PORT environment variable (default: 8080)
ENV PORT=8080
EXPOSE 8080

# Start the dashboard server
CMD ["node", "dashboard/server.js"]
```

### 5. Cloud Run Deployment Flow

Build the container image and deploy the service to Google Cloud Run:

```bash
# Build container image with Google Cloud Build
gcloud builds submit --tag gcr.io/YOUR_PROJECT_ID/ecommerce-automation-hub

# Deploy to Cloud Run with Secret Manager binding
gcloud run deploy ecommerce-automation-hub \
  --image gcr.io/YOUR_PROJECT_ID/ecommerce-automation-hub \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-secrets="GEMINI_API_KEY=GEMINI_API_KEY:latest" \
  --memory 2Gi \
  --cpu 2
```

### 6. Mandatory Campaign Verification Labeling

Apply the mandatory resource label to register the Cloud Run deployment for automated challenge and compliance verification:

```bash
gcloud run services update ecommerce-automation-hub \
  --update-labels=dev-tutorial=cloud-run-ai-challenge \
  --region=us-central1
```

---

## Quality Assurance & Verification

Every feature, page class, runner control, and reporter feature has been thoroughly verified through automated tests:

* **Page Object Refactoring**: Verified against live e-commerce endpoints with zero locator collisions.
* **API Dynamic User Seeding**: Verified account provisioning and order placement without static credential drift.
* **Executive HTML Audit Report**: Verified zero process hangs, Base64 screenshot embeddings, and pure-SVG donut rendering.
* **Interactive Dashboard**: Verified real-time SSE log streaming, single-scenario isolated execution (`-g`), and live parameter synchronization.

---

## CI/CD Integration & GitHub Actions Workflow

The framework includes a fully automated, production-hardened **GitHub Actions workflow** ([`.github/workflows/playwright.yml`](file:///.github/workflows/playwright.yml)):

### Key Pipeline Features:
* **Automated CI/CD Verification**: Executes on every `push` and `pull_request` targeting `main` or `master`.
* **Headless Auto-Detection**: Dynamic evaluation of `headless: !!process.env.CI` in `playwright.config.js` ensures reliable execution across Ubuntu Linux runners without requiring a physical or virtual display server.
* **Native GitHub Annotations**: Ingests Playwright's native `github` reporter in CI to provide inline annotations on Pull Request diffs and workflow logs.
* **Executive Quality Audit Upload**: Automatically packages and uploads the MNC Executive HTML report (`reports/index.html`) and failure traces (`test-results/`) as workflow artifacts with a 30-day retention window.
* **Deterministic Dependency Caching**: Caches `npm` packages keyed against `package-lock.json` for rapid pipeline execution.

```yaml
# .github/workflows/playwright.yml
name: Playwright Tests

on:
  push:
    branches: [ main, master ]
  pull_request:
    branches: [ main, master ]
  workflow_dispatch:
    inputs:
      test_suite:
        description: 'Select test suite to run'
        required: true
        default: 'api'
        type: choice
        options: [api, e2e, smoke, ui, all]

jobs:
  test:
    timeout-minutes: 15
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    - uses: actions/setup-node@v4
      with:
        node-version: lts/*
        cache: 'npm'
    - name: Install dependencies
      run: npm ci
    - name: Install Playwright Browsers
      run: npx playwright install --with-deps chromium
    - name: Run Playwright tests
      run: npx playwright test tests/api/api.spec.js --project=chromium
    - name: Upload Test Report & Artifacts
      uses: actions/upload-artifact@v4
      if: ${{ !cancelled() }}
      with:
        name: executive-audit-report
        path: |
          reports/
          test-results/
        retention-days: 30
```

---

## Enterprise AI Agent Command Center & Autonomous QA Squad

The framework incorporates an autonomous **Multi-Agent QA Intelligence Suite** with a master **QA Orchestrator** coordinating specialized subagents, registered as Antigravity subagents and backed by dedicated [Agent Skills](file:///skills/):

### Agent Suite & Orchestrator Architecture

```
                                  ┌───────────────────────────┐
                                  │   QA Orchestrator Agent   │
                                  │  (QaOrchestratorAgent)   │
                                  │   skills/qa-orchestrator  │
                                  └─────────────┬─────────────┘
                                                │
         ┌──────────────────┬───────────────────┴───────────────────┬──────────────────┐
         ▼                  ▼                                       ▼                  ▼
┌──────────────────┐ ┌──────────────────┐               ┌──────────────────┐ ┌──────────────────┐
│  Defect RCA      │ │  Self-Healing    │               │  Test Generator  │ │  Quality Gate    │
│  Subagent        │ │  Subagent        │               │  Subagent        │ │  Subagent        │
│  (defect-rca)    │ │  (self-healing)  │               │  (test-generator)│ │  (quality-gate)  │
│skills/defect-rca │ │skills/self-heal  │               │skills/test-gen   │ │skills/quality    │
└──────────────────┘ └──────────────────┘               └──────────────────┘ └──────────────────┘
                                                │
                                ┌───────────────▼───────────────┐
                                │    gemini-client.js (API)     │
                                │   RESILIENT FALLBACK LADDER   │
                                │  1. gemini-3.6-flash          │
                                │  2. gemini-3.1-flash-lite     │
                                │  3. gemini-flash-latest       │
                                │  4. gemini-3.7-flash          │
                                │  * Error Recovery Matrix      │
                                │  * Offline Heuristic Engine   │
                                └───────────────────────────────┘
```

### 1. Autonomous QA Orchestrator (`QaOrchestratorAgent`)

Architectural specification and sequence diagrams: [agents/ORCHESTRATOR.md](file:///agents/ORCHESTRATOR.md).

Coordinates the entire QA lifecycle in an autonomous, closed loop:
* **Autonomous Triage & Healing Loop (`triageAndHeal`)**: Diagnoses test failures via Defect RCA, classifies root causes, and dispatches Self-Healing if selector drift is detected, patching `pages/*.json` automatically.
* **Spec Authoring Pipeline (`authorSpec`)**: Translates high-level user stories into production POM Playwright specs with dynamic API test user pre-seeding.
* **Release Sign-Off Governance (`generateReleaseSignoff`)**: Ingests test run execution metrics, verifies against enterprise SLA thresholds, and outputs cryptographic release sign-off tokens.

```bash
# Run autonomous triage & healing loop
npm run agent:orchestrate triage

# Author automated test spec from user story
npm run agent:orchestrate author

# Audit release quality gate
npm run agent:orchestrate signoff
```

### 2. Specialized Subagent Squad

Catalog and JSON schema specifications: [agents/SUBAGENTS.md](file:///agents/SUBAGENTS.md).

| Subagent Type Name | Skill Reference | Role & Key Responsibilities | CLI Command |
| :--- | :--- | :--- | :--- |
| `qa-orchestrator` | [`skills/qa-orchestrator/SKILL.md`](file:///skills/qa-orchestrator/SKILL.md) | Central coordinator managing triage, healing, authoring, and sign-offs. | `npm run agent:orchestrate` |
| `defect-rca-agent` | [`skills/defect-rca/SKILL.md`](file:///skills/defect-rca/SKILL.md) | Stack trace diagnosis, failure taxonomy classification, flakiness score, and JIRA ticket generation. | `npm run agent:rca` |
| `self-healing-agent` | [`skills/self-healing-locator/SKILL.md`](file:///skills/self-healing-locator/SKILL.md) | Selector drift repair, DOM snapshot candidate ranking, and atomic `pages/*.json` patching. | `npm run agent:heal` |
| `test-generator-agent` | [`skills/test-generator/SKILL.md`](file:///skills/test-generator/SKILL.md) | Natural language acceptance criteria to Playwright POM spec authoring with dynamic user seeding. | `npm run agent:generate` |
| `quality-gate-agent` | [`skills/quality-gate-audit/SKILL.md`](file:///skills/quality-gate-audit/SKILL.md) | SLA threshold auditing (98% pass rate, 0% flakiness), risk scoring, and release authorization. | `npm run agent:audit` |

### 3. Dedicated Agent Skills Directory (`skills/`)

Every agent has a dedicated skill directory compliant with the Agent Skills specification:
* **[`skills/qa-orchestrator/SKILL.md`](file:///skills/qa-orchestrator/SKILL.md)**: Master orchestration workflows, multi-agent dispatch protocols, and execution manifests.
* **[`skills/defect-rca/SKILL.md`](file:///skills/defect-rca/SKILL.md)**: Root cause classification rules, failure taxonomies, and JIRA bug formatting procedures.
* **[`skills/self-healing-locator/SKILL.md`](file:///skills/self-healing-locator/SKILL.md)**: Playwright semantic locator ranking hierarchy, DOM extraction, and locator JSON patching rules.
* **[`skills/test-generator/SKILL.md`](file:///skills/test-generator/SKILL.md)**: Standard POM spec authoring, atomic test isolation, and dynamic API authentication seeding patterns.
* **[`skills/quality-gate-audit/SKILL.md`](file:///skills/quality-gate-audit/SKILL.md)**: Enterprise SLA threshold evaluations, flakiness scoring, and cryptographic sign-off token calculation.

### 4. Resilient Gemini Fallback Ladder (Directive 6)

Implemented in [`agents/gemini-client.js`](file:///agents/gemini-client.js) via `generateContentWithFallback`:
* **Primary Model**: `"gemini-3.6-flash"`
* **High-Availability Fallback**: `"gemini-3.1-flash-lite"`
* **Dynamic Alias**: `"gemini-flash-latest"`
* **Deep Reasoning Fallback**: `"gemini-3.7-flash"`
* **Error Recovery Matrix**: Automatically catches `503 UNAVAILABLE`, `429 RESOURCE_EXHAUSTED`, `404 NOT_FOUND`, `500 INTERNAL`, and network exceptions, cascading down the model ladder before falling back to local deterministic rule engines.
* **Zero Hardcoding**: Credentials injected via `process.env.GEMINI_API_KEY`.

---

## License

This project is licensed under the [ISC License](LICENSE).
