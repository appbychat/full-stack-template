// Supabase-backed Store. Used ONLY when Supabase is configured (env.dataDriver
// === "supabase"). It talks to Postgres through the service-role client, so it
// runs server-side and bypasses RLS — keep this code on the backend only.
//
// To use this driver, fill in SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY in .env
// and create the matching table (see supabase/schema.sql in the repo root). The
// app falls back to SQLite automatically when those keys are absent, so nothing
// here ever runs in an unconfigured deploy.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Item, NewItem, Store } from "./types.js";

export function createSupabaseStore(url: string, serviceRoleKey: string): Store {
  const sb: SupabaseClient = createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  return {
    driver: "supabase",

    async init() {
      // We do NOT create tables from the app with Supabase — schema lives in
      // migrations / the SQL editor (see supabase/schema.sql). Here we just do a
      // cheap probe so a misconfigured table surfaces a clear log at boot
      // instead of a confusing 500 on the first request.
      const { error } = await sb.from("items").select("id").limit(1);
      if (error) {
        console.warn(
          `[data:supabase] could not read "items" (${error.message}). ` +
            `Apply supabase/schema.sql in your Supabase project.`
        );
      }
    },

    async listItems(): Promise<Item[]> {
      const { data, error } = await sb
        .from("items")
        .select("id, title, done, created_at")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as Item[];
    },

    async createItem(input: NewItem): Promise<Item> {
      const { data, error } = await sb
        .from("items")
        .insert({ title: input.title, done: input.done ?? false })
        .select("id, title, done, created_at")
        .single();
      if (error) throw new Error(error.message);
      return data as Item;
    },

    async toggleItem(id: string): Promise<Item | null> {
      const { data: current, error: readErr } = await sb
        .from("items")
        .select("done")
        .eq("id", id)
        .maybeSingle();
      if (readErr) throw new Error(readErr.message);
      if (!current) return null;
      const { data, error } = await sb
        .from("items")
        .update({ done: !current.done })
        .eq("id", id)
        .select("id, title, done, created_at")
        .single();
      if (error) throw new Error(error.message);
      return data as Item;
    },

    async deleteItem(id: string): Promise<boolean> {
      const { error, count } = await sb
        .from("items")
        .delete({ count: "exact" })
        .eq("id", id);
      if (error) throw new Error(error.message);
      return (count ?? 0) > 0;
    },
  };
}
