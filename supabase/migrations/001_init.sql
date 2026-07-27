-- Supabase initial migration for Remembr
-- Supabase Auth native — user identities live in auth.users, metadata in profiles

-- Per-user app state (reminders, contacts, settings, etc.)
create table if not exists public.states (
  user_id text primary key,
  state jsonb not null,
  updated_at timestamptz default now()
);

alter table public.states enable row level security;

create policy "Allow authenticated select own state" on public.states
  for select using (auth.role() = 'authenticated' and auth.uid()::text = user_id);

create policy "Allow authenticated insert own state" on public.states
  for insert with check (auth.role() = 'authenticated' and auth.uid()::text = user_id);

create policy "Allow authenticated update own state" on public.states
  for update using (auth.role() = 'authenticated' and auth.uid()::text = user_id)
  with check (auth.role() = 'authenticated' and auth.uid()::text = user_id);

-- User profile metadata (display info, preferences, passcode)
-- Linked to auth.users via id; email is stored here for upsert conflict resolution
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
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
  for select using (auth.role() = 'authenticated' and auth.uid() = id);

create policy "Profiles: authenticated upsert own" on public.profiles
  for insert with check (auth.role() = 'authenticated' and auth.uid() = id);

create policy "Profiles: authenticated update own" on public.profiles
  for update using (auth.role() = 'authenticated' and auth.uid() = id)
  with check (auth.role() = 'authenticated' and auth.uid() = id);

-- Auto-update updated_at on profile changes
create or replace function public.handle_profile_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on public.profiles
  for each row
  execute function public.handle_profile_updated_at();
