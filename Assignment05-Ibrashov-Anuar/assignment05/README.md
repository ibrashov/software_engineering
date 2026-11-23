# Software Engineering — Assignment #05 Submission

**Student:** Ibrashov Anuar  
**Project:** Smart Campus Room Checker  
**GitHub Repository:** `https://github.com/ibrashov/software_engineering`  
**Bolt Workspace:** `https://bolt.new/~/sb1-mh6keblv`  
**Baseline Commit:** `684af267b570b993544d2d41f1e8ee1dca653c05`

## Contents

- `REPORT.md` / `REPORT.pdf` — Complete Assignment #05 report (Tasks #01–#10, Risk Register, Agent-Readiness Audit, Mitigation & Verification Records, Background-Agent Safeguards, Release Decision, 200–300 word AI Reflection, AI-Use Evidence Appendix, and UI screenshots).
- `baseline/` — Exact unmodified baseline repository snapshot before Assignment #05 edits (30 files, matching commit `684af26`).
- `final/` — Final repository snapshot after `AGENTS.md`/`README.md` upgrades, focused `ExplanationAdapter` refactoring, and Mitigations M1 & M2 with 15 new automated tests (31 files).
- `evidence/` — Raw preserved verification outputs (`baseline-*.txt`, `post-refactor-checks.txt`, `read-only-risk-review.md`, `final-*.txt`, `final-diff.patch`, and live UI screenshots `ui-available.png`, `ui-overlap.png`).
- `SUBMISSION.txt` — Prepared Gmail submission metadata and ready-to-send email body.
- `MANIFEST.json` — SHA-256 integrity manifest verifying `baseline/` files and all submission artifacts.
- `build_report.py` / `package_submission.py` — Reproducible scripts used to render `REPORT.pdf` (via headless Microsoft Edge) and build `Assignment05-Ibrashov-Anuar.zip`.

## How to Reproduce Verification (`final/`)

```sh
cd final
npm ci
npm run typecheck
npm test
npm run lint
node --test practice-11/evidence/edge.test.mjs
npm run build
npm audit --omit=dev
```

Verified on **Node v24.13.1 / npm 11.8.0 (Windows)**:
- `typecheck`: PASS (0 errors)
- `npm test`: **72/72 passed** (4 test files; up from 59/59 baseline)
- `lint`: PASS (0 errors, 0 warnings)
- `edge.test.mjs`: **12/12 passed** (up from 10/10 baseline)
- `build`: PASS (`dist/assets/index-DB0A2Qt0.js` 163.40 kB)
- `npm audit --omit=dev`: 1 high finding (`ws` via unused `@supabase/supabase-js`, documented as R-04 and `CONDITIONAL` release control C1)
