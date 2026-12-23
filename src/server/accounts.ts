// Profiles, ranked results and the leaderboard: Supabase when configured, in-memory otherwise (local dev).
import 'server-only';
import { START_RATING } from './elo';
import { ApiError } from './rows';
import { database } from './store';

export interface Profile {
  id: string;
  name: string;
  rating: number;
  games: number;
  wins: number;
}

export interface ResultLine {
  seat: string;
  user_id: string | null;
  place: number;
  points: number;
  delta: number;
  won: boolean;
  /** Rating before the game, used when the account no longer exists. */
  rating: number;
}
export interface BookedLine {
  seat: string;
  delta: number;
  rating: number;
}
export interface PastGame {
  at: string;
  place: number;
  points: number;
  delta: number;
}

export interface Accounts {
  get(id: string): Promise<Profile | null>;
  many(ids: string[]): Promise<Profile[]>;
  /** Creates the profile or renames it; null when somebody else has the nickname. */
  setName(id: string, name: string): Promise<Profile | null>;
  /** Books a game once; repeated calls return the lines booked the first time. */
  finish(match: string, code: string, lines: ResultLine[]): Promise<BookedLine[]>;
  /** Best players with at least one ranked game. */
  top(limit: number): Promise<Profile[]>;
  /** Place on the leaderboard (equal ratings share it). */
  place(p: Profile): Promise<number>;
  history(id: string, limit: number): Promise<PastGame[]>;
  /** Deletes the account with its sign-in. */
  remove(id: string): Promise<void>;
}

export const nameKey = (name: string) => name.toLocaleLowerCase('sk');
const COLUMNS = 'id,name,rating,games,wins';

class MemoryAccounts implements Accounts {
  profiles = new Map<string, Profile>();
  matches = new Map<string, { at: string; lines: (ResultLine & { after: number })[] }>();
  async get(id: string) {
    const p = this.profiles.get(id);
    return p ? { ...p } : null;
  }
  async many(ids: string[]) {
    return ids.flatMap((id) => this.profiles.get(id) ?? []).map((p) => ({ ...p }));
  }
  async setName(id: string, name: string) {
    for (const p of this.profiles.values()) if (p.id !== id && nameKey(p.name) === nameKey(name)) return null;
    const p = this.profiles.get(id) ?? { id, name, rating: START_RATING, games: 0, wins: 0 };
    p.name = name;
    this.profiles.set(id, p);
    return { ...p };
  }
  async finish(match: string, _code: string, lines: ResultLine[]) {
    if (!this.matches.has(match)) {
      const booked = lines.map((l) => {
        const p = l.user_id ? this.profiles.get(l.user_id) : undefined;
        if (p) {
          p.rating += l.delta;
          p.games++;
          if (l.won) p.wins++;
        }
        return { ...l, after: p?.rating ?? l.rating + l.delta };
      });
      this.matches.set(match, { at: new Date().toISOString(), lines: booked });
    }
    return this.matches.get(match)!.lines.map((l) => ({ seat: l.seat, delta: l.delta, rating: l.after }));
  }
  private ranked = () => [...this.profiles.values()].filter((p) => p.games > 0);
  async top(limit: number) {
    return this.ranked()
      .sort((a, b) => b.rating - a.rating || b.games - a.games)
      .slice(0, limit)
      .map((p) => ({ ...p }));
  }
  async place(p: Profile) {
    return 1 + this.ranked().filter((x) => x.rating > p.rating).length;
  }
  async history(id: string, limit: number) {
    return [...this.matches.values()]
      .reverse()
      .flatMap((m) => m.lines.filter((l) => l.user_id === id).map(({ place, points, delta }) => ({ at: m.at, place, points, delta })))
      .slice(0, limit);
  }
  async remove(id: string) {
    this.profiles.delete(id);
  }
}

type Db = NonNullable<ReturnType<typeof database>>;

class SupabaseAccounts implements Accounts {
  constructor(private db: Db) {}
  async get(id: string) {
    const { data, error } = await this.db.from('dx_profiles').select(COLUMNS).eq('id', id).maybeSingle();
    if (error) throw error;
    return data as Profile | null;
  }
  async many(ids: string[]) {
    if (!ids.length) return [];
    const { data, error } = await this.db.from('dx_profiles').select(COLUMNS).in('id', ids);
    if (error) throw error;
    return data as Profile[];
  }
  async setName(id: string, name: string) {
    const { data, error } = await this.db
      .from('dx_profiles')
      .upsert({ id, name, name_key: nameKey(name) }, { onConflict: 'id' })
      .select(COLUMNS)
      .single();
    if (error?.code === '23505') return null;
    // The token outlives a deleted account for a while.
    if (error?.code === '23503') throw new ApiError('Tento účet už neexistuje', 401);
    if (error) throw error;
    return data as Profile;
  }
  async finish(match: string, code: string, lines: ResultLine[]) {
    const { data, error } = await this.db.rpc('dx_finish_match', { p_id: match, p_code: code, p_results: lines });
    if (error) throw error;
    return data as BookedLine[];
  }
  async top(limit: number) {
    const { data, error } = await this.db
      .from('dx_profiles')
      .select(COLUMNS)
      .gt('games', 0)
      .order('rating', { ascending: false })
      .order('games', { ascending: false })
      .order('id')
      .limit(limit);
    if (error) throw error;
    return data as Profile[];
  }
  async place(p: Profile) {
    const { count, error } = await this.db
      .from('dx_profiles')
      .select('id', { count: 'exact', head: true })
      .gt('games', 0)
      .gt('rating', p.rating);
    if (error) throw error;
    return 1 + (count ?? 0);
  }
  async history(id: string, limit: number) {
    const { data, error } = await this.db
      .from('dx_results')
      .select('at,place,points,delta')
      .eq('user_id', id)
      .order('at', { ascending: false })
      .limit(limit);
    if (error) throw error;
    return data as PastGame[];
  }
  async remove(id: string) {
    const { error } = await this.db.auth.admin.deleteUser(id);
    if (error) throw error;
  }
}

const g = globalThis as unknown as { __dxAccounts?: Accounts };

export function accounts(): Accounts {
  if (!g.__dxAccounts) {
    const db = database();
    g.__dxAccounts = db ? new SupabaseAccounts(db) : new MemoryAccounts();
  }
  return g.__dxAccounts;
}
