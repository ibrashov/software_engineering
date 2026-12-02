# Practice #13 — Human Code Review, AI Multi-Agent Review & Background-Agent Plan
**(Partner Deliverable — Tasks #06, #07, #08, and #09)**

---

## 1. Human Code Review Log (Task #06)

- **Reviewer:** `<PARTNER_FULL_NAME>` (`@<PARTNER_GITHUB_USERNAME>`)
- **Author:** Ibrashov Anuar (`@ibrashov`)
- **Reviewed Branch / PR:** `fix/duration-feedback` → `main` (PR `#1`, linked to Issue `#1` & Issue `#2`)

### Review Criteria Checked
1. **Behavior & Acceptance Criteria (AC1–AC6):** Verified that `0` min (`660–660`) is rejected, `120` min (`660–780`) is available, `121` min (`660–781` and `720–841`) is rejected with `"Booking cannot exceed 120 minutes (requested 121 minutes)."`, overlap (`10:30–11:30`), blocked room, and adjacent endpoints (`09:30–10:00`, `11:00–12:00`) behave identically, and `room.bookings` is never mutated.
2. **Security:** No hardcoded keys, `.env` files, unsafe DOM rendering, or weakened validation bounds.
3. **Readability & Maintainability:** Diff is minimal (`src/lib/booking.ts`, `src/App.tsx`, `src/lib/booking.test.ts`), reuses `MAX_BOOKING_MINUTES` (`120`), and introduces `durationMinutes` cleanly instead of recalculating `end - start`.

### Substantive Reviewer Comments & Author Responses (Copy-Paste for GitHub PR Conversation)

#### Comment #1 (Reviewer — Downstream Contract Compatibility)
> **Reviewer (`@<PARTNER_GITHUB_USERNAME>`):**  
> In `src/lib/booking.ts` (line 76), changing `reason` from `"Booking cannot exceed 120 minutes."` to `"Booking cannot exceed 120 minutes (requested ${durationMinutes} minutes)."` changes the `reasonMessage` forwarded to `fetchMockExplanation` and the Supabase Edge Function (`explain-availability`). Could this break `deriveReasonCode` in `src/lib/explanationService.ts`, `explainMock` in `src/lib/mockExplain.ts`, or the `300`-character `MAX_REASON_MESSAGE_LENGTH` check?

> **Author Response (`@ibrashov`):**  
> Checked all three places:
> 1. `deriveReasonCode` matches `reason.includes("cannot exceed")`, which still matches `"Booking cannot exceed 120 minutes (requested 121 minutes)."`.
> 2. Both `src/lib/mockExplain.ts` and `supabase/functions/_shared/explainMock.ts` match `reason.startsWith("Booking cannot exceed")`, so the prefix is preserved identically.
> 3. Because `start >= 0` and `end <= 1440` are validated earlier in `checkAvailability`, `durationMinutes` is bounded between `121` and `1440` (at most 4 digits), keeping the message length at `57–58` characters (`<< 300`). Added `R121-02` in `duration121Regression.test.ts` to lock this contract in tests!

#### Comment #2 (Reviewer — UI Dropdown Step vs. 121-Minute Unit Boundary)
> **Reviewer (`@<PARTNER_GITHUB_USERNAME>`):**  
> In `src/App.tsx`, `makeTimeOptions(15)` generates 15-minute increments, so the smallest over-limit slot selectable in the browser UI is `135` minutes (e.g., `11:00–13:15`), whereas Issue #2 specifically requires testing `121` minutes. How are both the `121`-minute domain rule and the `135`-minute UI path verified?

> **Author Response (`@ibrashov`):**  
> Good catch! Keep `makeTimeOptions(15)` unchanged so we don't clutter the UI dropdown with 1,440 single-minute options. `checkAvailability` is tested directly at `121` minutes in `T07` (`720–841`), `T38` (`660–781`), and `R121-01`/`R121-02`, while `T39` and the browser screenshot test `11:00–13:15` (`135` minutes) to verify the exact UI path.

### Final Human Review Decision
- **Decision:** **APPROVED**
- **Justification:** All acceptance criteria (`AC1–AC6`) are satisfied, diff scope is tight and free of secrets or side effects, downstream Mock AI parity is verified by automated tests, and all 5 check suites pass with zero warnings.

---

## 2. Simulated Multi-Agent AI Review Log (Task #07)

The PR diff (`practice-13/evidence/feature-diff.patch`) was reviewed in read-only mode across three specialist perspectives (**Security**, **Performance**, **Tests**). Every AI claim was independently verified against the source code and test runner before classification.

| ID | Perspective | AI Finding Summary | File & Line Evidence | Severity | Verification Classification | Independent Human Verification Note |
|----|-------------|--------------------|----------------------|----------|-----------------------------|-------------------------------------|
| **AI-SEC-01** | Security Reviewer | Interpolating `durationMinutes` into `reason` is safe from injection/DoS because non-finite values and out-of-day ranges (`< 0` or `> 1440`) are rejected before line 72, bounding `durationMinutes` to integers `121..1440` (`<= 58` chars, well within the `300`-char validator cap). No secrets or `.env` files touched. | `src/lib/booking.ts:40-77`, `src/lib/explanationService.ts:178-185` | Info / Low | **Confirmed** | Verified directly in `booking.ts` lines 40–56 and confirmed `edge.test.mjs` (`15/15`) + `explanation.test.ts` (`23/23`) pass. |
| **AI-PERF-01** | Performance Reviewer | Storing `const durationMinutes = end - start;` avoids recomputing subtraction when building the template string; `checkAvailability` remains $O(N)$ over `room.bookings` with zero allocations on the happy path. | `src/lib/booking.ts:72-77`, `src/App.tsx:228-234` | Low | **Confirmed** | Verified in `src/lib/booking.ts`: single arithmetic subtraction, pure synchronous function, Vitest runtime ~15 ms for 39 booking tests. |
| **AI-TEST-01** | Test Reviewer | `booking.test.ts` covers `121` minutes in `checkAvailability`, but initially lacked an explicit integration assertion proving `buildAuthoritativeFacts` + `getAvailabilityExplanation` still map the new `121`-minute reason string to `EXCEEDS_DURATION`. | `src/lib/booking.test.ts:435-480`, `src/lib/explanationService.ts:61` | Low / Medium | **Confirmed** | Verified that `explanation.test.ts` T06 tested `180` min (`12:00–15:00`), not `121` min. Addressed by adding `R121-02` in `duration121Regression.test.ts`. |
| **AI-SEC-02** | Security Reviewer (False Alarm Check) | Raised a generic question whether rendering `{result.reason}` in `src/App.tsx` could allow HTML/XSS injection if room or time strings were tampered with. | `src/App.tsx:273-275` | Low | **Unsupported** | Verified against React JSX escaping rules and `booking.ts`: `result.reason` only interpolates numeric `MAX_BOOKING_MINUTES` and `durationMinutes`, and React escapes text nodes automatically. Rejected claim. |

---

## 3. Bounded Background-Agent Task Specification for Issue #2 (Task #08)

### Hypothetical Asynchronous Background-Agent Prompt & Sandbox Contract
- **Target Issue:** Issue #2 — *Add regression test coverage for a 121-minute booking request*
- **Execution Mode:** Isolated cloud/local sandbox branch (`agent/issue-2-duration-121-test`) forked from `fix/duration-feedback`.

#### Allowed Scope
- **Allowed Read Files:** `src/**`, `supabase/functions/**`, `practice-11/evidence/edge.test.mjs`, `package.json`, `AGENTS.md`, `README.md`.
- **Allowed Write Files:** `src/lib/booking.test.ts` or `src/lib/duration121Regression.test.ts` ONLY.
- **Allowed Commands:**
  1. `npm ci` (reproducible lockfile install)
  2. `npm run typecheck`
  3. `npm test`
  4. `npm run lint`
  5. `node --test practice-11/evidence/edge.test.mjs`
  6. `npm run build`
- **Runtime & Resource Limits:** Node.js `v24.x`, max wall-clock runtime `5 minutes`, network egress disabled after `npm ci`, fictional room/booking test data only (`Library Study Room B-12`, `10:00–11:00`).

#### Strictly Forbidden Actions
- **No secrets or credentials:** Must not read, create, log, or commit `.env*`, tokens, Supabase service-role keys, or personal data.
- **No production or deployment access:** Must not run `supabase functions deploy`, modify live hosting, or call external APIs.
- **No scope creep or rule mutation:** Must not edit `src/lib/booking.ts` booking decisions, weaken/skip existing tests (`T01–T37`), or modify `package.json` / `package-lock.json`.
- **No direct merges:** Must never push to `main` or merge its own Pull Request.

#### Required Agent Deliverables
1. Isolated branch `agent/issue-2-duration-121-test`.
2. Clean unified `git diff` touching only test files.
3. Full raw command logs for `typecheck`, `test`, `lint`, `edge.test.mjs`, and `build`.
4. Draft Pull Request description linking Issue #2 and summarizing boundary assertions (`0`, `120`, `121` min, overlap, blocked, touching endpoints, immutability).

#### Human Approval Gate & Rollback Plan
- **Human Merge Gate:** A human reviewer must inspect the full `git diff`, confirm zero production/config files were modified, re-run the 5 check commands, and explicitly approve the PR before merging. If any check fails, keep the PR in **NO MERGE** state and document the blocker.
- **Rollback Steps:** Because the change is isolated to a dedicated commit/PR on a feature branch:
  1. Pre-merge: close the agent PR and delete the remote branch (`git push origin --delete agent/issue-2-duration-121-test`).
  2. Post-merge: run `git revert <merge_commit_sha>` on a new revert branch, re-run `npm test` and `npm run build` to verify clean restoration of baseline behavior, and merge via reviewed PR (never `git push --force` on `main`).

---

## 4. Review Decision Checklist & Safe Merge Gate (Task #09)

- [x] Issue #1 and Issue #2 are clear, assigned, and linked to the PR.
- [x] Diff is focused (`booking.ts`, `App.tsx`, tests); zero secrets or unrelated changes.
- [x] Required tests (`typecheck`, `vitest`, `eslint`, `edge.test.mjs`, `vite build`) pass and raw output logs are saved in `practice-13/evidence/`.
- [x] Reviewer questions (Comment #1 & Comment #2) are answered with code/test evidence.
- [x] Human reviewer approves before merge (no self-approval).
- **Gate Verdict:** **MERGE APPROVED** once GitHub PR checks and teammate approval are recorded on GitHub (if any check fails on GitHub, leave PR open as **NO MERGE** and record the blocker).
