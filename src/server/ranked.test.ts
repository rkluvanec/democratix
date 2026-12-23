// Accounts, ranked games, ELO booking and the leaderboard on the in-memory stores.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GET as getBoard } from '@/app/api/leaderboard/route';
import { DELETE as deleteMe, GET as getMe, PUT as putMe } from '@/app/api/me/route';
import { POST as createGame } from '@/app/api/games/route';
import { POST as joinGame } from '@/app/api/games/[code]/join/route';
import { accounts } from './accounts';
import { userId } from './auth';
import { act, addBot, backToLobby, createLobby, getView, joinLobby, removePlayer, startGame, type Session } from './games';
import { leaderboard } from './profile';
import { load, mutate } from './rows';

let n = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`;
const g = globalThis as { __dxAccounts?: unknown; __dxStore?: unknown };

const req = (user: string | null, method = 'GET', data?: unknown) =>
  new Request('http://localhost/api', {
    method,
    headers: { 'content-type': 'application/json', 'x-forwarded-for': `10.0.0.${n % 250}`, ...(user ? { authorization: `Bearer dev:${user}` } : {}) },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
const ctx = (code: string) => ({ params: Promise.resolve({ code }) });

async function player(name: string) {
  const id = uuid();
  const res = await putMe(req(id, 'PUT', { name }));
  expect(res.status).toBe(200);
  return { id, name };
}

async function table(names = ['Anna', 'Boris', 'Cyril']) {
  const people = [];
  for (const x of names) people.push(await player(x));
  const seats: Session[] = [];
  seats.push(await (await createGame(req(people[0]!.id, 'POST', { ranked: true }))).json());
  const code = seats[0]!.code;
  for (const p of people.slice(1)) seats.push(await (await joinGame(req(p.id, 'POST', {}), ctx(code))).json());
  return { code, people, seats };
}

/** Puts the running game right before its end with the given points. */
async function end(code: string, points: number[]) {
  await mutate(code, (r) => {
    const s = r.state!;
    s.players.forEach((p, i) => (p.points = points[i]!));
    const best = Math.max(...points);
    s.phase = 'ended';
    s.deadline = null;
    s.winners = s.players.filter((p) => p.points === best).map((p) => p.id);
    return r;
  });
}

beforeEach(() => {
  g.__dxAccounts = undefined;
  g.__dxStore = undefined;
});

describe('signing in', () => {
  it('refuses missing and forged tokens', async () => {
    expect((await getMe(req(null))).status).toBe(401);
    for (const auth of ['Bearer', 'Bearer x', 'dev:1', 'Bearer dev:1', `Basic dev:${uuid()}`, `Bearer dev:${uuid()}' or 1=1`, `Bearer ${'a'.repeat(9000)}`]) {
      expect(await userId(new Request('http://localhost', { headers: { authorization: auth } }))).toBeNull();
    }
  });

  it('never accepts the local development token in production', async () => {
    const id = uuid();
    expect(await userId(req(id))).toBe(id);
    vi.stubEnv('NODE_ENV', 'production');
    expect(await userId(req(id))).toBeNull();
    vi.unstubAllEnvs();
  });

  it('keeps nicknames valid and unique', async () => {
    const a = await player('Žofia');
    const b = uuid();
    for (const bad of ['', ' ', 'x', 'x'.repeat(21), '<b>x</b>', 'a@b.sk', '😀😀', 'Аdmin', '-aa', 42, null, { a: 1 }])
      expect((await putMe(req(b, 'PUT', { name: bad }))).status, String(bad)).toBe(400);
    expect((await putMe(req(b, 'PUT', { name: 'žOFIA' }))).status).toBe(409);
    expect((await putMe(req(a.id, 'PUT', { name: 'ŽOFIA' }))).status).toBe(200);
    expect(await (await getMe(req(b))).json()).toEqual({ profile: null, place: null, history: [] });
  });
});

describe('ranked rooms', () => {
  it('only for signed-in players with a nickname, without bots', async () => {
    expect((await createGame(req(null, 'POST', { name: 'Anna', ranked: true }))).status).toBe(401);
    expect((await createGame(req(uuid(), 'POST', { ranked: true }))).status).toBe(403);
    const { code, seats } = await table();
    expect((await joinGame(req(null, 'POST', { name: 'Cudzí' }), ctx(code))).status).toBe(401);
    expect((await joinGame(req(uuid(), 'POST', { name: 'Cudzí' }), ctx(code))).status).toBe(401);
    await expect(addBot(code, seats[0]!.playerId, seats[0]!.token, 'easy')).rejects.toThrow('boti');
    expect((await load(code)).lobby.players.map((p) => p.name)).toEqual(['Anna', 'Boris', 'Cyril']);
  });

  it('gives an account one seat, also when it comes back to a running game', async () => {
    const { code, people, seats } = await table();
    const again: Session = await (await joinGame(req(people[1]!.id, 'POST', { name: 'Iné meno' }), ctx(code))).json();
    expect(again.playerId).toBe(seats[1]!.playerId);
    expect((await getView(code, seats[1]!.playerId, seats[1]!.token)).me).toBeNull();
    expect((await getView(code, again.playerId, again.token)).me).toBe(again.playerId);
    await startGame(code, seats[0]!.playerId, seats[0]!.token);
    const back: Session = await (await joinGame(req(people[2]!.id, 'POST', {}), ctx(code))).json();
    expect(back.playerId).toBe(seats[2]!.playerId);
    expect((await load(code)).lobby.players).toHaveLength(3);
  });

  it('forgets a removed player', async () => {
    const { code, people, seats } = await table();
    await removePlayer(code, seats[0]!.playerId, seats[0]!.token, seats[1]!.playerId);
    expect(Object.values((await load(code)).ranked!.users)).toEqual([people[0]!.id, people[2]!.id]);
  });

  it('friendly games stay open to everybody and change no rating', async () => {
    const a = await player('Dana');
    const host = await createLobby('Hosť');
    await joinGame(req(a.id, 'POST', { name: 'Dana' }), ctx(host.code));
    await joinLobby(host.code, 'Emil');
    await startGame(host.code, host.playerId, host.token);
    await end(host.code, [9, 5, 1]);
    expect((await getView(host.code, host.playerId, host.token)).ranked).toBeNull();
    expect(await accounts().get(a.id)).toMatchObject({ rating: 1000, games: 0 });
  });
});

describe('results', () => {
  it('books an ended game exactly once and shows the change to everybody', async () => {
    const { code, people, seats } = await table();
    await startGame(code, seats[0]!.playerId, seats[0]!.token);
    await end(code, [10, 30, 20]);
    const views = await Promise.all([...seats, ...seats].map((s) => getView(code, s.playerId, s.token)));
    const [a, b, c] = seats.map((s) => s.playerId) as [string, string, string];
    for (const v of [...views, await getView(code, a, seats[0]!.token)])
      expect(v.ranked!.result).toEqual({ [a]: { delta: -16, rating: 984 }, [b]: { delta: 16, rating: 1016 }, [c]: { delta: 0, rating: 1000 } });
    expect(await accounts().get(people[1]!.id)).toMatchObject({ rating: 1016, games: 1, wins: 1 });
    expect(await accounts().get(people[0]!.id)).toMatchObject({ rating: 984, games: 1, wins: 0 });
  });

  it('counts the next game of the same room separately', async () => {
    const { code, people, seats } = await table();
    for (let i = 0; i < 2; i++) {
      await startGame(code, seats[0]!.playerId, seats[0]!.token);
      await end(code, [30, 20, 10]);
      await backToLobby(code, seats[0]!.playerId, seats[0]!.token);
    }
    const p = (await accounts().get(people[0]!.id))!;
    expect(p).toMatchObject({ games: 2, wins: 2 });
    expect(p.rating).toBeGreaterThan(1030);
    expect((await load(code)).ranked).toMatchObject({ match: null, result: null });
  });

  it('is not lost when the first attempt to write fails', async () => {
    const { code, people, seats } = await table();
    await startGame(code, seats[0]!.playerId, seats[0]!.token);
    await end(code, [30, 20, 10]);
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const finish = vi.spyOn(accounts(), 'finish').mockRejectedValueOnce(new Error('down'));
    expect((await getView(code, seats[0]!.playerId, seats[0]!.token)).ranked!.result).toBeNull();
    finish.mockRestore();
    log.mockRestore();
    expect((await getView(code, seats[0]!.playerId, seats[0]!.token)).ranked!.result).not.toBeNull();
    expect((await accounts().get(people[0]!.id))!.games).toBe(1);
  });

  it('never sends account ids to the players', async () => {
    const { code, people, seats } = await table();
    await startGame(code, seats[0]!.playerId, seats[0]!.token);
    await end(code, [30, 20, 10]);
    const view = JSON.stringify(await getView(code, seats[0]!.playerId, seats[0]!.token));
    const board = JSON.stringify(await (await getBoard(req(people[0]!.id))).json());
    const mine = JSON.stringify(await (await getMe(req(people[0]!.id))).json());
    for (const p of people) for (const text of [view, board, mine]) expect(text).not.toContain(p.id);
  });

  it('a move by the last player books the game too', async () => {
    const { code, seats } = await table();
    await startGame(code, seats[0]!.playerId, seats[0]!.token);
    await end(code, [30, 20, 10]);
    await act(code, seats[0]!.playerId, seats[0]!.token, { type: 'ready', ready: true } as never).catch(() => {});
    expect((await getView(code, null, null)).ranked!.result).not.toBeNull();
  });
});

describe('leaderboard', () => {
  it('orders by rating, shares places, leaves out players without a ranked game and marks the caller', async () => {
    const { code, people, seats } = await table(['Anna', 'Boris', 'Cyril', 'Dana']);
    await player('Nováčik');
    await startGame(code, seats[0]!.playerId, seats[0]!.token);
    await end(code, [30, 10, 10, 5]);
    await getView(code, null, null);
    const { rows, mine } = await (await getBoard(req(people[3]!.id))).json();
    expect(rows.map((r: { name: string; place: number; me: boolean }) => [r.place, r.name, r.me])).toEqual([
      [1, 'Anna', false],
      [2, expect.stringMatching(/Boris|Cyril/), false],
      [2, expect.stringMatching(/Boris|Cyril/), false],
      [4, 'Dana', true],
    ]);
    expect(mine).toBeNull();
    expect((await (await getBoard(req(null))).json()).rows).toHaveLength(4);
  });

  it('adds the own row when it is below the shown part', async () => {
    const all = accounts() as unknown as { profiles: Map<string, object> };
    for (let i = 0; i < 120; i++) all.profiles.set(uuid(), { id: `x${i}`, name: `Hráč ${i}`, rating: 2000 - i, games: 1, wins: 0 });
    const me = { id: uuid(), name: 'Ja', rating: 900, games: 3, wins: 0 };
    all.profiles.set(me.id, me);
    const b = await leaderboard(me);
    expect(b.rows).toHaveLength(100);
    expect(b.mine).toMatchObject({ place: 121, name: 'Ja', me: true });
  });

  it('forgets a deleted account but keeps the game for the others', async () => {
    const { code, people, seats } = await table();
    await startGame(code, seats[0]!.playerId, seats[0]!.token);
    expect((await deleteMe(req(people[2]!.id, 'DELETE'))).status).toBe(200);
    await end(code, [30, 20, 10]);
    expect((await getView(code, seats[0]!.playerId, seats[0]!.token)).ranked!.result![seats[0]!.playerId]!.delta).toBe(16);
    expect((await leaderboard(null)).rows.map((r) => r.name)).toEqual(['Anna', 'Boris']);
  });
});
