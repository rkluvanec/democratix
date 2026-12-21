// Lobby + game service used by API routes.
import 'server-only';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import { apply, createGame, GameError, tick, type Action } from '@/engine/engine';
import { viewFor, type PlayerView } from '@/engine/view';
import { store, type GameRow } from './store';

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 5 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
const newId = () => randomBytes(8).toString('hex');
const hash = (t: string) => createHash('sha256').update(t).digest('hex');

function cleanName(name: unknown): string {
  const n = String(name ?? '').trim().slice(0, 24);
  if (!n) throw new ApiError('Zadaj meno');
  return n;
}

export interface Session {
  code: string;
  playerId: string;
  token: string;
}

export async function createLobby(name: unknown): Promise<Session> {
  const nm = cleanName(name);
  for (let i = 0; i < 10; i++) {
    const code = newCode();
    const playerId = newId();
    const token = randomBytes(24).toString('base64url');
    const ok = await store().create({
      code,
      version: 0,
      lobby: { host: playerId, players: [{ id: playerId, name: nm }] },
      tokens: { [playerId]: hash(token) },
      state: null,
    });
    if (ok) return { code, playerId, token };
  }
  throw new ApiError('Nepodarilo sa vytvoriť hru', 500);
}

async function load(code: string): Promise<GameRow> {
  const row = await store().get(String(code).toUpperCase());
  if (!row) throw new ApiError('Hra s týmto kódom neexistuje', 404);
  return row;
}

function auth(row: GameRow, playerId: unknown, token: unknown): string | null {
  if (typeof playerId !== 'string' || typeof token !== 'string') return null;
  return row.tokens[playerId] === hash(token) ? playerId : null;
}

/** Read-modify-write with optimistic concurrency. */
async function mutate(code: string, fn: (row: GameRow) => GameRow | null): Promise<GameRow> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const row = await load(code);
    const next = fn(structuredClone(row));
    if (!next) return row;
    next.version = row.version + 1;
    if (await store().update(next)) return next;
  }
  throw new ApiError('Server je zaneprázdnený, skús znova', 409);
}

export async function joinLobby(code: string, name: unknown): Promise<Session> {
  const nm = cleanName(name);
  const playerId = newId();
  const token = randomBytes(24).toString('base64url');
  const row = await mutate(code, (r) => {
    if (r.state) throw new ApiError('Hra už začala');
    if (r.lobby.players.length >= 5) throw new ApiError('Hra je plná (max. 5 hráčov)');
    if (r.lobby.players.some((p) => p.name.toLowerCase() === nm.toLowerCase())) throw new ApiError('Toto meno už niekto má');
    r.lobby.players.push({ id: playerId, name: nm });
    r.tokens[playerId] = hash(token);
    return r;
  });
  return { code: row.code, playerId, token };
}

export async function startGame(code: string, playerId: unknown, token: unknown) {
  await mutate(code, (r) => {
    const me = auth(r, playerId, token);
    if (me !== r.lobby.host) throw new ApiError('Hru môže spustiť iba zakladateľ', 403);
    if (r.state) throw new ApiError('Hra už beží');
    const n = r.lobby.players.length;
    if (n < 3 || n > 5) throw new ApiError('Hrá 3 až 5 hráčov');
    r.state = createGame(r.lobby.players, { now: Date.now() });
    return r;
  });
}

export async function act(code: string, playerId: unknown, token: unknown, action: Action) {
  await mutate(code, (r) => {
    const me = auth(r, playerId, token);
    if (!me) throw new ApiError('Neplatné prihlásenie', 403);
    if (!r.state) throw new ApiError('Hra ešte nezačala');
    const now = Date.now();
    try {
      r.state = apply(tick(r.state, now), me, action, now);
    } catch (e) {
      if (e instanceof GameError) throw new ApiError(e.message);
      throw e;
    }
    return r;
  });
}

export interface ClientView {
  code: string;
  version: number;
  lobby: GameRow['lobby'];
  me: string | null;
  game: PlayerView | null;
  serverTime: number;
}

export async function getView(code: string, playerId: unknown, token: unknown): Promise<ClientView> {
  const now = Date.now();
  let row = await load(code);
  // Apply expired timers lazily on read.
  if (row.state && row.state.deadline !== null && now >= row.state.deadline) {
    row = await mutate(code, (r) => {
      if (!r.state || r.state.deadline === null || now < r.state.deadline) return null;
      r.state = tick(r.state, now);
      return r;
    });
  }
  const me = auth(row, playerId, token);
  return {
    code: row.code,
    version: row.version,
    lobby: row.lobby,
    me,
    game: row.state ? viewFor(row.state, me) : null,
    serverTime: now,
  };
}

/** Dev tool: run random bots for all players except `skip` until `until` (phase or gov step) is reached. */
export async function devSimulate(code: string, until: string, maxSteps: number, skip?: string) {
  const { botAction } = await import('@/engine/bot');
  await mutate(code, (r) => {
    if (!r.state) throw new ApiError('Hra ešte nezačala');
    let s = r.state;
    let now = Date.now();
    const reached = () =>
      s.phase === until ||
      (s.phase === 'government' && s.gov?.step === until) ||
      (until === 'myturn' && s.phase === 'campaign' && s.players[s.campaign!.current]!.id === skip && !s.campaign!.pending);
    for (let i = 0; i < maxSteps && !reached() && s.phase !== 'ended'; i++) {
      let acted = false;
      for (const p of s.players) {
        if (p.id === skip) continue;
        const a = botAction(s, p.id);
        if (a) {
          s = apply(s, p.id, a, now);
          acted = true;
          break;
        }
      }
      if (!acted) {
        if (s.deadline === null) break;
        now = Math.max(now, s.deadline);
        s = tick(s, now);
      }
    }
    // Give humans fresh timers.
    if (s.deadline !== null) s.deadline = Date.now() + 120_000;
    r.state = s;
    return r;
  });
  return { ok: true };
}
