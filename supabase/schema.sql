-- Run this once in the Supabase SQL Editor for your project.

create extension if not exists pgcrypto;

create table if not exists public.locations (
  id uuid primary key default gen_random_uuid(),
  latitude double precision not null,
  longitude double precision not null,
  accuracy_meters double precision,
  maps_url text not null,
  captured_at timestamptz not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists locations_created_at_idx on public.locations (created_at desc);

-- Lock the table down, then open only the two narrow doors the app needs.
alter table public.locations enable row level security;

-- The public user page calls /api/location, a server route that uses the
-- service-role key, so it already bypasses RLS. We do NOT add an "anon insert"
-- policy here, which means no direct client-side insert is possible at all —
-- only our trusted server route can write rows.

-- Only signed-in engineers (Supabase Auth users) can read the rows that
-- populate the dashboard.
create policy "Authenticated engineers can read locations"
  on public.locations
  for select
  to authenticated
  using (true);

-- Enable Realtime on this table so the dashboard gets new rows instantly.
-- (Supabase Dashboard → Database → Replication → supabase_realtime → toggle "locations" on,
-- or run the line below.)
alter publication supabase_realtime add table public.locations;
