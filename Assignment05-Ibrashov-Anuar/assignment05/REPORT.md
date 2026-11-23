# Software Engineering — Assignment #05

## AI-Assisted Repository Customization, Agent Readiness & Software Risk Governance

**Student:** Ibrashov Anuar  
**Date:** 23 November 2026  
**Project:** Smart Campus Room Checker  
**Repository:** `https://github.com/ibrashov/software_engineering` (Bolt workspace: `https://bolt.new/~/sb1-mh6keblv`)  
**Baseline Commit:** `684af267b570b993544d2d41f1e8ee1dca653c05` (`baseline/` snapshot, 30 files)  
**Final Version:** `final/` snapshot (31 files; workspace verified after all edits)

---

## 1. Scenario, Acceptance Criteria, and Baseline Context (Task #01)

The reviewed repository is **Smart Campus Room Checker**, a small, non-sensitive React 18 + TypeScript + Vite prototype for checking time-slot availability of one fictional room (**"Library Study Room B-12"**, fixed demo clock `09:00`, existing fictional booking `10:00–11:00`), paired with an optional display-only Mock AI explanation pipeline (browser client + Deno Supabase Edge Function adapter) and deterministic local fallback. No secrets, database, authentication, or real personal data exist in the repository.

### Preserved Acceptance Criteria (AC1–AC5)

- **AC1 (Authoritative Booking Rule):** `checkAvailability` (`src/lib/booking.ts`) remains a pure, non-mutating function enforcing finite numeric inputs, same-day bounds (`0–1440`), `start < end`, future start (`> 09:00`), `MAX_BOOKING_MINUTES` (`120` inclusive, `121` rejected), blocked-room rejection, and overlap rejection with touching endpoints allowed (`booking.test.ts` T01–T30 intact).
- **AC2 (Fact-Consistent, Display-Only Explanations):** Explanations never alter the confirmed verdict, keep the `"Mock AI"` label visible, and reject contradictory or unsupported adapter wording.
- **AC3 (Strict Input/Output Validation & Sanitization):** Client and Edge Function validation enforce required fields, `HH:MM`/`24:00` time labels, length bounds, semantic consistency (`isAvailable` vs reason/duration), request payload size bounds, and control-character sanitization.
- **AC4 (Fail-Closed Deterministic Fallback):** Missing, blank, or malformed environment configuration, HTTP errors, network failures, timeouts, or invalid responses fail closed to deterministic fallback without crashing the UI.
- **AC5 (Agent Readiness & Verification Integrity):** `AGENTS.md` and `README.md` accurately document setup, safe commands, forbidden actions, and human review gates; all five automated checks (`typecheck`, `test`, `lint`, `edge`, `build`) pass with zero regressions.

### Repository Map

| Area | Path | Role |
| --- | --- | --- |
| Entry & UI | `index.html`, `src/main.tsx`, `src/App.tsx` | Mounts React app; renders room summary, time selectors, verdict, and Mock AI explanation panel with `activeRequestIdRef` race guard |
| Domain Rules | `src/lib/booking.ts` | Pure `checkAvailability`, `MAX_BOOKING_MINUTES` (120), `minutesToLabel`, `labelToMinutes` |
| Explanation Logic | `src/lib/explanationService.ts`, `src/lib/mockExplain.ts`, `src/lib/mockExplanation.ts` | Input/output contracts, validation, contradiction checks, deterministic templates, and browser client (refactored to delegate transport to `src/lib/explanationAdapter.ts`) |
| Edge Function | `supabase/functions/explain-availability/index.ts`, `supabase/functions/_shared/explainMock.ts`, `supabase/config.toml` | Deno HTTP handler (`verify_jwt = false`, no external LLM API or secrets) and manual mirror of `mockExplain.ts` |
| Automated Tests | `src/lib/booking.test.ts`, `src/lib/mockExplain.test.ts`, `src/lib/explanation.test.ts`, `src/lib/mockExplanationClient.test.ts`, `practice-11/evidence/edge.test.mjs` | Vitest unit/client suites and Node 24 `Deno.serve` shim tests for the Edge Function |
| Dependencies & Scripts | `package.json`, `package-lock.json`, `vite.config.ts`, `eslint.config.js`, `tsconfig.app.json` | React 18.3.1, Lucide, Tailwind, Vite 5.4.8, Vitest 2.1.9, ESLint 9, TypeScript 5.5.3; unused `@supabase/supabase-js` in `dependencies` |

### Baseline Execution Results (Before Any Edits)

Executed on **23 November 2026** (Windows, **Node v24.13.1**, **npm 11.8.0**; raw logs in `evidence/baseline-*.txt`):

| Command | Baseline Result | Observed Output Summary |
| --- | --- | --- |
| `npm run typecheck` | **PASS** (exit 0) | `tsc --noEmit -p tsconfig.app.json` — 0 errors (covers `src/` only) |
| `npm test` | **PASS** (exit 0) | 4 files, **59/59 passed** (`booking` 30, `mockExplain` 9, `explanation` 19, `mockExplanationClient` 1) |
| `npm run lint` | **PASS** (exit 0) | `eslint .` — 0 errors, 0 warnings |
| `node --test practice-11/evidence/edge.test.mjs` | **PASS** (exit 0) | **10/10 passed** (243.5 ms) |
| `npm run build` | **PASS** (exit 0) | `vite build` — 1572 modules, `index-opZnOA9H.js` 160.37 kB (5.60 s); Browserslist `caniuse-lite` outdated warning |
| `npm audit` | **25 findings** | 2 low, 7 moderate, 14 high, 2 critical across full tree |
| `npm audit --omit=dev` | **1 high finding** | `ws` 8.0.0–8.20.1 (`GHSA-58qx-3vcg-4xpx`, `GHSA-96hv-2xvq-fx4p`) pulled transitively by unused `@supabase/supabase-js` |

### Concrete Baseline Weaknesses (Evidenced)

1. **W1 — Fail-open env check & thin browser client coverage (`src/lib/mockExplanation.ts:56–67`, `src/lib/mockExplanationClient.test.ts`):** `fetchMockExplanation` checked only `typeof supabaseUrl !== "string"`. Blank/whitespace env vars (`""`, `"   "`), relative paths, or trailing-slash URLs bypassed fallback and triggered unintended `fetch()` calls. Only **1 test** existed in `mockExplanationClient.test.ts`.
2. **W2 — Missing client semantic consistency, incomplete sanitization, and unbounded Edge body parsing (`src/lib/explanationService.ts:112–168`, `supabase/functions/explain-availability/index.ts:39–48, 68`):** `validateExplanationInput` accepted contradictory `isAvailable: true` with `reasonCode: "ROOM_BLOCKED"` or durations `> 120` min, neither client nor Edge sanitized control characters in `reasonMessage`/`reason`, and the unauthenticated Edge handler called `req.json()` with no payload byte limit.
3. **W3 — Duplicated fallback code & unchecked mirror drift (`src/lib/mockExplanation.ts:60–155`, `src/lib/mockExplain.ts:17`, `supabase/functions/_shared/explainMock.ts:17`):** `fetchMockExplanation` repeated identical deterministic-fallback return blocks 5 times and coupled HTTP transport directly to validation. `MAX_BOOKING_MINUTES` (`120`) was duplicated as a hardcoded literal in `mockExplain.ts` and `index.ts`, with no automated parity test between `src/lib/mockExplain.ts` and `supabase/functions/_shared/explainMock.ts`.
4. **W4 — Incomplete operational governance & unused vulnerable dependency (`AGENTS.md`, `README.md:11`, `package.json:16`, `evidence/baseline-audit-prod.txt`):** Baseline `AGENTS.md` lacked explicit setup notes, forbidden destructive/deployment/dependency actions, and human review gates. `README.md` omitted the Edge Function test command and cited an outdated Node `v22.23.1`/Linux baseline. `package.json` retained unused `@supabase/supabase-js` (0 imports verified via search), causing the sole production `npm audit --omit=dev` high-severity alert.

### Observed Facts vs. Assumptions vs. Unverified AI Suggestions

- **Observed facts:** Exact baseline check outputs (`59/59` Vitest, `10/10` Edge, `0` TS/ESLint errors, `1` high prod audit finding in `ws`), verified line numbers in `src/` and `supabase/`, and verified zero imports of `@supabase/supabase-js`.
- **Assumptions:** Demo usage assumes single-day `00:00–24:00` local time with a fixed `09:00` clock; local `Deno.serve` shim in Node 24 accurately models request/response contract behavior but does not replicate Supabase Edge runtime networking, TLS, or Deno isolate memory quotas.
- **Unverified AI suggestions:** During risk review, two claims required skeptical filtering: wildcard-CORS abuse under live paid-LLM traffic (`R-06`, classified `plausible/unverified` because no live cloud function or paid LLM is connected) and a candidate DOM XSS / missing race-guard claim in `App.tsx` (`R-07`, classified `unsupported` and refuted via React JSX escaping and `activeRequestIdRef`).

---

## 2. Agent Instructions — `AGENTS.md` (Task #02)

The root `AGENTS.md` (preserved in `final/AGENTS.md` and workspace root) was upgraded from brief agent notes into an explicit governance contract covering:

- **Purpose & Scope:** Single fictional room (`Library Study Room B-12`), fixed `09:00` clock, display-only Mock AI explanations, strict exclusion of login, databases, persistence, and real personal data.
- **Architecture & Repository Map:** Explicit responsibility boundaries for every module (`booking.ts`, `explanationService.ts`, `explanationAdapter.ts`, `mockExplanation.ts`, `mockExplain.ts`, Edge handler, and all five test suites).
- **Setup & Reproducibility:** Pinned `npm ci` workflow via `package-lock.json`, verified Node `v24.13.1` / npm `11.8.0` environment, and optional `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` fail-closed semantics.
- **Safe Commands:** Ordered verification pipeline (`typecheck` -> `test` -> `lint` -> `edge.test.mjs` -> `build` -> read-only `npm audit --omit=dev`).
- **Coding Conventions & Test Expectations:** Pure booking rule, shared `MAX_BOOKING_MINUTES`, no weakened/deleted tests, manual mirror parity rule for `explainMock.ts`, and server-side-only secret handling.
- **Forbidden Actions (Operating Boundaries):** Explicit bans on (1) reading/logging/committing secrets, `.env` files, or real personal data, (2) running `supabase functions deploy` or modifying live cloud resources without human approval, (3) destructive git/filesystem commands (`git reset --hard`, `git push --force`, `git clean -fdx`, deleting tests/baseline), (4) unreviewed dependency modifications (`npm install`, `npm update`, `npm audit fix --force`, editing `package.json`/`package-lock.json`), and (5) fabricated verification claims.
- **Human Review Gates:** Mandatory diff review, post-final-edit execution of all five checks, targeted regression tests for mitigations, and separate approval for dependency or deployment changes.
- **Tool Loading Disclosure:** Antigravity automatically loads root `AGENTS.md` into workspace instructions. For assistants that do not auto-load `AGENTS.md`, the file explicitly instructs the user to paste the Scope, Safe Commands, Forbidden Actions, and Human Review Gates sections into the prompt and log that disclosure in the AI-use record.

`README.md` was also updated so setup instructions, Node version (`v24.13.1`), Edge Function test command, architecture summary, and repository links match the verified repository state.

---

## 3. Focused Pattern Decision (Task #03)

### Maintainability Problem Identified

In baseline `src/lib/mockExplanation.ts` (159 lines), explanation orchestration was tightly coupled to browser environment globals (`import.meta.env`), global `fetch`, `AbortController`, and the dual-schema Supabase Edge wire payload. Simultaneously, the exact same 6-line `buildDeterministicFallback` + `{ ok: true, ..., source: "deterministic-fallback" }` block was duplicated in **five separate branches** (lines 61–66, 108–113, 120–125, 135–140, 150–155). Testing transport failures required brittle global monkey-patching (`vi.stubEnv` + `vi.stubGlobal("fetch", ...)`), which contributed to `mockExplanationClient.test.ts` having only 1 test.

### Pattern Evaluation

- **Rejected — Strategy on `checkAvailability` (`src/lib/booking.ts`):** `checkAvailability` is a compact 60-line pure function with 7 straightforward guard clauses. Introducing a Strategy hierarchy would add indirection without solving a real change axis and would conflict with `AGENTS.md`'s rule to keep the booking rule minimal and pure.
- **Selected (ONE Focused Pattern) — Adapter (`src/lib/explanationAdapter.ts`):** Isolates the external HTTP/Supabase Edge transport behind a narrow `ExplanationAdapter` interface (`requestExplanation(input, timeoutMs): Promise<unknown>`), with `createSupabaseEdgeAdapter` as the default HTTP implementation and `buildEdgeWirePayload` encapsulating the Edge wire format.

### Before / After Structure

```mermaid
flowchart LR
  subgraph BEFORE
    AppB[App.tsx] --> ClientB[mockExplanation.ts: env + fetch + AbortController + 5x fallback + validation]
    ClientB --> SvcB[explanationService.ts]
    ClientB -.HTTP.-> EdgeB[Edge Function]
  end
  subgraph AFTER
    AppA[App.tsx] --> ClientA[mockExplanation.ts: validation + 1x fallback helper]
    ClientA --> SvcA[explanationService.ts]
    ClientA --> Iface[ExplanationAdapter interface]
    Iface --> AdapterA[explanationAdapter.ts: resolveEdgeEndpoint + fetch + AbortController]
    AdapterA -.HTTP.-> EdgeA[Edge Function]
  end
```

### Refactoring Comparison & Verification

| Metric | Before (`baseline/`) | After Refactoring (`post-refactor`) |
| --- | --- | --- |
| Duplicated fallback return blocks in `mockExplanation.ts` | 5 | 1 (`deterministicFallbackResult` helper) |
| Lines in `src/lib/mockExplanation.ts` | 159 | 115 (transport extracted to `explanationAdapter.ts`) |
| Transport coupling in `fetchMockExplanation` | Hardcoded global `fetch` & `import.meta.env` | Optional injectable `ExplanationAdapter` (backward-compatible default) |
| Changes required in `src/App.tsx` or `src/lib/booking.ts` | — | 0 lines changed (booking rules & UI untouched) |
| Post-refactor checks (`evidence/post-refactor-checks.txt`) | 59/59 Vitest, 10/10 Edge, TS/Lint/Build PASS | **59/59 Vitest, 10/10 Edge, TS/Lint/Build PASS** |

---

## 4. Read-Only Risk Review (Task #04)

A dedicated read-only review was executed using Antigravity's read-only `research` subagent (zero file writes; full raw output preserved in `evidence/read-only-risk-review.md`). Seven candidate findings spanning **all five categories** (`correctness`, `security`, `maintainability`, `dependency`, `agent operations`) were independently inspected against source files and command output:

| ID | Category | Candidate Finding | Classification | Independent Verification Evidence |
| --- | --- | --- | --- | --- |
| **R-01** | Correctness / Security | Fail-open blank/whitespace/malformed `VITE_SUPABASE_URL` & `VITE_SUPABASE_ANON_KEY` handling in adapter + thin client test coverage | **Confirmed** | Baseline `mockExplanation.ts:60` & post-refactor `explanationAdapter.ts:45` checked only `typeof !== "string"`; `""` passes check and calls `fetch("/functions/v1/explain-availability")` with `Authorization`/`apikey` headers. `mockExplanationClient.test.ts` had 1 test. |
| **R-02** | Security / Correctness | Missing client semantic consistency checks, unsanitized control chars in `reasonMessage`/`reason`, and unbounded `req.json()` on unauthenticated Edge Function | **Confirmed** | `explanationService.ts:112–168` accepted `isAvailable: true` + `ROOM_BLOCKED` or `10:00–15:00` (300 min); `reasonMessage` (line 155) and Edge `reason` (`index.ts:39`) lacked control-char sanitization; Edge `index.ts:68` parsed `req.json()` with no byte cap (`verify_jwt = false` in `supabase/config.toml:4`). |
| **R-03** | Correctness | Permanently stuck `"Explaining…"` disabled button if user changes inputs mid-request | **Confirmed** | `src/App.tsx:58–62, 119–124, 174–179, 196–201` increment `activeRequestIdRef.current += 1` without calling `setExplaining(false)`, while `handleExplain` (`lines 74–78`) only resets `explaining` when `currentReqId === activeRequestIdRef.current`. |
| **R-04** | Dependency | Unused `@supabase/supabase-js` pulls vulnerable `ws@8.18.3` into production dependency tree | **Confirmed** | `package.json:16` lists `@supabase/supabase-js`; PowerShell search confirmed 0 imports in `src/` & `supabase/`; `npm audit --omit=dev` (`evidence/baseline-audit-prod.txt`) failed with 1 high vulnerability (`GHSA-58qx-3vcg-4xpx`, `GHSA-96hv-2xvq-fx4p`; 25 total across full tree). |
| **R-05** | Maintainability / Agent Ops | Manual mirror drift risk (`explainMock.ts`), duplicated `120` literal, and `tsconfig.app.json` excluding `supabase/functions/**` | **Confirmed** | `src/lib/mockExplain.ts:17` and `supabase/functions/_shared/explainMock.ts:17` hardcode `120`; `tsconfig.app.json:29` includes only `["src"]`; no automated mirror-parity test exists in `npm test`. |
| **R-06** | Security | Wildcard CORS (`Access-Control-Allow-Origin: "*"`) + `verify_jwt = false` enables cross-origin quota/billing abuse on live deployment | **Plausible / Unverified** | Verified `index.ts:4` (`"*"`) and `config.toml:4` (`verify_jwt = false`), but no paid LLM API or live cloud endpoint is connected or load-tested in this prototype. |
| **R-07** | Security | Candidate AI claim: DOM XSS via Edge explanation rendering in `App.tsx` and lack of stale-response overwrite guard | **Unsupported** | **Refuted by inspection:** `src/App.tsx:327` renders `{explanation.explanation}` via standard React JSX escaping (0 uses of `dangerouslySetInnerHTML`), and stale explanation overwrites are already blocked by `activeRequestIdRef` (`src/App.tsx:52, 65–73`). |

---

## 5. Risk Register (Task #05)

Scale: Likelihood `1` (Low) – `3` (High), Impact `1` (Low) – `3` (High), Score = `Likelihood × Impact` (`1–9`).

| ID | Category | Cause / Event / Consequence | Affected Component | Evidence | L | I | Score | Mitigation | Owner | Verification Plan | Residual Risk |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **R-01** *(Rank #1)* | Correctness / Security | `typeof !== "string"` accepts blank/invalid env vars -> unintended `fetch` with auth headers -> breaks fail-closed AC4 & leaks headers | `explanationAdapter.ts`, `mockExplanation.ts` | `mockExplanation.ts:60`; 1 baseline client test | 3 | 3 | **9** | **M1:** Add `resolveEdgeEndpoint` strict URL/scheme/non-blank validation + 9 client/adapter tests | Student / Repo Maintainer | Unit tests asserting 0 `fetch` calls on blank/invalid env + HTTP/timeout/malformed fallback | Low (**2**): valid misconfigured HTTPS origin still incurs one 2 s timeout before fallback |
| **R-02** *(Rank #2)* | Security / Correctness | Missing semantic check, unsanitized `reason`, unbounded `req.json()` -> contradictory fallback or oversized payload DoS on unauth Edge handler | `explanationService.ts`, `explain-availability/index.ts` | `explanationService.ts:112–168`; `index.ts:39, 68`; `config.toml:4` | 2 | 3 | **6** | **M2:** Enforce `isAvailable` vs reason/duration invariants, strip ASCII control chars in `roomLabel`/`reason`, add 4096-byte cap (`413`) | Student / Repo Maintainer | Add `explanation.test.ts` T20–T23 & 2 Edge tests (`413` oversized + control-char stripping) | Low (**2**): Unicode bidi chars and network-layer rate limiting remain outside app code |
| **R-03** | Correctness | Input handlers increment `activeRequestIdRef` without `setExplaining(false)` -> button stays disabled if superseded mid-request | `src/App.tsx` | `App.tsx:58–79, 119–124, 174–201` | 2 | 2 | **4** | Reset `setExplaining(false)` in input-change handlers (deferred to next scoped change; background-agent spec in Task #08) | Student / UI Maintainer | Component/browser test clicking Explain with delayed adapter then changing Start time | Moderate (**4**): only triggered when live slow Edge latency > user interaction speed; local fallback resolves near-instantly |
| **R-04** | Dependency | Unused `@supabase/supabase-js` pulls vulnerable `ws@8.18.3` -> `npm audit --omit=dev` fails with 1 high vuln | `package.json`, `package-lock.json` | `baseline-audit-prod.txt`, `final-audit-prod.txt`; 0 imports | 2 | 2 | **4** | Remove unused `@supabase/supabase-js` after explicit human dependency review (held per `AGENTS.md` rule) | Human Reviewer | Remove package, rerun `npm ci`, `npm audit --omit=dev`, and full 5-check suite | Moderate (**4**): `ws` is never imported or bundled in Vite output (`dist/`), reducing runtime exploitability, but audit gate remains red |
| **R-05** | Maintainability / Agent Ops | Manual mirror (`explainMock.ts`), hardcoded `120`, Edge excluded from `tsconfig.app.json` -> silent fallback degradation or Edge type error | `mockExplain.ts`, `_shared/explainMock.ts`, `tsconfig.app.json` | SHA-256 manual check; `tsconfig.app.json:29` | 2 | 2 | **4** | Add automated Vitest mirror-parity check & Deno typecheck script in CI | Repo Maintainer | Vitest file-equality test + CI job running `deno check` | Low-Mod (**4**): SHA-256 parity manually verified identical (`304BFE9E...`) in this pass |
| **R-06** | Security *(Plausible/Unverified)* | Wildcard CORS + `verify_jwt = false` -> third-party origin could invoke deployed Edge Function -> quota/cost abuse if real LLM added | `explain-availability/index.ts`, `config.toml` | `index.ts:4`, `config.toml:4` | 2 | 2 | **4** | Restrict `Access-Control-Allow-Origin` to approved origin and enable JWT/rate-limiting before any live deployment | Cloud / Release Owner | Live staging CORS preflight + auth test before production deploy | Moderate (**4**): zero cost exposure while prototype stays offline/mock-only |

**Top Two Confirmed Risks Ranked for Corrective Action:** **#1 R-01 (Score 9)** and **#2 R-02 (Score 6)**.

---

## 6. Agent-Readiness Audit (Task #06)

| Readiness Dimension | Observed Status | Evidence & Gaps |
| --- | --- | --- |
| Readable structure | **Strong** | Clear separation across `src/lib/` (pure domain, service, adapter, templates) and `supabase/functions/`; concise single-page `App.tsx`. |
| README accuracy | **Strong (updated)** | `README.md` accurately documents scope, Node `v24.13.1`, all 5 verification commands, optional env vars, and repo URLs. |
| Reproducible setup & pinned dependencies | **Partial** | `package-lock.json` pins exact transitive versions and `npm ci` is documented, **but** a clean-room `npm ci` install in a fresh directory/container was not executed in this pass, and `npm audit` reports 25 total / 1 high prod advisory. |
| Automated tests | **Strong (improved)** | 72/72 Vitest tests + 12/12 Edge Function tests + 2 verified browser UI checks; **gap:** no automated React component/DOM test for `App.tsx` in-flight cancellation (R-03) and no automated mirror-parity test (R-05). |
| Lint, typecheck, build | **Partial** | `npm run typecheck`, `npm run lint`, and `npm run build` all pass with 0 errors; **gap:** `tsconfig.app.json` excludes `supabase/functions/**` and disables `noUnusedLocals`/`noUnusedParameters`; Browserslist `caniuse-lite` warning persists. |
| Logging & security safeguards | **Good (improved)** | Fail-closed URL validation, semantic validation, control-char sanitization, 4096-byte Edge body cap, `.env` gitignored, zero secrets; **gap:** raw `console.error(err)` in Edge handler, wildcard CORS if deployed live, no automated secret scanner/CI gate. |
| `AGENTS.md` governance | **Strong (updated)** | Explicitly defines scope, architecture, setup, safe commands, coding/test conventions, forbidden actions (secrets, prod deploy, destructive commands, unreviewed dependencies, fabricated outputs), human review gates, and tool-loading disclosure. |

### Assigned Readiness Level: **Level 2 — Documented**

**Justification:** The repository clearly exceeds Level 1 (Baseline) because it provides accurate setup/architecture documentation, a comprehensive root `AGENTS.md` with explicit safe commands, forbidden actions, and human review gates, deterministic local verification suites (`72` Vitest + `12` Edge tests), and clean production builds. However, it does **not** yet qualify for **Level 3 (Agent-ready)** due to four missing pieces of operational evidence:

1. No automated CI workflow enforcing `typecheck`, `test`, `lint`, `edge.test.mjs`, `build`, and secret scanning on every pull request.
2. No clean-room `npm ci` reproducibility run on a fresh environment.
3. No automated typecheck for `supabase/functions/**` and no automated mirror-parity test for `explainMock.ts`.
4. Unresolved production `npm audit --omit=dev` high-severity finding (`ws` via unused `@supabase/supabase-js`) awaiting human dependency sign-off.

---

## 7. Mitigation and Verification (Task #07)

Two minimal, tightly scoped mitigations were implemented for the top two confirmed risks (**R-01** and **R-02**), with every diff inspected before acceptance (`evidence/final-diff.patch`).

### Mitigation M1 (Addresses R-01 — Fail-Closed Adapter Config & Client Coverage)
- **Files changed:** `src/lib/explanationAdapter.ts`, `src/lib/mockExplanationClient.test.ts`.
- **Change:** Added `resolveEdgeEndpoint(supabaseUrl, supabaseAnonKey)` enforcing non-empty trimmed strings, valid `http:`/`https:` URL parsing, rejection of embedded URL credentials, and trailing-slash normalization before constructing `${baseUrl}/functions/v1/explain-availability`. `createSupabaseEdgeAdapter` now returns `null` (immediate fail-closed fallback with zero network requests) on any blank or invalid configuration.
- **Added tests (+9 tests, total 10 in `mockExplanationClient.test.ts`):** Trailing-slash normalization; rejection of blank/whitespace/relative/`javascript:`/credentialed URLs; zero `fetch` calls on blank env and `ftp:` URL; happy-path `mock-ai` via injected adapter; HTTP 500 fallback + URL check; malformed body fallback; timeout/network rejection fallback; semantic-invalid rejection without invoking adapter. Existing unsupported-detail test preserved untouched.

### Mitigation M2 (Addresses R-02 — Semantic Consistency, Sanitization & Edge Size Cap)
- **Files changed:** `src/lib/explanationService.ts`, `supabase/functions/explain-availability/index.ts`, `src/lib/explanation.test.ts`, `practice-11/evidence/edge.test.mjs`.
- **Change:** Added `sanitizeControlChars` (replacing `\r`, `\n`, `\t` with spaces and stripping non-printable ASCII `0x00–0x1f`, `0x7f`) applied to both `roomLabel`/`roomName` and `reasonMessage`/`reason`. Added semantic consistency checks in `validateExplanationInput` importing `MAX_BOOKING_MINUTES` from `./booking` (rejecting `isAvailable: true` paired with non-`AVAILABLE` codes, non-null reasons, reversed times, or duration `> 120` min; rejecting `isAvailable: false` paired with `"AVAILABLE"`). Added `MAX_BODY_BYTES = 4096` guard (`Content-Length` + UTF-8 byte count before `JSON.parse`) returning HTTP `413 Payload Too Large` in the Edge Function, and replaced hardcoded `120` with `MAX_BOOKING_MINUTES`.
- **Added tests (+4 Vitest tests T20–T23 in `explanation.test.ts`, +2 Edge tests in `edge.test.mjs`):** Contradictory `isAvailable: true` + `ROOM_BLOCKED` (T20), `isAvailable: true` + over-cap/reversed interval (T21), `isAvailable: false` + `AVAILABLE` (T22), control-char sanitization in `roomLabel`/`reasonMessage` (T23), Edge HTTP `413` on >4096-byte payload, and Edge control-char sanitization in `reason`.

### Real Iteration Caught by Verification

On the first post-mitigation verification run, `npm test` (72/72), `lint`, `edge` (12/12), and `build` passed, **but `npm run typecheck` exited with code 2**: `src/lib/mockExplanationClient.test.ts(112,38): error TS2493: Tuple type '[]' of length '0' has no element at index '0'`, because `vi.fn(async () => ...)` inferred a 0-argument signature. Typing the spy as `vi.fn<typeof fetch>(...)` fixed the type error cleanly, and all five checks then exited with code `0`.

### Before vs. After Verification Totals

| Check Command | Baseline | Final | Raw Evidence File |
| --- | --- | --- | --- |
| `npm run typecheck` | PASS (0 errors) | **PASS (0 errors)** | `evidence/baseline-typecheck.txt`, `evidence/final-typecheck.txt` |
| `npm test` (Vitest) | 59/59 passed (4 files) | **72/72 passed (4 files, +13)** | `evidence/baseline-test.txt`, `evidence/final-test.txt` |
| `npm run lint` (ESLint) | PASS (0 errors, 0 warnings) | **PASS (0 errors, 0 warnings)** | `evidence/baseline-lint.txt`, `evidence/final-lint.txt` |
| `node --test practice-11/evidence/edge.test.mjs` | 10/10 passed | **12/12 passed (+2)** | `evidence/baseline-edge.txt`, `evidence/final-edge.txt` |
| `npm run build` (Vite) | PASS (160.37 kB JS) | **PASS (163.40 kB JS, 6.27 s)** | `evidence/baseline-build.txt`, `evidence/final-build.txt` |
| `npm audit --omit=dev` | 1 high (`ws`) | **1 high (`ws`)** (unchanged per policy) | `evidence/baseline-audit-prod.txt`, `evidence/final-audit-prod.txt` |
| Browser UI verification (`vite preview`) | Not run in A05 baseline | **2/2 checks PASS**, 0 console errors | `evidence/ui-available.png`, `evidence/ui-overlap.png` |
| `explainMock.ts` mirror parity (SHA-256) | Not checked | **Identical** (`304BFE9E...`) | Verified via PowerShell `Get-FileHash` |

### Tests Explicitly Not Executed

- Clean-room `npm ci` installation in a fresh container/VM.
- Live cloud deployment and end-to-end HTTP testing against a hosted Supabase project (`supabase functions deploy` prohibited without human approval).
- Cross-browser compatibility matrix (only Antigravity Chromium browser preview was exercised).
- Load / concurrency / DoS stress testing against a live Deno Edge isolate.

### Updated Risk Scores & Trade-Offs

| Risk ID | Before (L × I = Score) | After (L × I = Score) | Remaining Limitations / Trade-Offs |
| --- | --- | --- | --- |
| **R-01** | 3 × 3 = **9** | 1 × 2 = **2** | Strict URL validation prevents blank/relative/non-HTTP leaks; a syntactically valid but unreachable HTTPS host still waits up to `DEFAULT_TIMEOUT_MS` (2000 ms) before deterministic fallback. |
| **R-02** | 2 × 3 = **6** | 1 × 2 = **2** | Semantic invariants, ASCII control-char stripping, and 4096-byte JSON cap harden both client and Edge; Unicode bidi characters and infrastructure-level rate limiting remain out of scope for this local prototype. |

---

## 8. Background Agent Safeguards (Task #08)

The following specification defines a **hypothetical asynchronous background-agent workflow** for the next bounded maintenance task (*"Fix R-03 stuck `explaining` button reset in `src/App.tsx` and add an automated mirror-parity Vitest test for R-05"*). No paid background-agent service was required or invoked.

| Safeguard Area | Concrete Specification |
| --- | --- |
| **Isolation (Branch & Worktree)** | Dedicated worktree created from verified `main`: `git worktree add ../wt-agent-r03-r05 -b agent/fix-r03-r05`. Zero edits allowed on `main` or the human developer's working tree. |
| **Allowed Files (Write Scope)** | Strictly allow-listed: `src/App.tsx`, `src/lib/mockExplain.test.ts` (or new `src/lib/mirrorParity.test.ts`), and `src/App.test.tsx`. All other paths (`package.json`, `package-lock.json`, `supabase/config.toml`, `AGENTS.md`, `baseline/`) are read-only. |
| **Allowed Commands** | Read-only git (`git status`, `git diff`), `npm run typecheck`, `npm test`, `npm run lint`, `node --test practice-11/evidence/edge.test.mjs`, `npm run build`. Network access disabled inside the worker sandbox. |
| **Time & Resource Limits** | Hard wall-clock timeout: **15 minutes**; max **12 tool iterations**; max diff size **250 changed lines**; abort immediately if any command attempts outbound network access or touches disallowed paths. |
| **Prohibited Operations** | No `git push`, `git merge`, `git reset --hard`, `npm install/update/audit fix`, `supabase functions deploy`, `.env`/credential reads, or test deletion/skipping (`it.skip`, weakened assertions). |
| **Required Output Artifacts** | Before terminating, the agent must emit: (1) concise change summary, (2) complete `git diff`, (3) raw logs for all 5 verification commands, (4) build output summary, and (5) updated risk/residual-risk notes. |
| **Human Review & Merge Gate** | Changes stay on the local/PR branch `agent/fix-r03-r05` until a human reviewer inspects the diff, verifies all 5 logs pass with exit code `0`, confirms zero scope creep, and manually approves and merges. |
| **Failure & Rollback Handling** | If any check fails after 2 automated repair attempts or the timeout triggers, the runner halts without committing, preserves diagnostic logs, and leaves `main` untouched. Cleanup removes the worktree (`git worktree remove --force ../wt-agent-r03-r05 && git branch -D agent/fix-r03-r05`). If a merged change later regresses, rollback uses a non-destructive `git revert <merge-sha>` followed by re-running the 5-check suite. |

---

## 9. Release Decision (Task #09)

### Decision: **CONDITIONAL** *(for prototype/demo use; **NO-GO** for live production cloud deployment)*

**Justification:** All critical automated verification gates pass with zero regressions (`npm run typecheck` PASS, `72/72` Vitest tests PASS, `npm run lint` PASS, `12/12` Edge Function tests PASS, `npm run build` PASS, and `2/2` live browser UI scenarios verified with zero console errors). The top two confirmed risks (**R-01**, Score `9 -> 2`, and **R-02**, Score `6 -> 2`) are mitigated and backed by 15 new regression tests. However, a full unconditional **GO** is not defensible while four known limitations remain open; therefore, release is **CONDITIONAL** under the following explicit controls and owners:

| Condition / Remaining Limitation | Required Control | Owner | Target Gate |
| --- | --- | --- | --- |
| **C1 — Unused vulnerable dependency (R-04)** | Keep deployment local/offline (where `ws` is neither imported nor bundled); remove unused `@supabase/supabase-js` and verify `npm audit --omit=dev` returns 0 findings before any production build. | Human Repo Owner | Before production release |
| **C2 — Mid-flight loading-state reset (R-03)** | Acceptable in local deterministic fallback mode (instant resolution); add `setExplaining(false)` to input-change handlers and automated UI test before enabling a live remote Edge Function. | UI Maintainer | Before enabling live Edge URL |
| **C3 — Edge CORS & auth boundary (R-06)** | Do not deploy `explain-availability` with `Access-Control-Allow-Origin: "*"` and `verify_jwt = false` if a paid external LLM is ever wired; enforce allow-listed origin and JWT/rate-limiting first. | Cloud / Release Owner | Before any cloud deployment |
| **C4 — Level 2 -> Level 3 CI gaps (R-05)** | Run all 5 commands manually per `AGENTS.md` until CI enforces them along with `deno check` and automated `explainMock.ts` mirror-parity verification. | Repo Maintainer | Next engineering sprint |

---

## 10. AI Reflection (Task #10 — 200–300 Words)

For this assignment, I used the Antigravity coding assistant powered by Google's Gemini model, together with its read-only research subagent for risk review and its browser subagent for live UI verification. I supplied the Assignment #05 specification PDF, the Smart Campus Room Checker repository (`src/`, `supabase/`, `package.json`, `README.md`, `AGENTS.md`, and existing test suites), repository links, and strict constraints against fabricating results or modifying dependencies without review.

One particularly useful AI contribution came from the read-only risk review: it pinpointed both the fail-open environment-variable bug in `explanationAdapter.ts` (where blank strings bypassed fallback and sent headers to a relative path) and a subtle UI bug in `App.tsx` where changing inputs mid-request could leave the explanation button stuck in a disabled loading state. Conversely, a weak and inaccurate candidate claim suggested DOM XSS vulnerability and missing race-condition guards in `App.tsx`. Inspecting `src/App.tsx` refuted both claims because React JSX escapes text by default without `dangerouslySetInnerHTML` and `activeRequestIdRef` already discards stale responses.

I verified all code diffs, command outputs, mirror-file SHA-256 parity, and browser screenshots rather than trusting first-pass summaries. Running automated checks directly changed outcomes: `npm run typecheck` caught a real `TS2493` error in the new `mockExplanationClient.test.ts` spy signature on the first mitigation pass, forcing a clean fix before acceptance, while `npm audit --omit=dev` isolated the high-severity `ws` advisory to unused `@supabase/supabase-js`, leading me to a defensible `CONDITIONAL` decision instead of an inflated `GO`.

Updating `AGENTS.md` clearly improved discipline by fixing exact verification commands and forbidding unreviewed dependency edits. Next, the repository should add a CI pipeline, automated `explainMock` parity checks, Edge Function typechecking, and human-approved removal of unused `@supabase/supabase-js`.

---

## Appendix A. AI-Use Record & Evidence Log

| Field | Recorded Details |
| --- | --- |
| **AI Assistant & Model** | Google Antigravity coding agent (Gemini family — primary coding agent, read-only `research` subagent, and `browser` subagent running Flash) |
| **Date** | 23 November 2026 |
| **Prompt Summary** | (1) Read Assignment #05 PDF and summarize all requirements before editing; (2) Execute Assignment #05 on Smart Campus Room Checker (`https://github.com/ibrashov/software_engineering`, `https://bolt.new/~/sb1-mh6keblv`) following the `Assignment04-Ibrashov-Anuar` submission layout, in English, under student name Ibrashov Anuar; (3) Internal read-only subagent prompt requesting 6–8 candidate risks across all five categories with file/line citations and zero file edits; (4) Browser subagent prompt verifying Available (`11:00–12:00`) and Overlap (`10:30–11:30`) flows on `http://127.0.0.1:4173/`. |
| **Outputs Used** | Updated `AGENTS.md` and `README.md`; extracted `src/lib/explanationAdapter.ts` and refactored `src/lib/mockExplanation.ts`; hardened `resolveEdgeEndpoint`, `validateExplanationInput`, and `supabase/functions/explain-availability/index.ts`; added 15 automated tests across `mockExplanationClient.test.ts`, `explanation.test.ts`, and `edge.test.mjs`; compiled `REPORT.md`, `REPORT.pdf`, `SUBMISSION.txt`, and `Assignment05-Ibrashov-Anuar.zip`. |
| **Problems Found During Verification** | (1) Read-only subagent flagged premature documentation drift in `AGENTS.md` before mitigations M1/M2 were coded — resolved once M1/M2 and T20–T23 were implemented; (2) Initial post-mitigation `npm run typecheck` failed with `TS2493` in `src/lib/mockExplanationClient.test.ts:112` — fixed by typing `vi.fn<typeof fetch>(...)` and re-verifying all 5 checks; (3) Refuted false-positive XSS / missing race-guard candidate (`R-07`); (4) Confirmed unused `@supabase/supabase-js` caused `npm audit --omit=dev` failure (`ws` high vuln) and documented it as a `CONDITIONAL` release control rather than making unreviewed `package.json` edits. |
| **Verification Sources** | Assignment #05 PDF (pp. 5–38), preserved `baseline/` snapshot (commit `684af26`), `evidence/baseline-*.txt`, `evidence/post-refactor-checks.txt`, `evidence/read-only-risk-review.md`, `evidence/final-*.txt`, `evidence/final-diff.patch`, SHA-256 mirror parity check, and host-verified browser evidence (`evidence/ui-available.png`, `evidence/ui-overlap.png`). |

---

## Appendix B. Browser UI Evidence

Live browser verification ran against the compiled production bundle (`npx vite preview --host 127.0.0.1 --port 4173`) with zero console or page errors:

1. **Available Slot (`11:00–12:00`, `evidence/ui-available.png`):** Verdict displays `Available` (`Room Library Study Room B-12 is free from 11:00 to 12:00.`). Clicking `Explain this result` renders the `MOCK AI` badge, exact approved wording, and deterministic fallback disclosure.
2. **Overlapping Slot (`10:30–11:30`, `evidence/ui-overlap.png`):** Changing Start time clears prior verdict and explanation immediately. Re-checking displays `Unavailable` (`Requested time overlaps an existing booking (10:00–11:00). Touching endpoints are allowed.`), and clicking `Explain this result` displays matching overlap guidance under deterministic fallback.
