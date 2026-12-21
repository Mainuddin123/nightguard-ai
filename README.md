# NightGuard AI (`omega-nightshift`)

[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=Mainuddin123_nightguard-ai&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=Mainuddin123_nightguard-ai)

**NightGuard AI** is an autonomous, crash-resilient overnight verification runner that continuously monitors dependencies, runs test checks, enforces SonarQube Cloud quality gates, and delivers a concise morning digest—with idempotent checkpoint recovery so interrupted runs resume safely without repeating completed work.

---

## Key Features

- **Crash-Resilient Checkpoint Recovery:** Persists agent state locally across cycles. On restart or interruption, completed steps automatically log `SKIP - resumed from saved checkpoint` instead of re-running.
- **Multi-Agent Verification Pipeline:**
  - `ScannerAgent` — runs dependency and test scans (`scan_deps_and_tests`).
  - `VerifierAgent` — verifies safe updates, flags flaky tests, and compiles the `morning_digest`.
  - `QualityGuard` — enforces SonarQube Cloud quality gate checks (`sonar_quality_gate`).
- **Autonomous Heartbeat Loop:** Executes scheduled verification ticks (900s interval) with structured UTC/IST logging to `../runs/nightshift-<timestamp>.log`.
- **Frontend Prototype (Demo vs. Live Mode):** Decoupled UI built with Vite/TypeScript supporting both offline Demo previews and Live backend integration.

---

## Verified 6-Hour Soak Test Audit

To validate long-running stability and idempotent recovery on Windows 11, the runner was executed continuously under `omega-nightshift`:

| Metric | Verified Result |
| :--- | :--- |
| **Log File** | `nightshift-20261221-070452.log` |
| **Runtime Window** | `07:04:52 IST` → `13:19:34 IST` (~6h 15m) |
| **Completed Cycles** | `19 / 24` ticks (clean manual stop) |
| **Errors / Failures / Exceptions** | `0` |
| **Checkpoint Recovery** | Verified on every cycle (`SKIP - resumed from saved checkpoint`) |
| **Morning Digest Output** | `DONE - Verified 1 safe updates; 1 flagged for flaky-test review.` |

*Note: During the isolated soak test run, `SONAR_PROJECT_KEY` was intentionally unset in the shell session to verify graceful handling (`SONAR_PROJECT_KEY not set`) without crashing the heartbeat loop.*

---

## Code Quality (SonarQube Cloud)

- **Organization:** `mainuddin123`
- **Project Key:** `Mainuddin123_nightguard-ai`
- **Quality Gate Status:** `OK` (0 bugs, 0 vulnerabilities, 0 code smells)

---

## Quick Start

### 1. Clone the Repository
```powershell
git clone [https://github.com/Mainuddin123/nightguard-ai.git](https://github.com/Mainuddin123/nightguard-ai.git)
cd nightguard-ai
```

### 2. Environment Configuration
Copy `.env.example` to `.env` and configure your credentials (never commit `.env`):
```env
SONAR_ORG=mainuddin123
SONAR_PROJECT_KEY=Mainuddin123_nightguard-ai
SONAR_TOKEN=<your_sonarqube_token>
```

### 3. Run the Verification Loop
```powershell
$log = "..\runs\nightshift-$(Get-Date -Format 'yyyyMMdd-HHmmss').log"
# Run your omega-nightshift runner script and tee output to $log
```

### 4. Audit a Completed Log
```powershell
$latest = Get-ChildItem ..\runs\nightshift-*.log | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$latest.Name
Select-String -Path $latest.FullName -Pattern "tick |DONE - cycle" | Measure-Object
Select-String -Path $latest.FullName -Pattern "ERROR|FAIL|Exception"
```

---

## Demo Walkthrough (≤ 3 Minutes)

1. **Repo & Quality Gate (`0:00–0:45`):** GitHub repository overview and live green SonarQube Cloud **`OK`** badge.
2. **Soak Audit & Recovery (`0:45–2:00`):** `nightshift-20261221-070452.log` showing 19/24 cycles, 0 errors, and `SKIP - resumed from saved checkpoint` recovery lines.
3. **Morning Digest & UI (`2:00–3:00`):** Summary output (`morning_digest`) and Demo vs. Live mode overview.

*Demo Link:* Add your recorded video link here before submission.

---

## License

This project is licensed under the terms included in the [`LICENSE`](./LICENSE) file.
````[cite: 6, 7, 10, 11]