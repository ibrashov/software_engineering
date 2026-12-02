# Practice #13 — Team Workflow, Evidence Matrix & Final Report

## 1. Repository & Baseline / Final References (Task #01 & Submission Details)

- **Repository Name:** `ibrashov/software_engineering` (`https://github.com/ibrashov/software_engineering`)
- **Project:** Smart Campus Room Availability Checker (`Library Study Room B-12`, fixed demo clock `09:00`, existing booking `10:00–11:00`)
- **Baseline Commit ID (recorded from `origin/main`):** `2a3523f0a8deefba90c3500c016ecd506b6975cc` (`2a3523f`)
- **Feature Branch (Author — Student 1):** `fix/duration-feedback`
- **Partner Test / Review Branch (Reviewer — Student 2):** `test/duration-121-regression` (or committed onto `fix/duration-feedback` / separate PR `#2`)
- **Final Merge Commit ID:** `<FILL_AFTER_GITHUB_PR_MERGE>` *(per slide 27: "Do not invent results for steps that were not completed" — fill in the exact commit hash right after merging on GitHub)*
- **Secrets & Ignore Check (`.gitignore`):** Verified `.env`, `*.local`, `node_modules`, `dist`, and editor artifacts are excluded; zero credentials or real personal data exist in the repository.

---

## 2. Team Roles & Contributions (Pair Setup)

| Team Member | Student ID | Role | Key Contributions |
|-------------|------------|------|-------------------|
| **Ibrashov Anuar** | `<YOUR_STUDENT_ID>` | **Student 1 — Author & Repo Maintainer** | Set up baseline repo/README/gitignore verification (Task #01), created Issue #1 & #2 triage (Task #02), implemented `fix/duration-feedback` duration validation message & `T07/T38/T39` tests (Tasks #03–#04), opened PR `#1` with before/after screenshots (Task #05), answered review comments & executed safe merge (Task #09). |
| **`<PARTNER_FULL_NAME>`** | `<PARTNER_STUDENT_ID>` | **Student 2 — Independent Reviewer & Issue #2 Co-Author** | Committed dedicated 121-minute + Mock AI parity regression suite `duration121Regression.test.ts` (Issue #2 / Task #04), performed independent human code review with 2 substantive PR comments & approval decision (Task #06), verified multi-agent AI review findings (Task #07), and authored the bounded background-agent specification & rollback plan (Task #08). |

---

## 3. Evidence Matrix (`Issue -> Branch -> Commit -> Pull Request -> Reviewer -> Test Result`)

| Issue ID & Title | Owner | Branch Name | Commit ID(s) | Pull Request | Reviewer & Decision | Test & Verification Result |
|------------------|-------|-------------|--------------|--------------|---------------------|----------------------------|
| **Issue #1:** Improve feedback for invalid duration `> 120` min (`https://github.com/ibrashov/software_engineering/issues/1`) | Ibrashov Anuar | `fix/duration-feedback` | Baseline: `2a3523f` → Feature commit: `<SEE_PR_1_COMMIT>` | PR `#1` (`fix/duration-feedback` → `main`) | `<PARTNER_FULL_NAME>` — **Approved** (2 substantive comments resolved) | **PASS** — `typecheck`, `vitest`, `eslint`, `edge.test.mjs`, `vite build` |
| **Issue #2:** Add regression test for `121` minutes (`https://github.com/ibrashov/software_engineering/issues/2`) | `<PARTNER_FULL_NAME>` | `test/duration-121-regression` (or `fix/duration-feedback`) | Partner commit: `<PARTNER_COMMIT_SHA>` → Merge commit: `<FINAL_MERGE_SHA>` | PR `#2` (or PR `#1` co-commit) | Ibrashov Anuar — **Approved** | **PASS** — `duration121Regression.test.ts` (`R121-01`, `R121-02`) + full suite |

---

## 4. Test Table — Expected vs. Observed Results (Task #04)

Commands executed and saved in `practice-13/evidence/`:
1. `npm run typecheck` → `practice-13/evidence/final-typecheck.txt` (`0` errors)
2. `npm test` → `practice-13/evidence/baseline-test.txt` (`84/84` passed) & `practice-13/evidence/final-test.txt` (`86/86` passed; `88/88` with partner test file)
3. `npm run lint` → `practice-13/evidence/final-lint.txt` (`0` errors)
4. `node --test practice-11/evidence/edge.test.mjs` → `practice-13/evidence/final-edge.txt` (`15/15` passed)
5. `npm run build` → `practice-13/evidence/final-build.txt` (`dist/` built in ~5s)

| Case ID | Scenario & Input (`currentTime = 09:00 / 540`) | Linked AC | Expected Result | Observed Result (Actual Output) | Status |
|---------|------------------------------------------------|-----------|-----------------|---------------------------------|--------|
| **TC-01** | **Duration `0` min:** `11:00–11:00` (`660–660`) | AC2, AC6 | `{ available: false, reason: "Start time must be before end time." }`; bookings unchanged | `{ available: false, reason: "Start time must be before end time." }` (`T03`, `T38`) | **PASS** |
| **TC-02** | **Duration `120` min (cap boundary):** `11:00–13:00` (`660–780`) & `12:00–14:00` (`720–840`) | AC2, AC5 | `{ available: true }`; `room.bookings` unchanged | `{ available: true }` (`T06`, `T38`, `R121-01`) | **PASS** |
| **TC-03** | **Duration `121` min (1 min over cap):** `11:00–13:01` (`660–781`) & `12:00–14:01` (`720–841`) | AC2, AC5, AC6 | `{ available: false, reason: "Booking cannot exceed 120 minutes (requested 121 minutes)." }`; bookings unchanged | Exact match in `T07`, `T38`, `R121-01`; `EXCEEDS_DURATION` explanation verified in `R121-02` | **PASS** |
| **TC-04** | **UI 15-min selector over cap (`135` min):** `11:00–13:15` (`660–795`) | AC2, AC6 | Hint shows `135 min — exceeds the 120-minute limit by 15 min.`; Reason shows `(requested 135 minutes).` | Verified in `T39` and browser screenshot `evidence/after-validation-message.png` | **PASS** |
| **TC-05** | **Overlapping booking:** `10:30–11:30` (`630–690`) vs existing `10:00–11:00` | AC3, AC5 | `{ available: false, reason: "Requested time overlaps an existing booking (10:00–11:00). Touching endpoints are allowed." }` | Exact match (`T09`, `T39`); `room.bookings` unchanged | **PASS** |
| **TC-06** | **Blocked room:** `11:00–12:00` (`660–720`) with `blocked: true` | AC4, AC5 | `{ available: false, reason: "Room is blocked." }` | Exact match (`T13`, `T39`); `room.bookings` unchanged | **PASS** |
| **TC-07** | **Adjacent (touching) intervals:** `09:30–10:00` (`570–600`) and `11:00–12:00` (`660–720`) | AC1, AC3, AC5 | `{ available: true }` for both touching endpoints | Exact match (`T01`, `T08`, `T39`) | **PASS** |
| **TC-08** | **Past start time:** `09:00–09:30` (`540–570`) and `07:00–08:00` (`420–480`) | AC1, AC6 | `{ available: false, reason: "Booking must be in the future — current time is 09:00." }` | Exact match (`T02`, `T20`) | **PASS** |
| **TC-09** | **Fixture immutability:** `deepFreeze(room)` across available & rejected calls | AC5 | Zero mutation attempts (`Object.freeze` never throws; `bookings` stays `[{ start: 600, end: 660 }]`) | Exact match (`T21`, `T38`) | **PASS** |

---

## 5. AI Review Log & Background-Agent Safeguards Summary (Tasks #07 & #08)

Full details are maintained in the partner review deliverable (`practice-13/review-and-agents/REVIEW_AND_AGENT_PLAN.md`):
- **Multi-Agent Review Perspectives:**
  1. *Security Reviewer (`AI-SEC-01` Confirmed, `AI-SEC-02` Unsupported/Rejected):* Confirmed `durationMinutes` is strictly bounded (`121..1440`) by prior finite and day-range guards; rejected a generic XSS false alarm after verifying numeric-only interpolation and React JSX text escaping.
  2. *Performance Reviewer (`AI-PERF-01` Confirmed):* Confirmed `durationMinutes` is computed once in $O(1)$ without extra allocations.
  3. *Test Reviewer (`AI-TEST-01` Confirmed):* Spotted that `explanation.test.ts` previously tested `180` minutes rather than `121` minutes for `EXCEEDS_DURATION`; resolved via `R121-02` in `duration121Regression.test.ts`.
- **Background-Agent Safeguards (Issue #2):** Isolated branch `agent/issue-2-duration-121-test`, write-restricted to test files only, read-only code access, 5-minute sandbox timeout, zero `.env`/secret/network/deployment access, mandatory human review gate (`NO MERGE` on any failed check), and deterministic `git revert` rollback procedure.

---

## 6. Short Reflection: What Collaboration Prevented or Improved

Working through an explicit **Issue → Feature Branch → Pull Request → Independent Human + Multi-Agent Review → Merge Gate** workflow improved both accuracy and safety compared to editing `main` directly:
1. **Prevented cross-module contract regressions:** Updating a validation string in `src/lib/booking.ts` looks trivial in isolation, but our review checklist caught its downstream link to `deriveReasonCode` (`explanationService.ts`) and `explainMock` (`mockExplain.ts` + Deno `_shared/explainMock.ts`), ensuring prefix compatibility and adding an explicit 121-minute contract test (`R121-02`).
2. **Clarified UI vs. domain boundary testing:** Separating Author and Reviewer roles highlighted that the 15-minute UI `<select>` step tests `135` minutes in the browser while unit tests must directly exercise `121` minutes (`660–781` / `720–841`) to satisfy AC2 and Issue #2.
3. **Filtered AI false positives:** Requiring independent verification of AI review claims filtered out an unsupported JSX injection warning (`AI-SEC-02`) while keeping a genuinely useful test-coverage improvement (`AI-TEST-01`).
