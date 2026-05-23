-- ─────────────────────────────────────────────────────────────────────────────
-- OPTIONAL Supabase schema for this template.
--
-- You only need this if you switch the backend onto Supabase (fill in the
-- SUPABASE_* keys in backend/.env). With the default SQLite driver the table is
-- created automatically and this file is unused.
--
-- Apply it from the Supabase dashboard SQL editor, or `supabase db push` if you
-- use the Supabase CLI. It mirrors the `items` table the SQLite driver creates.
-- ─────────────────────────────────────────────────────────────────────────────

create table if not exists public.items (
  id         uuid primary key default gen_random_uuid(),
  title      text not null,
  done       boolean not null default false,
  created_at timestamptz not null default now(),
  -- Add `owner_id uuid references auth.users(id)` when you make items
  -- per-user, then scope the RLS policies below to `auth.uid() = owner_id`.
  owner_id   uuid
);

-- SECURITY: turn on Row Level Security. The backend uses the service-role key,
-- which BYPASSES RLS — so the API can always read/write. RLS here protects you
-- if the table is ever queried with the anon key (e.g. directly from the
-- browser). Lock these down before going to production with real user data.
alter table public.items enable row level security;

-- Permissive starter policies (anon can do everything). REPLACE these with
-- owner-scoped policies once you add auth + owner_id, e.g.:
--   using (auth.uid() = owner_id) with check (auth.uid() = owner_id)
drop policy if exists "items_anon_all" on public.items;
create policy "items_anon_all" on public.items
  for all to anon, authenticated
  using (true)
  with check (true);
