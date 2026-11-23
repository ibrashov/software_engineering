# Smart Campus Room Checker

A single-page React + TypeScript prototype for checking whether one fictional study room (**"Library Study Room B-12"**) is available for a requested time interval, paired with an optional display-only Mock AI explanation feature (browser client + Supabase Edge Function adapter) with deterministic fallback. No login, database, or booking persistence.

## Repository Links

- GitHub: `https://github.com/ibrashov/software_engineering`
- Bolt workspace: `https://bolt.new/~/sb1-mh6keblv`

## Setup

```sh
npm ci
```

- Requires Node.js (verified on **Node v24.13.1** / **npm 11.8.0** on Windows; previously verified on Node v22.23.1 on Linux).
- Dependencies are locked via `package-lock.json`.
- Optional environment variables for the Edge Function adapter (omit to run cleanly in local deterministic fallback mode):
  - `VITE_SUPABASE_URL` — valid `http://` or `https://` Supabase URL.
  - `VITE_SUPABASE_ANON_KEY` — public Supabase anon key only (never commit `.env` or secret keys).

## Verification Commands

| Command | Purpose |
|---------|---------|
| `npm run typecheck` | TypeScript check (`tsc --noEmit -p tsconfig.app.json`) — run first |
| `npm test` | Vitest unit and client tests (`vitest run`) |
| `npm run lint` | ESLint across `**/*.{ts,tsx}` |
| `node --test practice-11/evidence/edge.test.mjs` | Supabase Edge Function handler tests via local `Deno.serve` shim (Node 24) |
| `npm run build` | Production Vite build |
| `npm run dev` | Local Vite development server |
| `npm run preview` | Preview built production bundle locally |
| `npm audit --omit=dev` | Read-only check for production dependency advisories |

## Scope and Architecture

- **Authoritative rule (`src/lib/booking.ts`):** Pure function `checkAvailability` enforcing same-day bounds (`0–1440`), future start (`> 09:00` fixed demo clock), `start < end`, `MAX_BOOKING_MINUTES` (`120` inclusive), blocked-room rejection, and overlap rejection with touching endpoints allowed.
- **UI (`src/App.tsx`):** Displays room status, existing booking (`10:00–11:00`), time selectors, availability verdict, and separate Mock AI explanation panel with stale-request cancellation (`activeRequestIdRef`).
- **Explanation pipeline:** `src/lib/explanationService.ts` (validation, sanitization, contradiction guard, deterministic fallback), `src/lib/explanationAdapter.ts` (HTTP/env Edge Function adapter boundary), `src/lib/mockExplanation.ts` (browser client orchestration), `src/lib/mockExplain.ts` (pure wording generator), and `supabase/functions/explain-availability/index.ts` (server-side Edge handler + `_shared/explainMock.ts`).
- Full acceptance criteria, operating boundaries, forbidden actions, and human review gates are documented in [AGENTS.md](./AGENTS.md).
