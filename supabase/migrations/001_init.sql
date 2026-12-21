-- Democratix: game rows are server-only (service role). Clients only read
-- game_pings via Realtime to know when to refetch their own view.

create table if not exists public.dx_games (
  code text primary key,
  version integer not null default 0,
  lobby jsonb not null,
  tokens jsonb not null default '{}'::jsonb,
  state jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.dx_games enable row level security;
-- no policies: only the service role can read/write.

create table if not exists public.dx_game_pings (
  code text primary key,
  version integer not null default 0
);
alter table public.dx_game_pings enable row level security;
create policy "pings are public" on public.dx_game_pings for select using (true);

alter publication supabase_realtime add table public.dx_game_pings;
