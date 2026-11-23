# Raw Read-Only AI Risk Review Output

Tool: Antigravity Read-Only Research Subagent (`research`, read-only sandbox, zero file edits)
Date: 2026-11-23
Target: Smart Campus Room Checker (`src/`, `supabase/`, `package.json`, `README.md`, `AGENTS.md`, `eslint.config.js`, `tsconfig.app.json`, `practice-11/evidence/edge.test.mjs`)

---

Inspected `src/`, `supabase/`, `package.json`, `README.md`, `AGENTS.md`, `eslint.config.js`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`, and `practice-11/evidence/edge.test.mjs`, and ran read-only checks (`npm audit --omit=dev`, `npm ls ws --all`, `npm run lint`). No files were modified.

Below are **8 candidate software risks** spanning **correctness**, **security**, **maintainability**, **dependency**, and **agent operations**:

1. **[Correctness] Permanently Stuck `"Explaining…"` Loading State on Input Change During In-Flight Request** (`src/App.tsx:52, 58–79, 119–124, 174–179, 196–201, 303–320`): Input-change handlers increment `activeRequestIdRef.current += 1` without calling `setExplaining(false)`, so `handleExplain`'s `finally` guard skips resetting `explaining` when superseded.
2. **[Security / Correctness] Fail-Open Environment Variable & URL Handling in `createSupabaseEdgeAdapter`** (`src/lib/explanationAdapter.ts:41–71`, `src/lib/mockExplanation.ts:73–83`, `src/vite-env.d.ts:3–6`): Only checks `typeof !== "string"`, allowing blank/whitespace/relative/non-HTTP(S) or trailing-slash URLs to fire unintended `fetch()` calls carrying `Authorization`/`apikey` headers instead of failing closed.
3. **[Security] Unbounded Body Parsing & Incomplete Sanitization on Unauthenticated Wildcard-CORS Edge Function** (`supabase/config.toml:3–4`, `supabase/functions/explain-availability/index.ts:3–7, 36–42, 66–74, 89–95`): `verify_jwt = false` + `Access-Control-Allow-Origin: "*"` + `await req.json()` with no payload byte cap + `reason` completely unsanitized for control characters.
4. **[Correctness] Missing Client-Side Semantic Validation & Contradictory Deterministic Fallback** (`src/lib/explanationService.ts:70–169, 239–254`, `src/lib/mockExplanation.ts:51–71, 112–114`): `validateExplanationInput` allows `isAvailable: true` paired with `ROOM_BLOCKED`, reversed times, or >120-minute durations, causing deterministic fallback to emit false statements.
5. **[Maintainability] Manual Mirror Drift (`explainMock`), Duplicated `120` Constant, and Fragile String Coupling** (`src/lib/mockExplain.ts:10–52`, `supabase/functions/_shared/explainMock.ts:10–52`, `src/lib/booking.ts:16, 42–86`, `src/lib/explanationService.ts:49–64`): Manual copy parity with no automated drift test, duplicated `120`, and substring matching against English reason messages.
6. **[Maintainability / Correctness] Divergent Explanation Orchestration Paths, Bypassable Output Heuristic, and Typecheck/Lint Blind Spots** (`src/lib/explanationService.ts:175–234, 260–406`, `tsconfig.app.json:25–29`, `eslint.config.js:7–28`): `getAvailabilityExplanation` is unused by `App.tsx`, `validateExplanationOutput`'s heuristic can be bypassed when `expectedAvailable === false` if both `"is free"` and `"blocked"` appear, and `tsconfig.app.json` excludes `supabase/functions/**`.
7. **[Dependency] Unused Production Dependency `@supabase/supabase-js` Introduces High-Severity Transitive `ws` Vulnerabilities** (`package.json:16, 28`, confirmed via `npm ls ws --all` and `npm audit --omit=dev`): Zero imports of `@supabase/supabase-js` in `src/` or `supabase/`, yet it pulls in `ws@8.18.3` (GHSA-58qx-3vcg-4xpx, GHSA-96hv-2xvq-fx4p; 1 high prod vulnerability).
8. **[Agent Operations] Instruction-to-Code Drift in `AGENTS.md`, Thin Client/Adapter Test Coverage, and Unenforced Operational Guardrails** (`AGENTS.md`, `src/lib/explanation.test.ts`, `src/lib/mockExplanationClient.test.ts`): Documented controls (`resolveEdgeEndpoint`, size limit, semantic validation, T20–T23) were ahead of code at review time, and client test suite had only 1 test.
