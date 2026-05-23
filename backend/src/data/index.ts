// Store factory + singleton accessor.
//
// Call initStore() once at startup (src/index.ts does this), then getStore()
// anywhere you need data. The driver is chosen from env (see src/env.ts):
// Supabase when its keys are present, SQLite otherwise — so the same code path
// upgrades to Supabase the moment the user fills in their keys.
import { env } from "../env.js";
import { createSqliteStore } from "./sqlite.js";
import { createSupabaseStore } from "./supabase.js";
import type { Store } from "./types.js";

let store: Store | null = null;

export async function initStore(): Promise<Store> {
  if (store) return store;

  if (env.dataDriver === "supabase") {
    // Guarded: only reachable when both keys exist (see env.dataDriver logic).
    store = createSupabaseStore(env.supabaseUrl, env.supabaseServiceRoleKey);
  } else {
    store = createSqliteStore(env.sqlitePath);
  }

  await store.init();
  console.log(`[data] store ready (driver=${store.driver})`);
  return store;
}

export function getStore(): Store {
  if (!store) {
    // initStore() must run before any request handler. If you see this, you
    // called getStore() before startup finished.
    throw new Error("Store not initialized — call initStore() at startup first.");
  }
  return store;
}

export type { Store } from "./types.js";
