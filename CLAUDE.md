# CLAUDE.md

Guidance for Claude Code when working in this repository. **Read this before
making changes** — it encodes the rules that keep this template working.

## ⛔ STOP — read this first (the #1 mistake)

This is a **monorepo**: the web app lives in **`frontend/`** and the API in
**`backend/`**. To build the user's app you **EDIT THE FILES IN `frontend/` AND
`backend/`** — you replace `frontend/src/pages/home.tsx` (the "coming soon"
placeholder) with the real landing, add pages under `frontend/src/pages/`, add
routes under `backend/src/routes/`, etc.

**DO NOT scaffold a new app at the repo root.** Never create a root-level `src/`,
`index.html`, `vite.config.ts`, or `package.json`. The build pipeline builds
**`frontend/`** — anything you put at the root is IGNORED and the deployed app
will still show the template's "coming soon" placeholder. If you find yourself
running `npm create vite` or writing `src/...` at the root, you are doing it
wrong: go edit `frontend/` instead.

The repo root holds only the monorepo glue (`bychat.json`, the workspaces
`package.json`, `CLAUDE.md`). Application code lives ONLY in `frontend/` and
`backend/`.

## What this is

A full-stack TypeScript app served on a **single port / single origin**:

- `frontend/` — Vite + React 19 + TypeScript + shadcn/ui + React Router +
  TanStack Query.
- `backend/` — Express on ts-node (`tsx`). Data layer is **SQLite by default**,
  **Supabase when configured**. In production it serves the built frontend
  (`frontend/dist`) **and** the `/api` routes on one port (`PORT`, default 3001).

The frontend calls the API at the **same origin** under `/api` — no API URL to
configure, no CORS. In **dev**, Vite runs on :5173 and proxies `/api` to the
backend on :3001 (`frontend/vite.config.ts`); the browser only sees :5173. In
**prod**, `npm run build` then `npm start` runs only the backend, which serves
everything on one port.

## Non-negotiable rules

1. **Never break the zero-config default.** The app must boot and work with
   empty `.env` files. Don't `throw` on missing env; give every config a safe
   default (see `backend/src/env.ts`, `frontend/src/lib/supabase.ts`).
2. **Supabase is optional, always present.** It stays in `package.json` and the
   `.env.example` files even when unused — the platform scans those to prompt the
   user for keys. Guard every Supabase call so an unconfigured deploy stays on
   SQLite and never errors.
3. **Respect security.** The service-role key is backend-only — never expose it
   to the browser or put it in a `VITE_*` var. Validate all request bodies with
   zod. Keep `helmet()`, the body-size limit, and the generic error handler in
   `backend/src/index.ts`. When you add per-user data, gate it with
   `requireUser()` and enforce RLS in Supabase.
4. **Keep the data layer driver-agnostic.** Routes go through `getStore()`
   (`backend/src/data/`), never a DB client directly. New data methods go on the
   `Store` interface and into **both** the SQLite and Supabase implementations.

## Backend architecture (`backend/`)

- `src/index.ts` — Express bootstrap: helmet, CORS, JSON limit, route mounting,
  central error handler. `initStore()` runs before the server accepts traffic.
- `src/env.ts` — typed env with safe defaults; picks the data driver (Supabase
  iff its keys exist, else SQLite).
- `src/data/` — the data layer. `types.ts` is the `Store` contract; `sqlite.ts`
  and `supabase.ts` implement it; `index.ts` is the factory + `getStore()`.
- `src/routes/` — `health.ts` (status) and `items.ts` (the example CRUD resource;
  copy it as the pattern for new resources).
- `src/lib/auth.ts` — `requireUser()`: verifies a forwarded Supabase JWT, returns
  `null` when auth isn't configured (anonymous).

**Adding a backend resource:** add methods to `Store` (`data/types.ts`) →
implement in `data/sqlite.ts` **and** `data/supabase.ts` → create
`src/routes/<name>.ts` modeled on `items.ts` (zod validation + `getStore()`) →
mount it in `src/index.ts` under `/api`.

**Commands** (run in `backend/`): `npm run dev` (tsx watch), `npm run build`
(`tsc`), `npm run typecheck`, `npm run lint`, `npm start` (run built JS).

## Frontend architecture (`frontend/`)

Single-page React app. Provider stack in `src/main.tsx`:
`ThemeProvider → QueryClientProvider → RouterProvider` + global `Toaster`.

- **Routing** — flat `createBrowserRouter` in `src/router.tsx` under one
  `RootLayout`. Private pages nest under `<ProtectedRoute>`.
- **API calls** — use the `api<T>()` wrapper in `src/lib/api.ts`. The API is
  same-origin under `/api` (no base URL); it attaches the Supabase bearer token
  unless `{auth:false}`, and throws `ApiError`. Pair with TanStack Query. Don't
  call `fetch` directly. Always hit `/api/...` so the Vite proxy (dev) and the
  backend's static+API split (prod) route it correctly.
- **Auth** — `src/hooks/use-auth.ts` is the only component-facing Supabase auth.
  `src/lib/supabase.ts` installs a no-op stub when keys are absent — keep that;
  don't add guards that crash when Supabase is unset.
- **Landing** — `src/pages/home.tsx` is a "coming soon" placeholder (animated
  status + skeletons) so a fresh, not-yet-built project is clearly a template,
  not the user's finished app. REPLACE it wholesale with the real product landing
  when you build the app; use the `api()` + TanStack Query pattern for any data.
- **shadcn/ui** — full set under `src/components/ui/` (installed via
  `scripts/install-shadcn.mjs` on postinstall). Path alias `@/*` → `src/*`.

**Commands** (run in `frontend/`): `npm run dev`, `npm run build`
(`tsc -b && vite build`), `npm run typecheck`, `npm run lint`.

## Running everything

From the repo root: `npm run install:all` once. `npm run dev` runs Vite + the
backend together (single origin via the `/api` proxy). `npm run build` then
`npm start` is the single-port production run (backend serves the built app +
API). `typecheck` / `lint` fan out to both workspaces.

## Platform notes

`bychat.json` declares how the platform runs/builds/serves this template. It is
`served: "server"` (the backend is a long-running process). Static publishing
applies to the frontend build; the backend needs the platform's
permanent-pod/published-server path.
