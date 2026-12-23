// Game persistence: Supabase when configured, in-memory otherwise (local dev).
import 'server-only';
import { createHmac } from 'node:crypto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { GameState } from '@/engine/state';

export type BotLevel = 'easy' | 'medium' | 'hard';

/**
 * Key of a game's row in the public dx_game_pings table. Pings are readable by anyone (Realtime),
 * so they carry a keyed hash instead of the game code: listing them reveals no codes to join.
 */
export function pingKey(code: string): string {
  const secret = process.env.DX_PING_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? 'local-dev';
  return createHmac('sha256', secret).update(code).digest('hex').slice(0, 32);
}

export interface LobbyPlayer {
  id: string;
  name: string;
  /** Set for AI players. */
  bot?: BotLevel;
}

export interface ChatMessage {
  id: number;
  at: number;
  /** Player id, or null for system messages. */
  from: string | null;
  name: string;
  bot: boolean;
  text: string;
}

/** What an AI player remembers between decisions. */
export interface BotMemory {
  /** Scratchpad the bot rewrites itself: plan, deals, trust. */
  notes: string;
  /** Last decisions (short labels). */
  history: string[];
  /** Highest chat message id the bot has read. */
  chatSeen: number;
  lastSpokeAt: number;
  spoke: number;
  /** LLM calls made in this game. */
  calls: number;
  /** Government year in which the bot was last asked about helping others. */
  helpYear?: number;
}
export interface Lobby {
  host: string;
  players: LobbyPlayer[];
}
export interface GameRow {
  code: string;
  version: number;
  lobby: Lobby;
  /** playerId -> sha256(token) */
  tokens: Record<string, string>;
  state: GameState | null;
  chat: ChatMessage[];
  bots: Record<string, BotMemory>;
  /** Ranked game (accounts only, changes ELO); null for a friendly one. */
  ranked: Ranked | null;
}

export interface Ranked {
  /** Id under which the running game will be booked; null in the lobby. */
  match: string | null;
  /** playerId -> account id. Never sent to clients. */
  users: Record<string, string>;
  /** playerId -> rating shown in the lobby. */
  ratings: Record<string, number>;
  /** playerId -> change after the game has been booked. */
  result: Record<string, { delta: number; rating: number }> | null;
}

export interface Store {
  get(code: string): Promise<GameRow | null>;
  create(row: GameRow): Promise<boolean>;
  /** Optimistic write: succeeds only if stored version === row.version - 1. */
  update(row: GameRow): Promise<boolean>;
  /** Exclusive lease for running AI players of a game (epoch ms). */
  lockBots(code: string, until: number, now: number): Promise<boolean>;
  unlockBots(code: string): Promise<void>;
  /** Counts one use of `key` in a fixed window; false once more than `max` uses happened in it. */
  hit(key: string, max: number, windowSec: number): Promise<boolean>;
}

/** Fill fields missing in rows created before they existed. */
export function normalize(row: GameRow | null): GameRow | null {
  if (!row) return null;
  row.chat ??= [];
  row.bots ??= {};
  row.ranked ??= null;
  return row;
}

class MemoryStore implements Store {
  rows = new Map<string, GameRow>();
  locks = new Map<string, number>();
  hits = new Map<string, { count: number; reset: number }>();
  async hit(key: string, max: number, windowSec: number) {
    const now = Date.now();
    const h = this.hits.get(key);
    if (!h || h.reset <= now) {
      this.hits.set(key, { count: 1, reset: now + windowSec * 1000 });
      return max >= 1;
    }
    h.count++;
    return h.count <= max;
  }
  async get(code: string) {
    const r = this.rows.get(code);
    return normalize(r ? structuredClone(r) : null);
  }
  async lockBots(code: string, until: number, now: number) {
    if ((this.locks.get(code) ?? 0) > now) return false;
    this.locks.set(code, until);
    return true;
  }
  async unlockBots(code: string) {
    this.locks.delete(code);
  }
  async create(row: GameRow) {
    if (this.rows.has(row.code)) return false;
    this.rows.set(row.code, structuredClone(row));
    return true;
  }
  async update(row: GameRow) {
    const cur = this.rows.get(row.code);
    if (!cur || cur.version !== row.version - 1) return false;
    this.rows.set(row.code, structuredClone(row));
    return true;
  }
}

class SupabaseStore implements Store {
  constructor(private db: SupabaseClient) {}
  private hitWarned = false;
  async hit(key: string, max: number, windowSec: number) {
    const { data, error } = await this.db.rpc('dx_hit', { p_key: key, p_max: max, p_window: windowSec });
    if (error) {
      // Fail open (e.g. migration 003 not applied yet), but say so once per instance.
      if (!this.hitWarned) console.error('rate limit unavailable', error.message);
      this.hitWarned = true;
      return true;
    }
    return data !== false;
  }
  async get(code: string) {
    const { data, error } = await this.db
      .from('dx_games')
      .select('code,version,lobby,tokens,state,chat,bots,ranked')
      .eq('code', code)
      .maybeSingle();
    if (error) throw error;
    return normalize((data as GameRow | null) ?? null);
  }
  async lockBots(code: string, until: number, now: number) {
    const { data, error } = await this.db
      .from('dx_games')
      .update({ bot_lock: until })
      .eq('code', code)
      .or(`bot_lock.is.null,bot_lock.lt.${now}`)
      .select('code');
    if (error) throw error;
    return !!data?.length;
  }
  async unlockBots(code: string) {
    const { error } = await this.db.from('dx_games').update({ bot_lock: null }).eq('code', code);
    if (error) console.error('unlock failed', error);
  }
  async create(row: GameRow) {
    const { error } = await this.db.from('dx_games').insert(row);
    if (error) {
      if (error.code === '23505') return false;
      throw error;
    }
    await this.ping(row);
    return true;
  }
  async update(row: GameRow) {
    const { data, error } = await this.db
      .from('dx_games')
      .update({
        version: row.version,
        lobby: row.lobby,
        tokens: row.tokens,
        state: row.state,
        chat: row.chat,
        bots: row.bots,
        ranked: row.ranked,
        updated_at: new Date().toISOString(),
      })
      .eq('code', row.code)
      .eq('version', row.version - 1)
      .select('code');
    if (error) throw error;
    if (!data?.length) return false;
    await this.ping(row);
    return true;
  }
  private async ping(row: GameRow) {
    const { error } = await this.db.from('dx_game_pings').upsert({ code: pingKey(row.code), version: row.version });
    if (error) console.error('ping failed', error);
  }
}

const g = globalThis as unknown as { __dxStore?: Store; __dxDb?: SupabaseClient | null };

/** Server-side database client with full rights, or null without Supabase (local dev). */
export function database(): SupabaseClient | null {
  if (g.__dxDb === undefined) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    g.__dxDb = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  }
  return g.__dxDb;
}

export function store(): Store {
  if (!g.__dxStore) {
    const db = database();
    g.__dxStore = db ? new SupabaseStore(db) : new MemoryStore();
  }
  return g.__dxStore;
}
