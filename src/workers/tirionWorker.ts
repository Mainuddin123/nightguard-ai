import { execFileSync } from "node:child_process";

const SAFE_WINDOWS_PATH = [
  "C:\\Windows\\System32",
  "C:\\Windows",
  "C:\\Windows\\System32\\Wbem",
].join(";");

export function runTirionPrompt(prompt: string, cwd = process.cwd()): string {
  const command = process.env.TIRION_BIN?.trim() || "tirion";
  const safePath = process.platform === "win32" ? SAFE_WINDOWS_PATH : "/usr/local/bin:/usr/bin:/bin";

  const env: NodeJS.ProcessEnv = {
    ...process.env,
    PATH: safePath,
    ...(process.platform === "win32" ? { Path: safePath } : {}),
  };

  return execFileSync(command, ["--prompt", prompt], {
    cwd,
    env,
    encoding: "utf8",
  });
}