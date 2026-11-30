// @ts-check
import { DefectRcaAgent } from './rca-agent.js';
import { SelfHealingAgent } from './self-healing-agent.js';
import { TestGeneratorAgent } from './test-generator-agent.js';
import { QualityGateAgent } from './quality-gate-agent.js';
import { QaOrchestratorAgent } from './orchestrator-agent.js';
import { MODEL_FALLBACK_LADDER } from './gemini-client.js';
import { loadEnv } from './env-loader.js';

export {
  QaOrchestratorAgent,
  DefectRcaAgent,
  SelfHealingAgent,
  TestGeneratorAgent,
  QualityGateAgent,
  MODEL_FALLBACK_LADDER,
  loadEnv,
};

/**
 * CLI Entrypoint for AI Agents
 */
async function main() {
  const args = process.argv.slice(2);
  const command = args[0] ? args[0].toLowerCase() : 'help';

  console.log('============================================================');
  console.log('🤖 Enterprise E-Commerce Automation Framework - AI Agent Hub');
  console.log('============================================================\n');

  try {
    switch (command) {
      case 'rca': {
        const agent = new DefectRcaAgent();
        console.log('🔍 Executing Defect RCA & Failure Diagnostics Agent...');
        const result = await agent.analyze();
        console.log(`\nModel Engine: ${result.modelUsed} (Fallback: ${result.isAiFallback})`);
        console.log(`Defect Category: [${result.analysis.defectCategory}] (Confidence: ${result.analysis.confidenceScore}%)`);
        console.log(`Root Cause: ${result.analysis.rootCauseSummary}`);
        console.log(`\nActionable Remediation:\n${result.analysis.actionableRemediation}`);
        console.log(`\nDrafted JIRA Defect Ticket:\n${JSON.stringify(result.analysis.jiraTicket, null, 2)}`);
        break;
      }

      case 'heal': {
        const selector = args[1] || "button.btn-login-submit";
        const page = args[2] || "login.json";
        const agent = new SelfHealingAgent();
        console.log(`🩹 Executing Self-Healing Locator Agent for: "${selector}" (Page: ${page})...`);
        const result = await agent.heal({ brokenSelector: selector, pageName: page });
        console.log(`\nModel Engine: ${result.modelUsed} (Fallback: ${result.isAiFallback})`);
        console.log(`Failure Reason: ${result.healingResult.failureReason}\n`);
        console.log('Recommended Healed Candidates:');
        result.healingResult.candidates.forEach((c) => {
          console.log(`  [Rank ${c.rank}] (${c.confidenceScore}% Confidence) Strategy: ${c.strategy}`);
          console.log(`    Locator: ${c.locator}`);
          console.log(`    Syntax : ${c.playwrightSyntax}`);
          console.log(`    Reason : ${c.rationale}\n`);
        });
        break;
      }

      case 'generate': {
        const prompt = args.slice(1).join(' ') || 'User applies seasonal discount code and completes order';
        const agent = new TestGeneratorAgent();
        console.log(`⚡ Executing Scenario Generator Agent for:\n"${prompt}"...\n`);
        const result = await agent.generate({ prompt, suiteType: 'generated' });
        console.log(`Model Engine: ${result.modelUsed} (Fallback: ${result.isAiFallback})`);
        console.log(`Target Spec: ${result.result.suggestedFilePath}`);
        console.log('\n--- Generated Playwright Test Spec ---');
        console.log(result.result.generatedCode);
        break;
      }

      case 'audit': {
        const agent = new QualityGateAgent();
        console.log('🛡️ Executing Quality Gate & Release Readiness Agent...');
        const result = await agent.evaluate();
        console.log(`\nModel Engine: ${result.modelUsed} (Fallback: ${result.isAiFallback})`);
        console.log(`Release Verdict: [${result.evaluation.releaseDecision}] (Risk Level: ${result.evaluation.riskLevel})`);
        console.log(`Executive Summary: ${result.evaluation.executiveSummary}`);
        console.log('\nCritical Findings:');
        result.evaluation.criticalFindings.forEach((f) => console.log(`  • ${f}`));
        console.log('\nAction Items:');
        result.evaluation.recommendedActionItems.forEach((a) => console.log(`  • ${a}`));
        console.log(`\nSign-off Comment: "${result.evaluation.deploymentSignOffNotes}"`);
        break;
      }

      case 'orchestrate': {
        const subAction = args[1] ? args[1].toLowerCase() : 'triage';
        const orchestrator = new QaOrchestratorAgent();
        console.log(`🎯 Executing QA Orchestrator (Workflow: ${subAction})...\n`);

        if (subAction === 'author') {
          const userPrompt = args.slice(2).join(' ') || 'User filters by Women Dress, adds to cart, and checks out';
          const res = await orchestrator.authorSpec({ prompt: userPrompt, suiteType: 'generated' });
          console.log(`Target Spec File: ${res.specResult?.suggestedFilePath}`);
          console.log(`Execution Command: ${res.executionCommand}`);
          console.log('\n--- Synthesized POM Spec Code ---\n' + res.specResult?.generatedCode);
        } else if (subAction === 'signoff') {
          const res = await orchestrator.generateReleaseSignoff();
          console.log(`Release Verdict: [${res.verdict}] (Risk: ${res.riskLevel})`);
          console.log(`Executive Sign-off: ${res.executiveSignOffComment}`);
          console.log(`Pass Rate: ${res.slaMetrics?.passRate}% (${res.slaMetrics?.passed}/${res.slaMetrics?.totalTests})`);
        } else {
          // Default: Triage and Heal
          const res = await orchestrator.triageAndHeal();
          console.log(`Triage Status: ${res.summary.defectCategory} (Confidence: ${res.summary.confidence}%)`);
          console.log(`Release Verdict: [${res.summary.releaseVerdict}]`);
          console.log(`Root Cause: ${res.rca?.rootCauseSummary}`);
          if (res.healing) {
            console.log(`\n🩹 Self-Healing Triggered: Generated ${res.healing.candidates?.length} resilient candidates.`);
            console.log(`   Top Candidate: ${res.healing.candidates?.[0]?.locator}`);
          }
        }
        break;
      }

      default: {
        console.log('Usage: node agents/index.js <command> [arguments]\n');
        console.log('Available AI Agents:');
        console.log('  orchestrate [triage|author|signoff]  Run autonomous multi-agent QA workflows');
        console.log('  rca                                  Diagnose latest failure and generate JIRA RCA ticket');
        console.log('  heal <selector> [page]               Self-heal a broken locator with resilient candidates');
        console.log('  generate <userStory>                 Generate production-ready POM Playwright test spec');
        console.log('  audit                                Evaluate audit report against enterprise release SLAs\n');
        break;
      }
    }
  } catch (err) {
    console.error('\n❌ Agent execution error:', err.message);
    process.exit(1);
  }
}

// Execute when invoked directly from CLI
if (process.argv[1] && process.argv[1].endsWith('agents/index.js')) {
  main();
}
