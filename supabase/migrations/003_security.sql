-- Security hardening.
-- 1) Defence in depth: the public roles get no table rights at all on game rows,
--    and only SELECT on pings (Realtime). RLS already blocks them; this removes the grants too.
revoke all on table public.dx_games from anon, authenticated;
revoke all on table public.dx_game_pings from anon, authenticated;
grant select on table public.dx_game_pings to anon, authenticated;

-- 2) Rate limits: fixed-window counters, written only by the server (service role) through dx_hit.
create table if not exists public.dx_rate (
  key text primary key,
  count integer not null,
  reset_at timestamptz not null
);
alter table public.dx_rate enable row level security;
revoke all on table public.dx_rate from anon, authenticated;

create or replace function public.dx_hit(p_key text, p_max integer, p_window integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  c integer;
begin
  insert into public.dx_rate as r (key, count, reset_at)
  values (p_key, 1, now() + make_interval(secs => p_window))
  on conflict (key) do update set
    count = case when r.reset_at <= now() then 1 else r.count + 1 end,
    reset_at = case when r.reset_at <= now() then now() + make_interval(secs => p_window) else r.reset_at end
  returning count into c;
  -- Expired counters are dropped now and then.
  if random() < 0.01 then
    delete from public.dx_rate where reset_at < now() - interval '1 hour';
  end if;
  return c <= p_max;
end;
$$;
revoke all on function public.dx_hit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.dx_hit(text, integer, integer) to service_role;
