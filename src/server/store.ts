// Game persistence: Supabase when configured, in-memory otherwise (local dev).
import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { GameState } from '@/engine/state';

export interface LobbyPlayer {
  id: string;
  name: string;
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
}

export interface Store {
  get(code: string): Promise<GameRow | null>;
  create(row: GameRow): Promise<boolean>;
  /** Optimistic write: succeeds only if stored version === row.version - 1. */
  update(row: GameRow): Promise<boolean>;
}

class MemoryStore implements Store {
  rows = new Map<string, GameRow>();
  async get(code: string) {
    const r = this.rows.get(code);
    return r ? structuredClone(r) : null;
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
  async get(code: string) {
    const { data, error } = await this.db.from('dx_games').select('code,version,lobby,tokens,state').eq('code', code).maybeSingle();
    if (error) throw error;
    return (data as GameRow | null) ?? null;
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
      .update({ version: row.version, lobby: row.lobby, tokens: row.tokens, state: row.state, updated_at: new Date().toISOString() })
      .eq('code', row.code)
      .eq('version', row.version - 1)
      .select('code');
    if (error) throw error;
    if (!data?.length) return false;
    await this.ping(row);
    return true;
  }
  private async ping(row: GameRow) {
    const { error } = await this.db.from('dx_game_pings').upsert({ code: row.code, version: row.version });
    if (error) console.error('ping failed', error);
  }
}

const g = globalThis as unknown as { __dxStore?: Store };

export function store(): Store {
  if (!g.__dxStore) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    g.__dxStore =
      url && key ? new SupabaseStore(createClient(url, key, { auth: { persistSession: false } })) : new MemoryStore();
  }
  return g.__dxStore;
}
