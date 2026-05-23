// OPTIONAL auth helper.
//
// The frontend forwards the signed-in user's Supabase access token as
// `Authorization: Bearer <jwt>` (see frontend/src/lib/api.ts). This helper turns
// that header into a verified user — but ONLY when Supabase is configured. With
// no Supabase keys the app has no auth provider yet, so requireUser() returns
// null and routes should treat the request as anonymous rather than failing.
//
// HOW to gate a route (Claude): call `const user = await requireUser(req)`. If
// you need a route to be private, return 401 when `user` is null AND
// env.supabaseConfigured is true. Don't hard-401 when Supabase is unconfigured —
// that would break the zero-config default experience.
import type { Request } from "express";
import { createClient } from "@supabase/supabase-js";
import { env } from "../env.js";

export interface AuthUser {
  id: string;
  email: string | null;
}

// Lazily created anon client used only to verify JWTs. Null until configured.
const verifier =
  env.supabaseConfigured && env.supabaseAnonKey
    ? createClient(env.supabaseUrl, env.supabaseAnonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })
    : null;

export async function requireUser(req: Request): Promise<AuthUser | null> {
  if (!verifier) return null; // auth not configured → anonymous
  const header = req.header("authorization");
  const token = header?.replace(/^Bearer\s+/i, "").trim();
  if (!token) return null;

  const { data, error } = await verifier.auth.getUser(token);
  if (error || !data.user) return null;
  return { id: data.user.id, email: data.user.email ?? null };
}
