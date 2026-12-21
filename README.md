[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=Mainuddin123_nightguard-ai&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=Mainuddin123_nightguard-ai)

# NightGuard AI

**Autonomous security triage and quality-gate platform.**

NightGuard AI pairs the application stack with `omega-nightshift`, a two-agent runner that performs checkpointed dependency and test-signal scans, enforces SonarQube Cloud quality gates, and captures unattended telemetry for long-running (up to 6-hour) sessions.

---

## Table of Contents

- [Features](#features)
- [How It Works](#how-it-works)
- [Repository Structure](#repository-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Usage](#usage)
- [SonarQube Cloud Quality Gate](#sonarqube-cloud-quality-gate)
- [Shutdown Safety](#shutdown-safety)
- [Troubleshooting](#troubleshooting)
- [Security](#security)
- [License](#license)

---

## Features

- **Two-agent pipeline**: a Scanner agent detects findings and a Verifier agent separates safe updates from items that need human review.
- **Checkpointed execution**: progress is persisted after each step, so interrupted runs resume cleanly.
- **Quality-gate enforcement**: queries the SonarQube Cloud `project_status` API using native `fetch`.
- **Unattended operation**: `--loop` mode runs cycles on a configurable interval and records heartbeats.
- **Graceful shutdown**: `SIGINT`/`SIGTERM` handlers finish the active checkpoint boundary before exit.
- **Optional triage handoff**: forwards review items to the Tirion worker when enabled.
- **Fault injection**: simulate a crash before commit to test recovery paths.

## How It Works

```text
Scanner Agent  ->  Verifier Agent  ->  Sonar Quality Gate  ->  Checkpoint + Logs
 (ScanFinding[])    (VerifiedReport)     (pass / fail)          (./state, ./runs)
                          |
                          +--> needsReview.length > 0 --> Tirion Worker (optional)
```

1. **Scan**: `scannerAgent` inspects dependencies and test signals and emits `ScanFinding[]`.
2. **Verify**: `verifierAgent` splits findings into safe updates and items needing review, producing a `VerifiedReport`.
3. **Gate**: `sonarGate` checks the SonarQube Cloud Quality Gate for the configured project.
4. **Persist**: `checkpointStore` saves checkpoints and artifacts; `runLogger` records cycle starts, skips, and heartbeats.
5. **Hand off** (optional): when review items exist and `ENABLE_TIRION_WORKER=1`, `tirionWorker` triggers `tirion_triage_handoff`.

## Repository Structure

```text
nightguard-ai/
└── omega-nightshift/
    ├── src/
    │   ├── agents/
    │   │   ├── scannerAgent.ts       # Scans dependencies & test signals -> ScanFinding[]
    │   │   └── verifierAgent.ts      # Splits safe updates vs. review -> VerifiedReport
    │   ├── logger/
    │   │   └── runLogger.ts          # Writes cycle starts, skips, and heartbeats to ./runs
    │   ├── store/
    │   │   └── checkpointStore.ts    # Persists checkpoints & artifacts to ./state
    │   ├── workers/
    │   │   ├── sonarGate.ts          # SonarQube Cloud project_status gate (native fetch)
    │   │   └── tirionWorker.ts       # Optional handoff when needsReview.length > 0
    │   ├── index.ts                  # CLI, --loop runner, SIGINT/SIGTERM shutdown
    │   └── types.ts                  # Shared types & SonarGateResult
    ├── state/                        # Runtime checkpoint snapshots
    ├── runs/                         # Runtime cycle & heartbeat logs
    ├── package.json
    └── tsconfig.json
```

## Getting Started

### Prerequisites

- Node.js 18 or later (required for native `fetch`)
- npm
- A SonarQube Cloud account with the project imported (see [below](#sonarqube-cloud-quality-gate))

### Installation

```bash
git clone https://github.com/Mainuddin123/nightguard-ai.git
cd nightguard-ai/omega-nightshift
npm install
```

## Configuration

Create `omega-nightshift/.env`:

```env
SONAR_HOST_URL=https://sonarcloud.io
SONAR_PROJECT_KEY=your_project_key
SONAR_TOKEN=your_sonar_token
ENABLE_TIRION_WORKER=0
LOOP_INTERVAL_SEC=900
OMEGA_STATE_DIR=./state
OMEGA_RUNS_DIR=./runs
```

| Variable | Description | Default |
| --- | --- | --- |
| `SONAR_HOST_URL` | SonarQube Cloud endpoint: `https://sonarcloud.io`, `https://sonarqube.us`, or `https://sonarqube.au` | `https://sonarcloud.io` |
| `SONAR_PROJECT_KEY` | Project key used for Quality Gate verification | none (required) |
| `SONAR_TOKEN` | Authentication token for SonarQube Cloud | none (required) |
| `ENABLE_TIRION_WORKER` | Set to `1` to trigger `tirion_triage_handoff` on review items | `0` |
| `LOOP_INTERVAL_SEC` | Seconds between cycles in `--loop` mode (minimum `5`) | `900` |
| `OMEGA_STATE_DIR` | Directory for checkpoint snapshots | `./state` |
| `OMEGA_RUNS_DIR` | Directory for cycle and heartbeat logs | `./runs` |
| `SIMULATE_CRASH_AT_STEP` | Optional pre-commit fault injection for testing recovery | unset |

> **Never commit `.env`.** Confirm it is listed in `.gitignore`.

## Usage

Run from `omega-nightshift/`:

```bash
npm run typecheck   # Type-check the project
npm start           # Run a single scan cycle
npm run loop        # Run continuously every LOOP_INTERVAL_SEC seconds
```

To run NightGuard as a backend stage, set `OMEGA_STAGE_CMD` (adjust the path to your checkout):

```bash
OMEGA_STAGE_CMD="npm --prefix <path-to>/omega-nightshift run tick"
```

### Unattended 6-hour telemetry capture

1. Confirm the Quality Gate shows **Passed**.
2. Start the loop with `npm run loop`.
3. Monitor heartbeats and cycle logs in `./runs`.
4. Stop at any time with `Ctrl+C`; the runner finishes the current checkpoint before exiting.

## SonarQube Cloud Quality Gate

1. Push `main` to [`Mainuddin123/nightguard-ai`](https://github.com/Mainuddin123/nightguard-ai).
2. Install the **SonarQubeCloud** GitHub App and import the repository at [sonarcloud.io](https://sonarcloud.io/login).
3. Copy the project key and generate a token, then set `SONAR_PROJECT_KEY` and `SONAR_TOKEN` in `.env`.
4. Confirm **Quality Gate: Passed** on the SonarQube Cloud dashboard.
5. Start `npm run loop` to begin telemetry capture.

## Shutdown Safety

`SIGINT` and `SIGTERM` handlers let the runner complete the active checkpoint boundary before exiting, so no checkpoint is left half-written. `RunLogger` continues to record heartbeats in `./runs` throughout the session.

## Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| Sonar request fails or returns 401/403 | Invalid or expired `SONAR_TOKEN` | Generate a new token and update `.env` |
| Sonar request fails with a malformed URL | `SONAR_HOST_URL` contains markdown link syntax | Use a plain URL, e.g. `https://sonarcloud.io` |
| Gate returns "project not found" | Wrong `SONAR_PROJECT_KEY` or wrong regional host | Verify the key and match the host to your SonarQube Cloud region |
| Loop interval ignored | Value below the minimum | Set `LOOP_INTERVAL_SEC` to `5` or higher |
| Run does not resume as expected | Stale or missing checkpoint | Inspect `OMEGA_STATE_DIR` for the latest snapshot |

## Security

- Store tokens only in `.env` or your CI secret manager; never commit them.
- Rotate `SONAR_TOKEN` immediately if it is exposed.
- To report a vulnerability, open a private security advisory on the GitHub repository.

## License

Specify your license here (for example, MIT) and add a matching `LICENSE` file to the repository.

