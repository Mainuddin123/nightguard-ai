export interface SonarGateResult {
  status: "OK" | "WARN" | "ERROR" | "SKIPPED";
  detail: string;
}

export async function checkSonarQualityGate(): Promise<SonarGateResult> {
  const projectKey = process.env.SONAR_PROJECT_KEY?.trim();
  if (!projectKey) {
    return { status: "SKIPPED", detail: "SONAR_PROJECT_KEY not set" };
  }

  let host = (process.env.SONAR_HOST_URL ?? "https://sonarcloud.io").trim();
while (host.endsWith("/")) {
  host = host.slice(0, -1);
}
  const token = process.env.SONAR_TOKEN?.trim() ?? "";
  const url = `${host}/api/qualitygates/project_status?projectKey=${encodeURIComponent(projectKey)}`;

  const headers: Record<string, string> = { Accept: "application/json" };
  if (token) {
    headers.Authorization = `Basic ${Buffer.from(`${token}:`).toString("base64")}`;
  }

  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`SonarQube gate request failed (${res.status})`);
  }

  const data = (await res.json()) as {
    projectStatus?: { status?: string };
  };
  const status = data.projectStatus?.status ?? "ERROR";
  if (status !== "OK") {
    throw new Error(`SonarQube Quality Gate is ${status} for ${projectKey}`);
  }

  return { status: "OK", detail: `Quality Gate OK for ${projectKey}` };
}