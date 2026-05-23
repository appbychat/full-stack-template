// Central, typed view of process.env. Loaded once at startup.
//
// DESIGN RULE for this template: nothing here is required. Every value has a
// safe default so `node dist/index.js` / `npm run dev` works with an empty .env.
// When you (Claude) add a new integration, give it a default that keeps the app
// running when the secret is absent — don't `throw` on missing env.
import "dotenv/config";

function bool(v: string | undefined, fallback: boolean): boolean {
  if (v === undefined || v === "") return fallback;
  return v === "true" || v === "1";
}

const supabaseUrl = process.env.SUPABASE_URL ?? "";
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";

// Auto-detect the data driver: explicit DATA_DRIVER wins; otherwise use Supabase
// only when we actually have credentials for it, else fall back to SQLite. This
// is what makes "works by default, upgrades when keys are filled in" true.
const explicitDriver = (process.env.DATA_DRIVER ?? "").toLowerCase();
const dataDriver: "sqlite" | "supabase" =
  explicitDriver === "supabase"
    ? "supabase"
    : explicitDriver === "sqlite"
      ? "sqlite"
      : supabaseUrl && supabaseServiceRoleKey
        ? "supabase"
        : "sqlite";

export const env = {
  port: Number(process.env.PORT ?? 3001),

  dataDriver,
  sqlitePath: process.env.SQLITE_PATH ?? "./data/app.db",

  supabaseUrl,
  supabaseAnonKey: process.env.SUPABASE_ANON_KEY ?? "",
  supabaseServiceRoleKey,
  // True when the backend has enough to talk to Supabase. Guard every Supabase
  // call with this so an unconfigured deploy never throws.
  supabaseConfigured: Boolean(supabaseUrl && supabaseServiceRoleKey),

  isProd: bool(process.env.NODE_ENV === "production" ? "true" : "", false),
} as const;
