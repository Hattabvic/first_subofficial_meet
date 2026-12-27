-- Run this SQL once inside Supabase Dashboard -> SQL Editor
-- to enable live cloud sync and remote Army messages!

create table if not exists public.journey_state (
  id text primary key,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.army_messages (
  id text primary key,
  title text not null,
  body text not null,
  mood text default 'من القلب 💌',
  unlock_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  is_scheduled boolean not null default false,
  sender text not null default 'army',
  reply_to text,
  is_read boolean not null default false,
  read_at timestamptz
);

create table if not exists public.daily_routine (
  date date primary key,
  fajr boolean not null default false,
  wird boolean not null default false,
  arrived_safe boolean not null default false,
  submitted_at timestamptz,
  updated_at timestamptz not null default now()
);

alter table public.daily_routine
  add column if not exists submitted_at timestamptz;

create table if not exists public.quick_moods (
  id uuid primary key default gen_random_uuid(),
  mood_key text not null,
  mood_label text not null,
  created_at timestamptz not null default now()
);

alter table public.army_messages
  add column if not exists sender text not null default 'army',
  add column if not exists reply_to text,
  add column if not exists is_read boolean not null default false,
  add column if not exists read_at timestamptz;

grant select, insert, update, delete on public.journey_state to anon, authenticated;
grant select, insert, update, delete on public.army_messages to anon, authenticated;
grant select, insert, update, delete on public.daily_routine to anon, authenticated;
grant select, insert on public.quick_moods to anon, authenticated;

-- Enable Row Level Security with public read/write policies for this private app
alter table public.journey_state enable row level security;
alter table public.army_messages enable row level security;
alter table public.daily_routine enable row level security;
alter table public.quick_moods enable row level security;

create policy "Public access journey_state"
  on public.journey_state for all
  to anon, authenticated
  using (true) with check (true);

create policy "Public access army_messages"
  on public.army_messages for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists "Public access daily_routine" on public.daily_routine;
create policy "Public access daily_routine"
  on public.daily_routine for all
  to anon, authenticated
  using (true) with check (true);

drop policy if exists "Public read quick_moods" on public.quick_moods;
create policy "Public read quick_moods"
  on public.quick_moods for select
  to anon, authenticated
  using (true);

drop policy if exists "Public insert quick_moods" on public.quick_moods;
create policy "Public insert quick_moods"
  on public.quick_moods for insert
  to anon, authenticated
  with check (true);
