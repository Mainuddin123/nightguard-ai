export interface ScanFinding {
  pkg: string;
  current: string;
  target: string;
  flakyTest?: string;
}

export interface VerifiedReport {
  safeUpdates: ScanFinding[];
  needsReview: ScanFinding[];
  summary: string;
}

export interface WorkflowCheckpoint {
  runId: string;
  completedSteps: string[];
  artifacts: Record<string, unknown>;
  updatedAt: string;
}

export interface SonarGateResult {
  status: "OK" | "WARN" | "ERROR" | "SKIPPED";
  detail: string;
}