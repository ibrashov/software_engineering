# Smart Campus Room Checker - Agent Instructions

## Purpose and Scope

A single-page React + TypeScript prototype for one fictional room: **"Library Study Room B-12"** (fixed demo clock `09:00`, existing booking `10:00–11:00`).
Visitors pick a start and end time and check whether the room is free.
An optional Supabase Edge Function (`explain-availability`) returns display-only mock explanations derived strictly from confirmed booking facts. Login, databases, persistent bookings, live clocks, and real personal data are strictly out of scope.

## Architecture and Repository Map

- `src/main.tsx` — React entry point mounting `<App />`.
- `src/App.tsx` — Presentation page. Calls `checkAvailability` and `fetchMockExplanation`, manages UI state, and invalidates stale async requests via `activeRequestIdRef`. Holds no authoritative booking rules.
- `src/lib/booking.ts` — Pure authoritative booking rule (`checkAvailability`) and time helpers (`minutesToLabel`, `labelToMinutes`). Owns `MAX_BOOKING_MINUTES` (120).
- `src/lib/explanationService.ts` — Structured input/output contracts, input validation and sanitization, output contradiction checks, deterministic fallback builder, and simulated adapter test harness.
- `src/lib/explanationAdapter.ts` — Focused Adapter boundary (`ExplanationAdapter`, `resolveEdgeEndpoint`, `createSupabaseEdgeAdapter`) isolating HTTP/env transport and timeout handling from orchestration logic.
- `src/lib/mockExplanation.ts` — Browser client orchestrating input validation, adapter invocation, output verification, and deterministic fallback.
- `src/lib/mockExplain.ts` — Pure deterministic mock explanation template generator.
- `supabase/functions/explain-availability/index.ts` — Deno Edge Function adapter validating request size, shape, and semantic consistency, returning `{ explanation, source: "mock-ai" }`. Calls no external LLM API and uses no secrets.
- `supabase/functions/_shared/explainMock.ts` — Deno mirror of `src/lib/mockExplain.ts` (kept in sync manually because Deno edge functions cannot import from `src/`).
- Tests:
  - `src/lib/booking.test.ts` — Booking rule unit tests (T01–T30; keep intact).
  - `src/lib/mockExplain.test.ts` — Mock explanation template tests (E01–E09).
  - `src/lib/explanation.test.ts` — Explanation contract, validation, fallback, and security tests (T01–T23).
  - `src/lib/mockExplanationClient.test.ts` — Browser explanation client and adapter tests.
  - `practice-11/evidence/edge.test.mjs` — Edge Function handler tests via local `Deno.serve` shim on Node 24.

## Setup and Reproducibility

- Install pinned dependencies with `npm ci` (uses `package-lock.json`).
- Verified environment: Node.js `v24.13.1`, npm `11.8.0` on Windows (previously verified on Node `v22.23.1` Linux).
- Optional browser environment variables (never required for local demo or tests):
  - `VITE_SUPABASE_URL` — valid `http://` or `https://` Supabase project URL.
  - `VITE_SUPABASE_ANON_KEY` — public Supabase anon key only (never a service-role or LLM provider key).
- When either variable is unset, blank, or invalid, the client fails closed to deterministic fallback without sending network requests.

## Safe Commands

Run checks in this order before accepting any change:

1. `npm run typecheck` — TypeScript check (`tsc --noEmit -p tsconfig.app.json`).
2. `npm test` — Vitest unit and client tests (`vitest run`).
3. `npm run lint` — ESLint across `**/*.{ts,tsx}`.
4. `node --test practice-11/evidence/edge.test.mjs` — Edge Function contract and security tests on Node 24.
5. `npm run build` — Production Vite bundle check.
6. `npm audit --omit=dev` — Read-only production dependency vulnerability check (do not auto-fix without human review).

## Acceptance Criteria

### Core Booking Rules (AC1–AC6)
- AC1: Start must be strictly later than current time (`09:00`) and strictly before end on the same day (`0–1440` minutes). Non-finite inputs are rejected.
- AC2: Duration cap is `120` minutes inclusive (`120` allowed, `121` rejected).
- AC3: A blocked room is never available.
- AC4: Overlapping an existing booking is rejected; touching endpoints are allowed.
- AC5: Fixtures and input objects are never mutated by `checkAvailability`.
- AC6: The page gives clear, responsive feedback for available, unavailable, and invalid input states.

### Explanation Contract (Practice 11 AC1–AC5)
- AC1: Keep existing booking rules and fixtures authoritative.
- AC2: Display only explanations consistent with the checked facts; accept only approved wording matching the submitted facts.
- AC3: Validate request shape, required fields, time labels (`HH:MM` / `24:00`), length bounds, semantic consistency (`isAvailable` vs reason/duration), and control-character sanitization. Validate response shape, source, and text.
- AC4: Use deterministic fallback for unconfigured/blank env vars, invalid URLs, timeouts, network/HTTP errors, or invalid output.
- AC5: Render the confirmed verdict separately, keep the "Mock AI" label visible, and invalidate pending explanation results when inputs change.

## Coding Conventions and Test Expectations

- Keep `checkAvailability` as a pure function. Do not introduce design patterns unless a concrete maintainability problem justifies them (at most two patterns total, each justified in writing).
- Share limits through exported constants (`MAX_BOOKING_MINUTES`) rather than duplicating magic numbers.
- Preserve existing UI text and behavior unless a change is explicitly requested.
- Never weaken, skip, or delete existing tests (`booking.test.ts` T01–T30, `mockExplain.test.ts` E01–E09, `explanation.test.ts`, `mockExplanationClient.test.ts`, `edge.test.mjs`) to make checks pass.
- Any change to `src/lib/mockExplain.ts` must be mirrored identically to `supabase/functions/_shared/explainMock.ts`.
- Keep provider secrets server-side; never call a real LLM API directly from browser code.

## Forbidden Actions (Operating Boundaries)

Agents operating in this repository MUST NOT:

- **Secrets and sensitive data:** Read, log, hardcode, or commit API keys, service-role keys, tokens, `.env` files, credentials, or real personal data.
- **Production deployments:** Run `supabase functions deploy`, push directly to production hosting, or modify live cloud resources without explicit human approval.
- **Destructive commands:** Execute `git reset --hard`, `git push --force`, `git clean -fdx`, `rm -rf` outside temporary scratch outputs, or delete existing tests/baseline evidence.
- **Unreviewed dependency changes:** Run `npm install`, `npm update`, `npm audit fix --force`, or edit `package.json` / `package-lock.json` without explicit human review and regression verification.
- **Fabricated verification:** Claim a test, lint, build, or security check passed without running the command and preserving actual output.

## Human Review Gates

Before merging or releasing any agent-proposed change, a human reviewer must:

1. Inspect the full `git diff` to verify scope boundaries, no leaked secrets, and no unintended UI or booking-rule changes.
2. Confirm all five automated checks (`typecheck`, `test`, `lint`, `edge.test.mjs`, `build`) ran after the final edit with zero failures.
3. Verify any new or changed risk mitigations have targeted automated tests and updated residual risk notes.
4. Approve any dependency modification or live deployment separately before execution.

## Agent Tool Loading Note

- Antigravity automatically loads root `AGENTS.md` into workspace instructions.
- If using an AI assistant that does **not** automatically load `AGENTS.md`, paste the **Purpose and Scope**, **Safe Commands**, **Forbidden Actions**, and **Human Review Gates** sections directly into the prompt and record that disclosure in the AI-use log.
