-- Supabase initial migration for Remembr
-- Creates 'states' table to persist per-user AppState JSON

create table if not exists public.states (
  user_id uuid primary key,
  state jsonb not null,
  updated_at timestamptz default now()
);

-- Enable Row Level Security for better security (policies below)
alter table public.states enable row level security;

-- FIXED POLICIES: Removed ::text casting
create policy "Allow authenticated select own state" on public.states
  for select using (auth.role() = 'authenticated' and auth.uid() = user_id);

create policy "Allow authenticated insert own state" on public.states
  for insert with check (auth.role() = 'authenticated' and auth.uid() = user_id);

create policy "Allow authenticated update own state" on public.states
  for update using (auth.role() = 'authenticated' and auth.uid() = user_id)
  with check (auth.role() = 'authenticated' and auth.uid() = user_id);


-- Optional: Create a profiles table to store display metadata about users
create table if not exists public.profiles (
  id uuid references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz default now(),
  primary key (id)
);

alter table public.profiles enable row level security;

-- FIXED POLICIES: Removed ::text casting
create policy "Profiles: authenticated select own" on public.profiles
  for select using (auth.role() = 'authenticated' and auth.uid() = id);

create policy "Profiles: authenticated upsert own" on public.profiles
  for insert with check (auth.role() = 'authenticated' and auth.uid() = id);

create policy "Profiles: authenticated update own" on public.profiles
  for update using (auth.role() = 'authenticated' and auth.uid() = id)
  with check (auth.role() = 'authenticated' and auth.uid() = id);