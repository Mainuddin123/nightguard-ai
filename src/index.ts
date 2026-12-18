import "node:process";
import { CheckpointStore } from "./store/checkpointStore.js";
import { RunLogger } from "./logger/runLogger.js";
import { runScannerAgent } from "./agents/scannerAgent.js";
import { runVerifierAgent } from "./agents/verifierAgent.js";
import { checkSonarQualityGate } from "./workers/sonarGate.js";
import { runTirionPrompt } from "./workers/tirionWorker.js";
import type { ScanFinding, SonarGateResult, VerifiedReport } from "./types.js";

const RUN_ID = "nightly-triage-v1";
const stateDir = process.env.OMEGA_STATE_DIR ?? "./state";
const runsDir = process.env.OMEGA_RUNS_DIR ?? "./runs";
const crashAtStep = Number(process.env.SIMULATE_CRASH_AT_STEP ?? "0");
const loopMode = process.argv.includes("--loop");
const intervalSec = Math.max(5, Number(process.env.LOOP_INTERVAL_SEC ?? "900") || 900);

let stopping = false;
function requestStop(signal: string): void {
  stopping = true;
  process.stdout.write(`[${new Date().toISOString()}] [Runner] Received ${signal}; finishing current checkpoint boundary.\n`);
}
process.on("SIGINT", () => requestStop("SIGINT"));
process.on("SIGTERM", () => requestStop("SIGTERM"));

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    timer.unref();
  });
}

async function runOnce(logger: RunLogger, store: CheckpointStore): Promise<void> {
  const checkpoint = store.load(RUN_ID);
  const done = new Set(checkpoint.completedSteps);

  const runStep = async <T>(
    stepNumber: number,
    agent: string,
    stepName: string,
    fn: () => Promise<T>,
  ): Promise<T> => {
    if (done.has(stepName)) {
      logger.step(agent, stepName, "skip", "resumed from saved checkpoint");
      return checkpoint.artifacts[stepName] as T;
    }

    logger.step(agent, stepName, "start", "executing");
    const result = await fn();

    if (crashAtStep === stepNumber) {
      logger.step(agent, stepName, "fail", `simulated crash before checkpoint commit (step ${stepNumber})`);
      process.exit(1);
    }

    checkpoint.artifacts[stepName] = result;
    checkpoint.completedSteps.push(stepName);
    done.add(stepName);
    store.save(checkpoint);
    logger.step(agent, stepName, "done", "checkpoint persisted");
    return result;
  };

  const findings = await runStep<ScanFinding[]>(1, "ScannerAgent", "scan_deps_and_tests", () =>
    runScannerAgent(process.cwd()),
  );

  const report = await runStep<VerifiedReport>(2, "VerifierAgent", "verify_and_summarize", () =>
    runVerifierAgent(findings),
  );

  const gate = await runStep<SonarGateResult>(3, "QualityGuard", "sonar_quality_gate", () =>
    checkSonarQualityGate(),
  );

  if (report.needsReview.length > 0 && process.env.ENABLE_TIRION_WORKER === "1") {
    await runStep<string>(4, "RepairAgent", "tirion_triage_handoff", async () =>
      runTirionPrompt(
        `Review flaky test findings and draft a minimal fix plan: ${JSON.stringify(report.needsReview)}`,
      ),
    );
  }

  logger.step("VerifierAgent", "morning_digest", "done", `${report.summary} | ${gate.detail}`);
}

async function main(): Promise<void> {
  const store = new CheckpointStore(stateDir);
  const logger = new RunLogger(runsDir, RUN_ID);
  let cycle = 0;

  do {
    cycle += 1;
    logger.step("Runner", "cycle", "start", `starting cycle ${cycle}`);
    await runOnce(logger, store);
    logger.step("Runner", "heartbeat", "done", `cycle ${cycle} complete; next in ${intervalSec}s`);

    if (!loopMode || stopping) break;

    const deadline = Date.now() + intervalSec * 1000;
    while (!stopping && Date.now() < deadline) {
      await sleep(1000);
    }
  } while (!stopping);
}

main().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error(`NightShift failed: ${msg}`);
  process.exit(1);
});