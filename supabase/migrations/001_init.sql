-- Supabase initial migration for Remembr
-- Creates 'states' table to persist per-user AppState JSON

create table if not exists public.states (
  user_id text primary key,
  state jsonb not null,
  updated_at timestamptz default now()
);

-- Enable Row Level Security for better security (policies below)
alter table public.states enable row level security;

create policy "Allow authenticated select own state" on public.states
  for select using (auth.role() = 'authenticated' and auth.uid()::text = user_id);

create policy "Allow authenticated insert own state" on public.states
  for insert with check (auth.role() = 'authenticated' and auth.uid()::text = user_id);

create policy "Allow authenticated update own state" on public.states
  for update using (auth.role() = 'authenticated' and auth.uid()::text = user_id)
  with check (auth.role() = 'authenticated' and auth.uid()::text = user_id);

-- Create Remembr user metadata store used by local and Supabase-backed auth
create table if not exists public.users (
  id text primary key,
  email text not null unique,
  password text not null,
  caregiver_name text,
  patient_name text,
  home_address text,
  passcode text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.users enable row level security;

create policy "Users: authenticated select own" on public.users
  for select using (auth.role() = 'authenticated' and auth.uid()::text = id);

create policy "Users: authenticated insert own" on public.users
  for insert with check (auth.role() = 'authenticated' and auth.uid()::text = id);

create policy "Users: authenticated update own" on public.users
  for update using (auth.role() = 'authenticated' and auth.uid()::text = id)
  with check (auth.role() = 'authenticated' and auth.uid()::text = id);


-- Create a lightweight profile table for display metadata and compatibility
create table if not exists public.profiles (
  id text primary key,
  email text not null unique,
  caregiver_name text,
  patient_name text,
  home_address text,
  passcode text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

create policy "Profiles: authenticated select own" on public.profiles
  for select using (auth.role() = 'authenticated' and auth.uid()::text = id);

create policy "Profiles: authenticated upsert own" on public.profiles
  for insert with check (auth.role() = 'authenticated' and auth.uid()::text = id);

create policy "Profiles: authenticated update own" on public.profiles
  for update using (auth.role() = 'authenticated' and auth.uid()::text = id)
  with check (auth.role() = 'authenticated' and auth.uid()::text = id);