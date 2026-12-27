import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CARD_BY_ID } from '@/engine/cards';
import { apply, createGame, idle, tick } from '@/engine/engine';
import { nextRandom } from '@/engine/rng';
import type { GameState } from '@/engine/state';
import { STYLES, StrategyBot } from '@/engine/strategy';
import { runBots } from './bots';
import { act, addBot, createLobby, postChat, startGame } from './games';
import type { LlmCall, LlmRequest } from './llm';
import { load, mutate } from './rows';

const NOW = 1_800_000_000_000;

/** A free place for one more poslanec on an unfinished promise of `owner`. */
const freePromise = (s: GameState, owner: string, helper: string) =>
  Object.values(s.gov!.promises).find((pr) => {
    if (pr.owner !== owner || pr.done || (pr.staff[helper] ?? 0) > 0) return false;
    try {
      apply({ ...s, gov: { ...s.gov!, opp: {} } }, helper, { type: 'place', cardId: pr.cardId }, 0);
      return true;
    } catch {
      return false;
    }
  });

/** Bots play until everybody but p0 is ready in the committees and `want` accepts one of them as the helper. */
function committees(want: (s: GameState, helper: string) => boolean): { s: GameState; helper: string } {
  for (let seed = 1; seed < 600; seed++) {
    const n = 3 + (seed % 3);
    const r = { rng: seed * 104_729 };
    const bots = Array.from({ length: n }, () => new StrategyBot(STYLES.builder!, () => nextRandom(r)));
    let s = createGame(bots.map((_, i) => ({ id: `p${i}`, name: `Hráč ${i + 1}` })), { seed });
    let now = 0;
    for (let step = 0; step < 5_000 && s.phase !== 'ended'; step++) {
      let moved = false;
      for (let i = n - 1; i >= 0 && !moved; i--) {
        const a = bots[i]!.act(s, `p${i}`);
        if (!a) continue;
        if (i === 0 && a.type === 'ready' && s.gov?.ready.length === n - 1) {
          const helper = s.players.slice(1).find((p) => freePromise(s, 'p0', p.id) && want(s, p.id));
          if (helper) return { s: structuredClone(s), helper: helper.id };
        }
        s = apply(s, `p${i}`, a, now);
        moved = true;
      }
      if (!moved) {
        now = Math.max(now, s.deadline ?? now);
        s = tick(s, now);
      }
    }
  }
  throw new Error('no such committees found');
}

/** A room where the human (p0) still thinks and all bots already pressed "Hotovo". */
async function room(found: { s: GameState; helper: string }, level: 'easy' | 'medium' | 'hard' = 'medium') {
  const host = await createLobby('Roman');
  for (let i = 1; i < found.s.players.length; i++) await addBot(host.code, host.playerId, host.token, level);
  await startGame(host.code, host.playerId, host.token);
  const lobby = (await load(host.code)).lobby.players;
  const ids = Object.fromEntries(found.s.players.map((p, i) => [p.id, lobby[i]!.id]));
  // The same position, with the ids and names of this room.
  const text = Object.entries(ids).reduce((t, [from, to]) => t.replaceAll(`"${from}"`, `"${to}"`), JSON.stringify(found.s));
  const s = JSON.parse(text) as GameState;
  s.players.forEach((p, i) => (p.name = lobby[i]!.name));
  s.deadline = NOW + 100_000;
  await mutate(host.code, (r) => {
    r.state = s;
    for (const m of Object.values(r.bots)) m.helpYear = s.gov!.year;
    return r;
  });
  const helper = lobby.find((p) => p.id === ids[found.helper])!;
  return { ...host, helper, card: freePromise(s, host.playerId, helper.id)!.cardId };
}

const wrote = (req: LlmRequest, name: string) => req.instructions.includes(name.split(' ')[0]!);
/** Number of the first option whose text matches. */
const option = (req: LlmRequest, text: RegExp) => {
  const line = req.input.split('MOŽNOSTI')[1]?.split('\n').find((l) => text.test(l));
  return line ? [Number.parseInt(line, 10)] : [];
};

describe('deals made in the chat during the committees', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(NOW);
    process.env.OPENAI_API_KEY = 'test';
  });
  afterEach(() => {
    vi.useRealTimers();
    delete process.env.OPENAI_API_KEY;
  });

  const quiet = { choices: [], choice: 0, say: '', notes: '' };
  /** Only the asked bot answers; it always promises and picks what `pick` finds. */
  const promises =
    (name: string, pick: (req: LlmRequest) => number[], log: LlmRequest[] = []): LlmCall =>
    async (req) => {
      if (!wrote(req, name)) return quiet;
      log.push(req);
      return { choice: option(req, /Prijmi poslanca/)[0] ?? 0, choices: pick(req), say: 'Dobre, dohodnuté.', notes: '' };
    };
  const ask = (r: Awaited<ReturnType<typeof room>>) =>
    postChat(r.code, r.playerId, r.token, `${r.helper.name}, pošli mi ešte jedného poslanca na môj sľub`);
  const toRoman = (req: LlmRequest) => option(req, /Pošli poslanca .* hráča Roman/);

  for (const level of ['medium', 'hard'] as const)
    it(`a ${level} bot that is already ready sends the poslanec it promises`, async () => {
      const r = await room(committees((s, h) => idle(s, h) > 0), level);
      await ask(r);
      const log: LlmRequest[] = [];
      await runBots(r.code, promises(r.helper.name, toRoman, log), 5_000);
      let row = await load(r.code);
      expect(row.chat.at(-1)!.text).toBe('Dobre, dohodnuté.');
      const [req] = row.state!.gov!.requests;
      expect(row.state!.gov!.requests).toMatchObject([{ from: r.helper.id }]);
      expect(row.state!.gov!.promises[req!.cardId]!.owner).toBe(r.playerId);
      // Not finished until the owner answers, then ready again without another question.
      expect(row.state!.gov!.ready).not.toContain(r.helper.id);
      await act(r.code, r.playerId, r.token, { type: 'respond', requestId: req!.id, accept: true });
      await runBots(r.code, promises(r.helper.name, toRoman, log), 5_000);
      row = await load(r.code);
      expect(row.state!.gov!.promises[req!.cardId]!.staff[r.helper.id]).toBe(1);
      expect(row.state!.gov!.ready).toContain(r.helper.id);
      expect(log).toHaveLength(1);
      // Every promise of the asking player is on offer, not only those that pay off for the bot.
      const g = row.state!.gov!;
      const names = Object.values(g.promises).filter((pr) => pr.owner === r.playerId && !pr.done).map((pr) => CARD_BY_ID[pr.cardId]!.name);
      for (const n of names) expect(log[0]!.input.split('MOŽNOSTI')[1]).toContain(n);
    });

  it('an easy bot keeps its word too (the rest of its moves is random)', async () => {
    const r = await room(committees((s, h) => idle(s, h) > 0), 'easy');
    await ask(r);
    await runBots(r.code, promises(r.helper.name, toRoman), 5_000);
    const g = (await load(r.code)).state!.gov!;
    const mine = g.requests.filter((x) => x.from === r.helper.id && g.promises[x.cardId]!.owner === r.playerId);
    expect(mine.length).toBeGreaterThan(0);
  });

  it('an opposition bot takes the poslanec from its opposition card, and returns it there after a refusal', async () => {
    const r = await room(committees((s, h) => idle(s, h) === 0 && (s.gov!.opp[h]?.count ?? 0) > 0));
    const before = (await load(r.code)).state!.gov!.opp[r.helper.id]!;
    await ask(r);
    await runBots(r.code, promises(r.helper.name, toRoman), 5_000);
    let g = (await load(r.code)).state!.gov!;
    expect(g.requests).toMatchObject([{ from: r.helper.id }]);
    expect(g.opp[r.helper.id]?.count ?? 0).toBe(before.count - 1);
    await act(r.code, r.playerId, r.token, { type: 'respond', requestId: g.requests[0]!.id, accept: false });
    await runBots(r.code, async () => quiet, 5_000);
    g = (await load(r.code)).state!.gov!;
    expect(g.opp[r.helper.id]).toEqual(before);
    expect(g.ready).toContain(r.helper.id);
  });

  it('a ready opposition bot changes its card as agreed', async () => {
    const r = await room(committees((s, h) => (s.gov!.opp[h]?.count ?? 0) > 0));
    const before = (await load(r.code)).state!.gov!.opp[r.helper.id]!;
    await postChat(r.code, r.playerId, r.token, `${r.helper.name}, zahraj radšej druhú kartu`);
    await runBots(r.code, promises(r.helper.name, (req) => option(req, /Opozičná aktivita/)), 5_000);
    const g = (await load(r.code)).state!.gov!;
    expect(g.opp[r.helper.id]).toEqual({ card: before.card === 'kritika' ? 'antikampan' : 'kritika', count: before.count });
    expect(g.ready).toContain(r.helper.id);
  });

  it('a bot without a free poslanec is told that it cannot promise one', async () => {
    const r = await room(committees((s, h) => idle(s, h) > 0));
    await mutate(r.code, (row) => {
      // All its poslanci sit in a promise already.
      const s = row.state!;
      const pr = Object.values(s.gov!.promises).find((x) => x.owner !== r.playerId && !x.done)!;
      pr.staff[r.helper.id] = (pr.staff[r.helper.id] ?? 0) + idle(s, r.helper.id);
      return row;
    });
    await ask(r);
    const log: LlmRequest[] = [];
    await runBots(r.code, promises(r.helper.name, toRoman, log), 5_000);
    expect(log).toHaveLength(1);
    expect(log[0]!.input).toContain('Tvoji voľní poslanci: 0.');
    expect(log[0]!.input).toContain('nič také nesľubuj');
    expect(log[0]!.schemaName).toBe('democratix_chat');
  });

  it('a deal in the chat gets its own answer when the bot is just being asked about something else', async () => {
    const r = await room(committees((s, h) => idle(s, h) > 0 && Object.values(s.gov!.promises).some((pr) => pr.owner === h && freePromise(s, h, 'p0')?.cardId === pr.cardId && idle(s, 'p0') > 0)));
    const own = freePromise((await load(r.code)).state!, r.helper.id, r.playerId)!;
    await act(r.code, r.playerId, r.token, { type: 'place', cardId: own.cardId });
    await postChat(r.code, r.playerId, r.token, `${r.helper.name}, prijmi môjho a pošli mi za to jedného na môj sľub`);
    const log: LlmRequest[] = [];
    await runBots(r.code, promises(r.helper.name, toRoman, log), 5_000);
    const row = await load(r.code);
    expect(log.map((x) => x.input.includes('Prijmeš ho?'))).toEqual([true, false]);
    expect(row.chat.filter((m) => m.bot)).toHaveLength(1);
    expect(row.state!.gov!.requests).toMatchObject([{ from: r.helper.id }]);
  });

  it('"you first, then me": the bot takes "Hotovo" back when the person has done their part', async () => {
    const r = await room(committees((s, h) => idle(s, h) > 0 && idle(s, 'p0') > 0 && !!freePromise(s, h, 'p0')));
    const log: LlmRequest[] = [];
    const llm = promises(r.helper.name, (req) => (req.input.includes('Prijmi poslanca hráča Roman') ? toRoman(req) : []), log);
    await postChat(r.code, r.playerId, r.token, `${r.helper.name}, ak ti pošlem poslanca, dáš mi potom jedného?`);
    await runBots(r.code, llm, 5_000);
    let g = (await load(r.code)).state!.gov!;
    expect(g.requests).toEqual([]);
    expect(g.ready).toContain(r.helper.id);
    const own = freePromise((await load(r.code)).state!, r.helper.id, r.playerId)!;
    await act(r.code, r.playerId, r.token, { type: 'place', cardId: own.cardId });
    await runBots(r.code, llm, 5_000);
    g = (await load(r.code)).state!.gov!;
    // The question about the request, then the one about its own part.
    expect(log).toHaveLength(3);
    expect(log[2]!.input).toContain('Ak si niekomu na tento rok niečo sľúbil');
    expect(g.requests).toMatchObject([{ from: r.helper.id }]);
    expect(g.ready).not.toContain(r.helper.id);
    await act(r.code, r.playerId, r.token, { type: 'respond', requestId: g.requests[0]!.id, accept: true });
    await runBots(r.code, llm, 5_000);
    expect((await load(r.code)).state!.gov!.ready).toContain(r.helper.id);
    expect(log).toHaveLength(3);
  });

  it('says nothing when the deal stopped being possible while it was thinking, and answers again', async () => {
    const r = await room(committees((s, h) => idle(s, h) > 0));
    await ask(r);
    const log: LlmRequest[] = [];
    const llm = promises(r.helper.name, toRoman, log);
    await runBots(
      r.code,
      async (req) => {
        const res = await llm(req);
        if (log.length === 1 && res !== quiet)
          await mutate(r.code, (row) => {
            for (const pr of Object.values(row.state!.gov!.promises)) if (pr.owner === r.playerId) pr.done = true;
            return row;
          });
        return res && log.length > 1 ? { ...res, say: 'Už to nejde.' } : res;
      },
      5_000,
    );
    const row = await load(r.code);
    expect(row.state!.gov!.requests).toEqual([]);
    expect(row.chat.filter((m) => m.bot).map((m) => m.text)).toEqual(['Už to nejde.']);
  });
});
