# Repository Guidelines

## Project Overview

Movietelle is a short-term rental operations platform: public booking website, guest self check-in/check-out, and staff desks. The repo is an **npm workspaces** monorepo (`client` + `server`) with a **Next.js 16** frontend and an **Express + Postgres** API on **Neon** (Auth, object storage, Functions, etc.). The client runs in **HTTP mode** (default API `http://localhost:3001`) or **`NEXT_PUBLIC_API_URL=mock`** for the in-browser prototype only.

## Architecture & Data Flow

```text
Browser (Next.js client)
  ├─ mock mode: mockApi → MockDataProvider reducer → localStorage
  └─ HTTP mode: httpMovietelleApi (+ adminApiFetch Bearer) → Express :3001 → Neon Postgres / S3
```

- **Route groups** (`client/app/`): `(public)` booking site, `(guest)` check-in/out, `(admin)` staff workspace. Each uses its own shell under `client/components/layout/{public,guest,admin}/`.
- **API surface** (`server/src/app.ts`): guest under `/api/guest/*`, admin read `GET /api/snapshot`, staff transitions `/api/staff/reservations/:id/*`, diagnostics `GET /api/neon/{config,smoke}`.
- **Contract boundary:** `client/services/contracts.ts` defines `MovietelleApi`; `client/services/api.ts` switches `mockApi` vs `httpMovietelleApi` on `NEXT_PUBLIC_API_URL === "mock"`.
- **UI state:** `MockDataProvider` (`client/components/providers/mock-data-provider.tsx`) owns `AppData` via `applyAction` in `client/services/mock/store.ts`. In HTTP mode it **hydrates** from `GET /api/snapshot` then persists **guest registration/checkout** and **staff desk actions** through the API; **public booking checkout** and most admin CRUD still mutate the reducer only.
- **Selectors:** `client/services/selectors.ts` (`accessEligibility`, `filterReservations`, enrichment) — prefer these over ad hoc joins in UI.
- **Staff lifecycle** is mirrored server-side with **409** guards (`server/src/routes/staff-reservations.ts`) matching drawer guards in `reservation-detail-drawer.tsx`.
- **Optional auth:** Neon Auth on Next (`client/lib/auth/`, `proxy.ts`) mints JWTs for Express; `requireAdminAuth` in `server/src/middleware/admin-auth.ts` when `ADMIN_AUTH_REQUIRED=true` (verify `iss`/`aud` = auth URL **origin**).

## Key Directories

| Path                     | Purpose                                                                    |
| ------------------------ | -------------------------------------------------------------------------- |
| `client/app/`            | App Router pages (Server Components by default)                            |
| `client/components/`     | Client UI: feature views, `ui/` primitives (no shadcn), layouts, providers |
| `client/services/`       | `contracts.ts`, `mock/`, `http/`, `booking/`, `selectors.ts`               |
| `client/types/domain.ts` | Canonical domain types (`AppData`, reservations, registrations)            |
| `server/src/routes/`     | Express routers (guest, snapshot, staff)                                   |
| `server/src/db/`         | Pool, migrations runner, startup `prepare.ts`                              |
| `server/migrations/`     | SQL schema (`001_*`, `002_*`)                                              |
| `server/neon.ts`         | Neon IaC — deploy only from `server/`                                      |
| `server/seed/data/`      | `app-snapshot.json` baseline for admin snapshot overlay                    |
| `tests/acceptance/`      | Playwright production acceptance (mock/localStorage)                       |

## Development Commands

Run from **repository root** unless noted.

```sh
npm install
npm run dev              # client :3000 + server :3001
npm run dev:client
npm run dev:server       # tsx watch; needs server/.env.local after neon deploy

npm run build            # both workspaces
npm run lint             # oxlint per workspace
npm run typecheck
npm run format           # biome write (root)
npm run format:check
npm run check            # lint + format:check + typecheck (no Playwright)
```

**Server + Neon**

```sh
cd server
neon deploy              # refresh server/.env.local
npm run build && npm run start
curl http://localhost:3001/api/neon/smoke
npm run export-snapshot  # regenerate app-snapshot.json from client mock seed
```

**Acceptance tests** (not in `npm run check`):

```sh
npm run build --workspace=@movietelle/client
PORT=3100 npm run start --workspace=@movietelle/client
npx playwright test -c playwright.acceptance.config.ts
# optional: MOVIETELLE_BASE_URL=http://localhost:3100
```

## Code Conventions & Common Patterns

- **Formatting:** Biome formatter (root `biome.json`, 2 spaces, width 80, double quotes). **Lint:** oxlint per workspace; Biome linter disabled at root.
- **Naming:** `kebab-case` files; React components PascalCase; API types in `contracts.ts` / `domain.ts`. Commits: `type(scope): summary` (`feat(api)`, `feat(auth)`, `docs`, …).
- **Next.js:** Pages in `app/**/page.tsx` stay Server Components; add `"use client"` only on interactive modules. Read Next 16 rules in `client/AGENTS.md` (generated block — don’t strip in dev).
- **Imports:** Client uses `@/*` → `client/*`. Server is **ESM** (`"type": "module"`): use **`.js` extensions** in TypeScript imports (e.g. `import app from "./app.js"`).
- **Errors (guest API):** HTTP client throws `Error` with **`code`**: `not_found` \| `expired` \| `invalid` (`http/movietelle-api.ts`, `booking-errors.ts`). Staff API returns `{ error: { message } }` and **409** for invalid transitions.
- **State:** No Redux; reducer + context. Persist keys: `movietelle:prototype-data:v1`, `movietelle:registration-draft:${token}`, `movietelle:selected-property:v1`.
- **UI primitives:** Custom only in `client/components/ui/` — reuse `Button`/`buttonStyles`, `StatCard`, `PageSkeleton`, overlays with `useOverlayFocus`.
- **Time:** Use `TodayProvider` / mount-time reads; avoid `new Date()` during prerender (Cache Components).

## Important Files

| File                                                 | Role                                             |
| ---------------------------------------------------- | ------------------------------------------------ |
| `client/app/layout.tsx`                              | Root layout → `AppProviders`                     |
| `client/services/api.ts`                             | Mock vs HTTP facade                              |
| `client/services/http/movietelle-api.ts`             | Express client                                   |
| `client/components/providers/mock-data-provider.tsx` | App data hub                                     |
| `client/proxy.ts`                                    | Staff route protection when Neon Auth configured |
| `server/src/index.ts`                                | Server entry: env, migrate, listen               |
| `server/src/env.ts`                                  | `parseEnv(neon.ts)` typed credentials            |
| `server/src/middleware/admin-auth.ts`                | Optional JWT gate                                |
| `package.json` (root)                                | Workspace scripts                                |
| `playwright.acceptance.config.ts`                    | QA config (port **3100**)                        |
| `client/.env.example` / `server/.env.example`        | Env templates                                    |

## Runtime / Tooling Preferences

- **Runtime:** **Node** (no Bun). Use **≥20.19.0** for Neon packages and Next 16; npm **workspaces** + `package-lock.json` (no pnpm/yarn).
- **Client:** Next **16.4.6**, Turbopack dev, `cacheComponents` + `partialPrefetching` in `next.config.ts`.
- **Server:** TypeScript compile to `server/dist/`; run `node dist/src/index.js`. Env loaded from **`server/.env.local`** only (`load-env.ts`).
- **Neon CLI:** **Only** under `server/` (`neon.ts`, `.neon`). Never commit `.env.local`.
- **Auth (optional):** Copy `NEON_AUTH_BASE_URL` to client; set `NEON_AUTH_COOKIE_SECRET` (32+ chars), `NEXT_PUBLIC_NEON_AUTH_ENABLED=true`, and `ADMIN_AUTH_REQUIRED=true` on server together for enforced admin API.

## Testing & QA

| Layer       | Tool                          | Notes                                                                                                                            |
| ----------- | ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Acceptance  | Playwright `@playwright/test` | `tests/acceptance/*.spec.ts`; **98** tests (desktop 1440×900 + mobile 390×844); **mock/localStorage** — not HTTP/Neon by default |
| Type safety | `tsc --noEmit`                | Both workspaces                                                                                                                  |
| Lint        | oxlint                        | Both workspaces                                                                                                                  |
| API smoke   | Manual / curl                 | `GET /api/neon/smoke`, guest/staff routes with server running                                                                    |

- **No** Jest/Vitest unit suite. Playwright **`playwright.config.ts`** (chromium/firefox/webkit) is legacy; use **`playwright.acceptance.config.ts`** only.
- Acceptance assumes **`movietelle:prototype-data:v1`** and does **not** start the API. Extending tests is required for HTTP-mode regression.
- **`npm run check`** is the fast CI-style gate; full browser QA is manual/local (no GitHub Actions in repo).

### Demo data (HTTP / seeded Postgres)

From `server/.env.example` after first boot: check-in lookup **`MTL-48293`** + **`sophia.reyes@example.com`**; token **`mv-3e95c7a24f10`**; check-out demo **`mv-checkout-demo01`** / **`MTL-DEMO-CO`**. Mock UI hints use `demoTokens[0]` in `client/services/mock/seed.ts`.

### Further reading

- `README.md` — onboarding and limitations
- `DEVELOPMENT_STATUS.md` — milestones
- `DEVELOPMENT_REPORT.md` — handoff and API section R
