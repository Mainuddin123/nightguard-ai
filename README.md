# Omega NightShift Agent Team

Two-agent Node.js workflow (ScannerAgent + VerifierAgent) with disk checkpointing and timestamped runs/ logs.

## Setup
1. npm install
2. Copy .env.example to .env
3. npm run typecheck

## Crash-and-Resume Test
1. SIMULATE_CRASH_AT_STEP=1 npm start
2. npm start