# Full-stack template

A full-stack TypeScript starter: a **Vite + React** frontend and a **ts-node
(Express)** backend, served together on a **single port** (one origin, no CORS).

- **Runs with zero configuration.** The backend uses **SQLite** by default, so
  `npm run dev` works immediately — no database to set up, no keys to fill in.
- **Single origin.** In dev, Vite serves the app and proxies `/api` to the
  backend; in production the backend serves the built frontend **and** `/api` on
  one port. There is no API URL to configure.
- **Supabase is always included, used when you ask for it.** Fill in the
  `SUPABASE_*` keys and the backend transparently switches its data layer to
  Supabase and the frontend enables auth. Leave them blank and the app keeps
  running on SQLite with auth as a safe no-op. **The app never fails when the
  keys are empty.**

```
full-stack-template/
├─ frontend/        Vite + React + TypeScript + shadcn/ui + TanStack Query
├─ backend/         Express + ts-node — serves /api AND the built frontend
├─ supabase/        Optional SQL schema (only needed on the Supabase driver)
├─ bychat.json      Platform manifest (how to run/build/serve this template)
└─ package.json     Root scripts (dev / build / start)
```

## Quick start

```bash
# Install deps for both workspaces (run once)
npm run install:all

# Copy env templates (everything is optional — defaults work)
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env

# Dev: Vite (:5173, HMR) + backend (:3001); /api is proxied to the backend.
npm run dev
# → open http://localhost:5173
```

For a production-style single-port run:

```bash
npm run build   # build frontend, then backend
npm start       # backend serves the built app + /api on PORT (default 3001)
# → open http://localhost:3001
```

## Enabling Supabase

1. Create a Supabase project.
2. Put the **public** keys in `frontend/.env`:
   `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
3. Put the keys in `backend/.env` (the **service-role** key is backend-only and
   must never reach the browser):
   `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
4. Apply [`supabase/schema.sql`](supabase/schema.sql) in your project.

The backend auto-detects the keys and switches its data driver to Supabase — no
code change. Confirm via the `driver` field at `GET /api/health`.

## Scripts (root)

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite + backend together (dev, two procs, single origin via proxy) |
| `npm run build` | Build frontend then backend |
| `npm start` | Run the backend only — serves the built app + API on one port |
| `npm run typecheck` | Type-check both |
| `npm run lint` | Lint both |

See [CLAUDE.md](CLAUDE.md) for architecture and conventions when extending this.
