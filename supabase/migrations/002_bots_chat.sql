-- AI players and in-room chat: stored with the game row (service role only).
alter table public.dx_games add column if not exists chat jsonb not null default '[]'::jsonb;
alter table public.dx_games add column if not exists bots jsonb not null default '{}'::jsonb;
-- Lease (epoch ms) so that only one server invocation runs a game's AI players at a time.
alter table public.dx_games add column if not exists bot_lock bigint;
