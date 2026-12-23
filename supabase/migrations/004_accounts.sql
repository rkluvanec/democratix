-- Accounts (Supabase Auth), ranked games and the leaderboard.
-- Everything here is server-only: the public roles have no rights, the API returns what players may see.

-- 1) A player's public profile. The nickname is chosen by the player; no e-mail or real name is copied here.
create table if not exists public.dx_profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 2 and 20),
  -- Lower-cased nickname: unique regardless of letter case.
  name_key text not null unique,
  rating integer not null default 1000,
  games integer not null default 0,
  wins integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists dx_profiles_rank on public.dx_profiles (rating desc, games desc, id) where games > 0;

-- 2) Finished ranked games. A deleted account leaves only an anonymous line in the games of the others.
create table if not exists public.dx_matches (
  id uuid primary key,
  code text not null
);
create table if not exists public.dx_results (
  match_id uuid not null references public.dx_matches (id) on delete cascade,
  seat text not null,
  user_id uuid references public.dx_profiles (id) on delete set null,
  place smallint not null,
  points integer not null,
  delta integer not null,
  rating integer not null,
  at timestamptz not null default now(),
  primary key (match_id, seat)
);
create index if not exists dx_results_user on public.dx_results (user_id, at desc);

alter table public.dx_profiles enable row level security;
alter table public.dx_matches enable row level security;
alter table public.dx_results enable row level security;
revoke all on table public.dx_profiles, public.dx_matches, public.dx_results from anon, authenticated;

-- 3) Ranked part of a game row: { match, users: { seat: account }, ratings, result }; null = friendly game.
alter table public.dx_games add column if not exists ranked jsonb;

-- 4) Books a finished game exactly once, however many requests report it, and returns the booked lines.
create or replace function public.dx_finish_match(p_id uuid, p_code text, p_results jsonb)
returns table (seat text, delta integer, rating integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  r record;
  after_game integer;
begin
  insert into public.dx_matches (id, code) values (p_id, p_code) on conflict (id) do nothing;
  if found then
    -- Always in the same order, so that two games with the same players cannot block each other.
    for r in
      select x.seat, x.user_id, x.place, x.points, x.delta, x.won, x.rating
      from jsonb_to_recordset(p_results)
        as x (seat text, user_id uuid, place smallint, points integer, delta integer, won boolean, rating integer)
      order by x.user_id, x.seat
    loop
      update public.dx_profiles as p
      set rating = p.rating + r.delta, games = p.games + 1, wins = p.wins + (case when r.won then 1 else 0 end)
      where p.id = r.user_id
      returning p.rating into after_game;
      insert into public.dx_results (match_id, seat, user_id, place, points, delta, rating)
      values (
        p_id, r.seat, case when found then r.user_id end, r.place, r.points, r.delta,
        coalesce(after_game, r.rating + r.delta)
      );
      after_game := null;
    end loop;
  end if;
  return query select t.seat, t.delta, t.rating from public.dx_results as t where t.match_id = p_id;
end;
$$;
revoke all on function public.dx_finish_match(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.dx_finish_match(uuid, text, jsonb) to service_role;
