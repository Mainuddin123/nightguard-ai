import type { ScanFinding } from "../types.js";

export async function runScannerAgent(_repoRoot: string): Promise<ScanFinding[]> {
  return [
    { pkg: "undici", current: "6.19.0", target: "6.21.0", flakyTest: "tests/http-retry.spec.ts" },
    { pkg: "zod", current: "3.23.0", target: "3.24.0" },
  ];
}