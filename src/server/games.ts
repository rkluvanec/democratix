// Lobby + game service used by API routes.
import 'server-only';
import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import { apply, createGame, GameError, tick, type Action } from '@/engine/engine';
import { viewFor, type PlayerView } from '@/engine/view';
import { accounts, type Profile } from './accounts';
import { botName, isBotLevel, newMemory } from './bots';
import { eloDeltas, placeOf, START_RATING } from './elo';
import { ApiError, load, mutate, pushChat } from './rows';
import { cleanText, sameDigest, validPlayerId } from './security';
import { pingKey, store, type ChatMessage, type GameRow, type Ranked } from './store';

export { ApiError };

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 5 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
const newId = () => randomBytes(8).toString('hex');
const hash = (t: string) => createHash('sha256').update(t).digest('hex');

function cleanName(name: unknown): string {
  const n = cleanText(name, 24);
  if (!n) throw new ApiError('Zadaj meno');
  return n;
}

export interface Session {
  code: string;
  playerId: string;
  token: string;
}

const needAccount = () => new ApiError('Hodnotená hra je iba pre prihlásených hráčov', 401);

/** A new room. With `account` it is a ranked one: its players are accounts under their own nicknames. */
export async function createLobby(name: unknown, account?: Profile): Promise<Session> {
  const nm = account ? account.name : cleanName(name);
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
      chat: [],
      bots: {},
      ranked: account ? { match: null, users: { [playerId]: account.id }, ratings: { [playerId]: account.rating }, result: null } : null,
    });
    if (ok) return { code, playerId, token };
  }
  throw new ApiError('Nepodarilo sa vytvoriť hru', 500);
}

function auth(row: GameRow, playerId: unknown, token: unknown): string | null {
  if (!validPlayerId(playerId) || typeof token !== 'string' || token.length > 64) return null;
  if (!Object.hasOwn(row.tokens, playerId)) return null;
  return sameDigest(row.tokens[playerId], hash(token)) ? playerId : null;
}

export async function joinLobby(code: string, name: unknown, account?: Profile | null): Promise<Session> {
  let playerId = newId();
  const token = randomBytes(24).toString('base64url');
  const row = await mutate(code, (r) => {
    if (r.ranked && !account) throw needAccount();
    // One seat per account. Coming back (another device, cleared browser) gives the same seat a new token.
    const seat = r.ranked && Object.keys(r.ranked.users).find((id) => r.ranked!.users[id] === account!.id);
    if (seat) {
      playerId = seat;
      r.tokens[seat] = hash(token);
      return r;
    }
    const nm = r.ranked ? account!.name : cleanName(name);
    if (r.state) throw new ApiError('Hra už začala');
    if (r.lobby.players.length >= 5) throw new ApiError('Hra je plná (max. 5 hráčov)');
    if (r.lobby.players.some((p) => p.name.toLowerCase() === nm.toLowerCase())) throw new ApiError('Toto meno už niekto má');
    r.lobby.players.push({ id: playerId, name: nm });
    r.tokens[playerId] = hash(token);
    if (r.ranked) {
      r.ranked.users[playerId] = account!.id;
      r.ranked.ratings[playerId] = account!.rating;
    }
    return r;
  });
  return { code: row.code, playerId, token };
}

export async function addBot(code: string, playerId: unknown, token: unknown, level: unknown) {
  if (!isBotLevel(level)) throw new ApiError('Neznáma úroveň bota');
  await mutate(code, (r) => {
    if (auth(r, playerId, token) !== r.lobby.host) throw new ApiError('Botov pridáva iba zakladateľ', 403);
    if (r.ranked) throw new ApiError('V hodnotenej hre boti nehrajú');
    if (r.state) throw new ApiError('Hra už začala');
    if (r.lobby.players.length >= 5) throw new ApiError('Hra je plná (max. 5 hráčov)');
    const id = newId();
    r.lobby.players.push({ id, name: botName(r.lobby.players.map((p) => p.name)), bot: level });
    r.bots[id] = newMemory();
    return r;
  });
}

/** Host removes another player (bot or human) from the lobby, e.g. a stranger who joined with the code. */
export async function removePlayer(code: string, playerId: unknown, token: unknown, targetId: unknown) {
  await mutate(code, (r) => {
    if (auth(r, playerId, token) !== r.lobby.host) throw new ApiError('Hráčov odoberá iba zakladateľ', 403);
    if (r.state) throw new ApiError('Hra už začala');
    const i = r.lobby.players.findIndex((p) => p.id === targetId && p.id !== r.lobby.host);
    if (i < 0) throw new ApiError('Hráč neexistuje');
    const [gone] = r.lobby.players.splice(i, 1);
    delete r.bots[gone!.id];
    delete r.tokens[gone!.id];
    if (r.ranked) {
      delete r.ranked.users[gone!.id];
      delete r.ranked.ratings[gone!.id];
    }
    return r;
  });
}

/** Kept for the API route name: removing a bot is removing a player. */
export const removeBot = removePlayer;

export async function postChat(code: string, playerId: unknown, token: unknown, text: unknown) {
  const t = cleanText(text, 300);
  if (!t) throw new ApiError('Prázdna správa');
  await mutate(code, (r) => {
    const me = auth(r, playerId, token);
    if (!me) throw new ApiError('Neplatné prihlásenie', 403);
    const s = r.state;
    if (s?.phase === 'government' && s.gov?.step === 'voting') throw new ApiError('Počas hlasovania sa nediskutuje');
    const now = Date.now();
    const mine = r.chat.filter((m) => m.from === me && now - m.at < 10_000).length;
    if (mine >= 5) throw new ApiError('Píšeš príliš rýchlo');
    const p = r.lobby.players.find((x) => x.id === me)!;
    pushChat(r, { from: me, name: p.name, bot: false, text: t }, now);
    return r;
  });
}

export async function startGame(code: string, playerId: unknown, token: unknown) {
  await mutate(code, (r) => {
    const me = auth(r, playerId, token);
    if (me !== r.lobby.host) throw new ApiError('Hru môže spustiť iba zakladateľ', 403);
    if (r.state) throw new ApiError('Hra už beží');
    const n = r.lobby.players.length;
    if (n < 3 || n > 5) throw new ApiError('Hrá 3 až 5 hráčov');
    r.state = createGame(r.lobby.players, { now: Date.now() });
    if (r.ranked) {
      r.ranked.match = randomUUID();
      r.ranked.result = null;
    }
    return r;
  });
}

const unbooked = (r: GameRow) => !!r.ranked?.match && !r.ranked.result && r.state?.phase === 'ended';

/**
 * Ranked game that has ended: changes the ratings and keeps the result with the game. Safe to repeat:
 * the database books each game once, so a request that failed half-way is finished by the next one.
 */
async function settle(row: GameRow): Promise<GameRow> {
  if (!unbooked(row)) return row;
  const { match, users, ratings } = row.ranked!;
  const s = row.state!;
  const now = new Map((await accounts().many(Object.values(users))).map((p) => [p.id, p.rating]));
  const seats = s.players.map((p) => ({ id: p.id, points: p.points, rating: now.get(users[p.id]!) ?? ratings[p.id] ?? START_RATING }));
  const deltas = eloDeltas(seats);
  const booked = await accounts().finish(
    match!,
    row.code,
    seats.map((p) => ({
      seat: p.id,
      user_id: users[p.id] ?? null,
      place: placeOf(p.points, seats.map((x) => x.points)),
      points: p.points,
      delta: deltas[p.id]!,
      won: s.winners.includes(p.id),
      rating: p.rating,
    })),
  );
  return mutate(row.code, (r) => {
    if (!unbooked(r) || r.ranked!.match !== match) return null;
    r.ranked!.result = Object.fromEntries(booked.map((b) => [b.seat, { delta: b.delta, rating: b.rating }]));
    for (const b of booked) r.ranked!.ratings[b.seat] = b.rating;
    return r;
  });
}

/** Ended game: the room goes back to its lobby so the same players can play again. */
export async function backToLobby(code: string, playerId: unknown, token: unknown) {
  await settle(await load(code));
  await mutate(code, (r) => {
    const me = auth(r, playerId, token);
    if (!me) throw new ApiError('Neplatné prihlásenie', 403);
    if (!r.state) return null; // already in the lobby
    if (r.state.phase !== 'ended') throw new ApiError('Hra ešte neskončila');
    if (unbooked(r)) throw new ApiError('Výsledok sa ešte zapisuje, skús to o chvíľu', 409);
    r.state = null;
    if (r.ranked) {
      r.ranked.match = null;
      r.ranked.result = null;
    }
    // Bots start the next game with a clean plan and a fresh call budget.
    for (const m of Object.values(r.bots)) {
      m.notes = '';
      m.history = [];
      m.calls = 0;
      m.helpYear = undefined;
    }
    return r;
  });
}

export async function act(code: string, playerId: unknown, token: unknown, action: Action) {
  const row = await mutate(code, (r) => {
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
  // The move counts even if the ratings cannot be written now; the next view tries again.
  await settle(row).catch((e) => console.error('settle failed', e));
}

export interface ClientView {
  code: string;
  version: number;
  lobby: GameRow['lobby'];
  me: string | null;
  game: PlayerView | null;
  chat: ChatMessage[];
  /** Ranked game: ratings of the players and, after the end, their changes. No account ids. */
  ranked: Pick<Ranked, 'ratings' | 'result'> | null;
  serverTime: number;
  /** Realtime channel key for this game (see pingKey). */
  ping: string;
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
  if (unbooked(row))
    row = await settle(row).catch((e) => {
      console.error('settle failed', e);
      return row;
    });
  const me = auth(row, playerId, token);
  return {
    code: row.code,
    version: row.version,
    lobby: row.lobby,
    me,
    game: row.state ? viewFor(row.state, me) : null,
    chat: row.chat.slice(-100),
    ranked: row.ranked && { ratings: row.ranked.ratings, result: row.ranked.result },
    serverTime: now,
    ping: pingKey(row.code),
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
