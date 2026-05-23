// Backend entry point — a small, secure-by-default Express server that hosts
// BOTH the API and the built frontend on a SINGLE port.
//
// One origin, one process:
//   • /api/*            → JSON API routes (see src/routes/).
//   • everything else   → the built frontend (../frontend/dist), with SPA
//                         fallback so client-side routes deep-link correctly.
// In dev you typically run Vite (:5173) which proxies /api here; in prod you
// `npm run build` the frontend and run ONLY this server — it serves it all.
//
// Boots with ZERO configuration: SQLite store, Supabase wired in but dormant
// until its keys are present. See src/env.ts for the driver logic.
//
// Security defaults already applied here (keep them when you add routes):
//   • helmet()           — sensible security headers.
//   • express.json limit — caps body size to blunt trivial payload-DoS.
//   • central error handler — never leaks stack traces to clients.
// When you add user-specific data, gate it with requireUser() (src/lib/auth.ts)
// and, on Supabase, enforce Row Level Security in the database too.
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { env } from "./env.js";
import { initStore } from "./data/index.js";
import { healthRouter } from "./routes/health.js";
import { itemsRouter } from "./routes/items.js";

// Resolve ../frontend/dist relative to this file (works from src/ in dev via tsx
// and from dist/ in prod, since both are one level under the backend root).
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIST = path.resolve(__dirname, "../../frontend/dist");

async function main() {
  // Initialize the data layer before we accept any traffic.
  await initStore();

  const app = express();

  // helmet with CSP relaxed enough for a Vite-built SPA's inline bootstrap.
  // Tighten this once the app's asset/script origins are known.
  app.use(
    helmet({
      contentSecurityPolicy: false,
    })
  );
  app.use(express.json({ limit: "1mb" }));

  // ── API ────────────────────────────────────────────────────────────────────
  // Same-origin with the frontend, so no CORS is needed. All API routes live
  // under /api so they never collide with the SPA's client-side routes.
  app.use("/api", healthRouter);
  app.use("/api", itemsRouter);
  app.use("/api", (_req, res) => res.status(404).json({ message: "not found" }));

  // ── Static frontend + SPA fallback ──────────────────────────────────────────
  // Present only after `npm run build` (frontend/dist). In pure-dev (Vite),
  // dist may be absent — that's fine, you reach the app via Vite on :5173.
  if (existsSync(FRONTEND_DIST)) {
    app.use(express.static(FRONTEND_DIST));
    // Any non-/api GET falls through to index.html so client-side routing works.
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(FRONTEND_DIST, "index.html"));
    });
  } else {
    app.get("/", (_req, res) =>
      res
        .status(200)
        .type("text/plain")
        .send(
          "Backend up. Frontend not built — run `npm run build` (or use Vite on :5173 in dev)."
        )
    );
  }

  // Central error handler — log the detail server-side, return a generic message.
  // (Express identifies error handlers by their 4-arg signature, so _next must
  // stay even though it's unused.)
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error("[error]", err);
    res.status(500).json({ message: "internal server error" });
  });

  app.listen(env.port, () => {
    console.log(
      `[backend] listening on http://localhost:${env.port} (driver=${env.dataDriver})`
    );
  });
}

main().catch((err) => {
  console.error("[backend] fatal startup error", err);
  process.exit(1);
});
