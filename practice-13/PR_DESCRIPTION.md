# Pull Request Template — `fix/duration-feedback` → `main` (Task #05)

**PR Title:** `fix(validation): include requested minutes in >120-minute duration feedback (#1, #2)`  
**Base branch:** `main` ← **Compare branch:** `fix/duration-feedback`  
**Reviewer requested:** `@<PARTNER_GITHUB_USERNAME>` (do not self-approve)

---

## Linked Issues
- Closes **#1** (`Improve validation feedback for invalid duration > 120 minutes`)
- Relates to **#2** (`Add regression test coverage for 121-minute booking request`)

## Problem Description
Previously, when a user requested an interval longer than the 120-minute maximum (e.g., `121` minutes in unit checks or `135` minutes via the 15-minute UI dropdowns), `checkAvailability` returned `"Booking cannot exceed 120 minutes."` without stating the requested duration, and the inline duration hint did not specify the exact excess over the limit.

## Summary of Changed Files
1. `src/lib/booking.ts` — Computed `durationMinutes = end - start` and updated the `> MAX_BOOKING_MINUTES` reason string to:
   `Booking cannot exceed ${MAX_BOOKING_MINUTES} minutes (requested ${durationMinutes} minutes).`
   All booking decisions, constants (`MAX_BOOKING_MINUTES = 120`), and fictional booking fixtures remain untouched.
2. `src/App.tsx` — Enhanced the inline duration warning to display the exact excess (`— exceeds the 120-minute limit by {duration - MAX_BOOKING_MINUTES} min.`).
3. `src/lib/booking.test.ts` — Updated `T07` (`720–841`, 121 min) for the improved message and added `T38–T39` testing `0`, `120`, `121`, and `135` minutes plus overlap, blocked room, touching endpoints, and deep-frozen booking immutability.

## Test Evidence
All repository verification gates executed cleanly on Node `v24.13.1`:
- `npm run typecheck` — **PASS** (`0` TypeScript errors)
- `npm test` — **PASS** (`5` test suites, `86/86` tests passed; `88/88` with partner's `duration121Regression.test.ts`)
- `npm run lint` — **PASS** (`0` ESLint warnings/errors)
- `node --test practice-11/evidence/edge.test.mjs` — **PASS** (`15/15` Edge Function contract & security tests passed)
- `npm run build` — **PASS** (production Vite bundle built cleanly)

## Compatibility & Risk Analysis
- **Mock AI & Edge Function compatibility:** `deriveReasonCode` checks `reason.includes("cannot exceed")` and `explainMock` checks `reason.startsWith("Booking cannot exceed")`. Both prefixes are preserved verbatim, and the new message length (`57` chars) stays well under `MAX_REASON_MESSAGE_LENGTH` (`300` chars).
- **No data or rule drift:** `DEFAULT_ROOM` (`Library Study Room B-12`, booking `10:00–11:00`, clock `09:00`) and all acceptance criteria (`AC1–AC6`) are unchanged.
- **Secrets & dependencies:** Zero `.env` files, credentials, or `package.json` changes.

## Before / After Screenshots
- **Before:** `practice-13/evidence/before-validation-message.png` (`"Booking cannot exceed 120 minutes."`)
- **After:** `practice-13/evidence/after-validation-message.png` (`"Booking cannot exceed 120 minutes (requested 135 minutes)."` + `"135 min — exceeds the 120-minute limit by 15 min."`)

## Reviewer Checklist
- [ ] Issue #1 and Issue #2 are linked and satisfied.
- [ ] Diff is small, focused, and contains no secrets or unrelated edits.
- [ ] Tests for `0`, `120`, and `121` minutes + overlap/blocked/adjacent cases pass.
- [ ] Human reviewer leaves at least 2 substantive comments/questions and records explicit decision before merge.
