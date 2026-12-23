// The signed-in player's own account and the public leaderboard.
import 'server-only';
import { accounts, type PastGame, type Profile } from './accounts';
import { ApiError } from './rows';
import { cleanText } from './security';

export const NAME_MIN = 2;
export const NAME_MAX = 20;
export const BOARD_SIZE = 100;

export interface Me {
  /** Null until the player chooses a nickname. */
  profile: { name: string; rating: number; games: number; wins: number } | null;
  /** Place on the leaderboard, null before the first ranked game. */
  place: number | null;
  history: PastGame[];
}
export interface BoardRow {
  place: number;
  name: string;
  rating: number;
  games: number;
  wins: number;
  me: boolean;
}
export interface Board {
  rows: BoardRow[];
  /** The caller's own row when it is below the shown part. */
  mine: BoardRow | null;
}

export async function myAccount(id: string): Promise<Me> {
  const p = await accounts().get(id);
  if (!p) return { profile: null, place: null, history: [] };
  const [place, history] = p.games ? await Promise.all([accounts().place(p), accounts().history(id, 10)]) : [null, []];
  return { profile: { name: p.name, rating: p.rating, games: p.games, wins: p.wins }, place, history };
}

export async function setNickname(id: string, value: unknown): Promise<Me> {
  const name = typeof value === 'string' ? cleanText(value, 60) : '';
  const length = Array.from(name).length;
  if (length < NAME_MIN || length > NAME_MAX) throw new ApiError(`Prezývka má mať ${NAME_MIN} až ${NAME_MAX} znakov`);
  // Letters, digits and simple punctuation: no emoji or look-alike symbols in the leaderboard.
  if (!/^[\p{Script=Latin}\p{Nd}][\p{Script=Latin}\p{M}\p{Nd} ._-]*$/u.test(name)) throw new ApiError('V prezývke použi iba písmená, číslice, medzery, bodku a pomlčku');
  if (!(await accounts().setName(id, name))) throw new ApiError('Túto prezývku už niekto má', 409);
  return myAccount(id);
}

const row = (p: Profile, place: number, me: boolean): BoardRow => ({ place, name: p.name, rating: p.rating, games: p.games, wins: p.wins, me });

export async function leaderboard(me: Profile | null): Promise<Board> {
  const top = await accounts().top(BOARD_SIZE);
  const rows = top.map((p) => row(p, 1 + top.filter((x) => x.rating > p.rating).length, p.id === me?.id));
  const below = me && me.games > 0 && !rows.some((r) => r.me);
  return { rows, mine: below ? row(me, await accounts().place(me), true) : null };
}
