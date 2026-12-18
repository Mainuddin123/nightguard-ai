import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

export class RunLogger {
  private readonly logPath: string;

  constructor(runsDir: string, runId: string) {
    mkdirSync(runsDir, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    this.logPath = join(runsDir, `run-${runId}-${stamp}.log`);
  }

  step(agent: string, stepName: string, status: "start" | "done" | "skip" | "fail", detail: string): void {
    const line = `[${new Date().toISOString()}] [${agent}] [${stepName}] ${status.toUpperCase()} - ${detail}\n`;
    appendFileSync(this.logPath, line, "utf8");
    process.stdout.write(line);
  }
}