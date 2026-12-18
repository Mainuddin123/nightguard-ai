import type { ScanFinding, VerifiedReport } from "../types.js";

export async function runVerifierAgent(findings: ScanFinding[]): Promise<VerifiedReport> {
  const safeUpdates = findings.filter((f) => !f.flakyTest);
  const needsReview = findings.filter((f) => Boolean(f.flakyTest));
  const summary = `Verified ${safeUpdates.length} safe updates; ${needsReview.length} flagged for flaky-test review.`;
  return { safeUpdates, needsReview, summary };
}