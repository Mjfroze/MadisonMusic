-- User accounts: each logged-in user's profile and My Music favorites.
-- Run this once in the Supabase SQL Editor.
--
-- One row per account (user_id is the Supabase Auth user's id).
--   profile   - username, bio, photo, band/venue they're in or run, Big Two, favorite colors, contacts
--               (the same shape as EMPTY_PROFILE in src/context/DataProvider.jsx)
--   favorites - My Music hearts: { "band": [ids], "venue": [ids], "show": [ids] }, or null
--               until the first heart is tapped
-- Accessibility settings (dark mode, reduce motion) are NOT stored here: they stay on each device.
create table if not exists public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  profile    jsonb not null default '{}'::jsonb,
  favorites  jsonb,
  updated_at timestamptz not null default now()
);

-- Row Level Security: a user can only see and change their OWN row.
alter table public.profiles enable row level security;

drop policy if exists "Users read their own profile" on public.profiles;
create policy "Users read their own profile" on public.profiles
  for select to authenticated using (auth.uid() = user_id);

drop policy if exists "Users create their own profile" on public.profiles;
create policy "Users create their own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "Users update their own profile" on public.profiles;
create policy "Users update their own profile" on public.profiles
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Tells Supabase's API about the change right away (fixes "schema cache" errors).
notify pgrst, 'reload schema';
