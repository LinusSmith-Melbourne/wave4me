-- Surf session log + per-spot conditions alerts. Each user can only see and
-- change their own rows (row level security is the real security boundary).

create table if not exists public.surf_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  spot_name text not null check (char_length(spot_name) between 1 and 120),
  surfed_on date not null,
  rating smallint check (rating between 1 and 5),
  board text check (board is null or char_length(board) <= 60),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists surf_sessions_user_date_idx on public.surf_sessions (user_id, surfed_on desc);

create table if not exists public.surf_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  spot_name text not null check (char_length(spot_name) between 1 and 120),
  min_swell numeric(3,1) check (min_swell is null or (min_swell >= 0 and min_swell <= 15)),
  max_wind_kmh smallint check (max_wind_kmh is null or (max_wind_kmh >= 0 and max_wind_kmh <= 200)),
  offshore_only boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, spot_name)
);

alter table public.surf_sessions enable row level security;
alter table public.surf_alerts enable row level security;

drop policy if exists "own sessions select" on public.surf_sessions;
drop policy if exists "own sessions insert" on public.surf_sessions;
drop policy if exists "own sessions update" on public.surf_sessions;
drop policy if exists "own sessions delete" on public.surf_sessions;
create policy "own sessions select" on public.surf_sessions for select to authenticated using (auth.uid() = user_id);
create policy "own sessions insert" on public.surf_sessions for insert to authenticated with check (auth.uid() = user_id);
create policy "own sessions update" on public.surf_sessions for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own sessions delete" on public.surf_sessions for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "own alerts select" on public.surf_alerts;
drop policy if exists "own alerts insert" on public.surf_alerts;
drop policy if exists "own alerts update" on public.surf_alerts;
drop policy if exists "own alerts delete" on public.surf_alerts;
create policy "own alerts select" on public.surf_alerts for select to authenticated using (auth.uid() = user_id);
create policy "own alerts insert" on public.surf_alerts for insert to authenticated with check (auth.uid() = user_id);
create policy "own alerts update" on public.surf_alerts for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own alerts delete" on public.surf_alerts for delete to authenticated using (auth.uid() = user_id);

grant select, insert, update, delete on public.surf_sessions to authenticated;
grant select, insert, update, delete on public.surf_alerts to authenticated;
