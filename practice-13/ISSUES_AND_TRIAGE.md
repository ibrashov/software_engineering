# Practice #13 — Issue Triage & Tracking Board (Task #02)

## Issue Board Overview

| Issue ID | Title | Owner | Labels | Linked Branch / PR | Status |
|----------|-------|-------|--------|--------------------|--------|
| **Issue #1** | Improve validation feedback for invalid duration `> 120` minutes | **Student 1 (Ibrashov Anuar)** — Author | `enhancement`, `validation`, `ux`, `practice-13` | Branch: `fix/duration-feedback` → PR `#1` | Ready for Review / Done |
| **Issue #2** | Add focused regression tests for the `121`-minute duration boundary | **Student 2 (Teammate / Partner)** — Reviewer & Test Co-Author | `testing`, `regression`, `practice-13` | Branch: `test/duration-121-regression` (or PR `#2` / commit on PR `#1`) | Ready for Review / Done |

> **Linkage:** Issue #1 and Issue #2 are cross-linked (`Related to #2` / `Verifies #1`) and kept intentionally small in scope without altering booking decisions or existing fictional booking data (`10:00–11:00` in **Library Study Room B-12**).

---

## Issue #1 Template (Copy-Paste into GitHub Issues)

**Title:** `Improve validation feedback for invalid duration > 120 minutes`  
**Assignee:** `ibrashov` (Ibrashov Anuar)  
**Labels:** `enhancement`, `validation`, `ux`

### Problem & Current Behavior
When a visitor requests a booking interval longer than `120` minutes (for example `121` minutes via `checkAvailability(room, 540, 660, 781)` or `135` minutes via `11:00–13:15` in the UI), `checkAvailability` returns a generic message:
- Current `reason`: `"Booking cannot exceed 120 minutes."`
- Current UI hint: `"Duration: 135 min — exceeds the 120-minute limit."`

Users cannot immediately see the exact requested duration inside the returned validation reason or how many minutes over the cap their selection is.

### Reproduction Steps
1. Open Smart Campus Room Checker (`Library Study Room B-12`, current time `09:00`).
2. Select `Start time = 11:00` and `End time = 13:15` (`135` minutes), or invoke `checkAvailability(room, 540, 720, 841)` (`121` minutes).
3. Click **Check availability**.
4. Observe that the rejection reason states `"Booking cannot exceed 120 minutes."` without reporting the requested duration.

### Expected Behavior
- `checkAvailability` returns `"Booking cannot exceed 120 minutes (requested <N> minutes)."` (for `121` minutes: `"Booking cannot exceed 120 minutes (requested 121 minutes)."`).
- The UI duration hint displays how many minutes exceed the cap (`"— exceeds the 120-minute limit by <N - 120> min."`).
- Booking decisions (`available: true/false`), `MAX_BOOKING_MINUTES` (`120`), existing bookings (`10:00–11:00`), and Mock AI explanation compatibility (`deriveReasonCode` + `explainMock`) remain completely unchanged.

### Acceptance Criteria
- [x] AC1–AC5: Existing booking rules, future start check, overlap check, blocked room check, and immutability of `room.bookings` remain intact.
- [x] AC6: Invalid duration `> 120` minutes (`121` min in unit tests, `135` min in 15-min UI dropdowns) shows clear feedback including the requested duration.
- [x] Linked to **Issue #2** (regression test for `121` minutes).

---

## Issue #2 Template (Copy-Paste into GitHub Issues)

**Title:** `Add regression test coverage for 121-minute booking request`  
**Assignee:** `<PARTNER_GITHUB_USERNAME>` (Teammate)  
**Labels:** `testing`, `regression`

### Problem & Context
Related to **Issue #1**. After improving the validation message for requests exceeding `MAX_BOOKING_MINUTES` (`120`), we need explicit regression tests verifying the `0`, `120`, and `121`-minute boundaries, adjacent/overlapping intervals, fixture immutability, and downstream Mock AI explanation compatibility (`EXCEEDS_DURATION`).

### Expected Behavior & Acceptance Criteria
- [x] Test `0` minutes (`660–660` rejected), `120` minutes (`660–780` accepted), and `121` minutes (`660–781` rejected with `"Booking cannot exceed 120 minutes (requested 121 minutes)."`).
- [x] Verify overlap (`10:30–11:30`), blocked room, and touching endpoints (`09:30–10:00`, `11:00–12:00`) still pass.
- [x] Confirm `room.bookings` (`[{ start: 600, end: 660 }]`) is never mutated.
- [x] Confirm `buildAuthoritativeFacts` + `getAvailabilityExplanation` classify `121` minutes as `EXCEEDS_DURATION` without regressions.
