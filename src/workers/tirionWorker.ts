import { execFileSync } from "node:child_process";

export function runTirionPrompt(prompt: string, cwd = process.cwd()): string {
  return execFileSync("tirion", ["--prompt", prompt], {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    timeout: 10 * 60 * 1000,
  }).trim();
}