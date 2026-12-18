import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import type { WorkflowCheckpoint } from "../types.js";

export class CheckpointStore {
  private readonly stateFile: string;
  private readonly journalFile: string;

  constructor(stateDir: string) {
    mkdirSync(stateDir, { recursive: true });
    this.stateFile = join(stateDir, "checkpoint.json");
    this.journalFile = join(stateDir, "checkpoints.jsonl");
  }

  load(runId: string): WorkflowCheckpoint {
    if (!existsSync(this.stateFile)) {
      return { runId, completedSteps: [], artifacts: {}, updatedAt: new Date().toISOString() };
    }
    const parsed = JSON.parse(readFileSync(this.stateFile, "utf8")) as WorkflowCheckpoint;
    if (parsed.runId !== runId) {
      return { runId, completedSteps: [], artifacts: {}, updatedAt: new Date().toISOString() };
    }
    return parsed;
  }

  save(checkpoint: WorkflowCheckpoint): void {
    const payload: WorkflowCheckpoint = { ...checkpoint, updatedAt: new Date().toISOString() };
    const tmpFile = `${this.stateFile}.tmp`;
    writeFileSync(tmpFile, JSON.stringify(payload, null, 2), "utf8");
    renameSync(tmpFile, this.stateFile);
    appendFileSync(this.journalFile, `${JSON.stringify(payload)}\n`, "utf8");
  }
}