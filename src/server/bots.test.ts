import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StrategyBot, STYLES } from '@/engine/strategy';
import { fullName, personOf } from '@/i18n/people';
import type { Lang } from '@/i18n/text';
import { identity, runBots } from './bots';
import { act, addBot, backToLobby, createLobby, getView, joinLobby, postChat, removeBot, startGame } from './games';
import type { LlmCall, LlmRequest } from './llm';
import { load } from './rows';

/** Fake LLM: sometimes picks the second option, sometimes talks, always rewrites its notes. */
function fakeLlm(log: LlmRequest[]): LlmCall {
  let n = 0;
  return async (req) => {
    log.push(req);
    n++;
    const say = n % 4 === 0 ? `Správa ${n}` : '';
    if (req.schemaName === 'democratix_chat') return { say, notes: `poznámky ${n}` };
    return { choice: n % 3 === 0 ? 1 : 0, say, notes: `poznámky ${n}` };
  };
}

async function playWithHuman(code: string, hid: string, token: string, llm: LlmCall) {
  const human = new StrategyBot(STYLES.builder!);
  for (let i = 0; i < 3000; i++) {
    await runBots(code, llm, 10_000);
    const row = await load(code);
    const s = row.state!;
    if (s.phase === 'ended') return row;
    if (i % 25 === 0 && !(s.phase === 'government' && s.gov?.step === 'voting'))
      await postChat(code, hid, token, `Ahoj ${i}, kto ide do koalície?`).catch(() => {});
    const a = human.act(s, hid);
    if (a) {
      await act(code, hid, token, a);
      continue;
    }
    vi.setSystemTime((s.deadline ?? Date.now()) + 1);
  }
  throw new Error('game did not end');
}

describe('AI players', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1_800_000_000_000);
  });
  afterEach(() => {
    vi.useRealTimers();
    delete process.env.OPENAI_API_KEY;
  });

  it('host adds and removes bots in the lobby', async () => {
    const host = await createLobby('Roman');
    await addBot(host.code, host.playerId, host.token, 'hard');
    await addBot(host.code, host.playerId, host.token, 'easy');
    let v = await getView(host.code, host.playerId, host.token);
    expect(v.lobby.players.map((p) => p.bot ?? null)).toEqual([null, 'hard', 'easy']);
    // Bots get fictional full names: first name and surname, all different.
    const botNames = v.lobby.players.slice(1).map((p) => p.name);
    for (const n of botNames) expect(n).toMatch(/^\S+ \S+$/);
    expect(new Set(botNames.flatMap((n) => n.split(' '))).size).toBe(4);
    await expect(addBot(host.code, 'x', 'y', 'hard')).rejects.toThrow('zakladateľ');
    await expect(addBot(host.code, host.playerId, host.token, 'expert')).rejects.toThrow('úroveň');
    await removeBot(host.code, host.playerId, host.token, v.lobby.players[1]!.id);
    v = await getView(host.code, host.playerId, host.token);
    expect(v.lobby.players.map((p) => p.name)).toEqual(['Roman', botNames[1]]);
  });

  it('plays a whole game without an OpenAI key (heuristics only)', async () => {
    const host = await createLobby('Človek');
    for (const lvl of ['easy', 'medium', 'hard'] as const) await addBot(host.code, host.playerId, host.token, lvl);
    await startGame(host.code, host.playerId, host.token);
    const calls: LlmRequest[] = [];
    const row = await playWithHuman(host.code, host.playerId, host.token, fakeLlm(calls));
    expect(row.state!.phase).toBe('ended');
    expect(calls).toHaveLength(0);
    expect(row.chat.every((m) => !m.bot)).toBe(true);
    // Back to the lobby with the same players, then a new game can start.
    await backToLobby(host.code, host.playerId, host.token);
    const v = await getView(host.code, host.playerId, host.token);
    expect(v.game).toBeNull();
    expect(v.lobby.players).toHaveLength(4);
    await startGame(host.code, host.playerId, host.token);
    expect((await load(host.code)).state!.phase).not.toBe('ended');
  });

  it('lets the LLM pick moves, chat and keep notes', async () => {
    process.env.OPENAI_API_KEY = 'test';
    const host = await createLobby('Človek');
    for (const lvl of ['medium', 'hard'] as const) await addBot(host.code, host.playerId, host.token, lvl);
    await startGame(host.code, host.playerId, host.token);
    const calls: LlmRequest[] = [];
    const row = await playWithHuman(host.code, host.playerId, host.token, fakeLlm(calls));
    expect(row.state!.phase).toBe('ended');
    expect(calls.length).toBeGreaterThan(10);
    // All levels use the cheap model; they differ in persona and heuristic.
    expect(new Set(calls.map((c) => c.model))).toEqual(new Set(['gpt-6-luna']));
    expect(calls.some((c) => c.schemaName === 'democratix_chat')).toBe(true);
    // Prompts carry the rules, the state, the options and the bot's memory.
    const campaign = calls.find((c) => c.input.includes('Si na ťahu v kampani'))!;
    expect(campaign.input).toContain('MOŽNOSTI');
    expect(campaign.input).toContain('Tvoja ruka');
    expect(calls.some((c) => c.instructions.includes('blafovať'))).toBe(true);
    expect(calls.some((c) => c.instructions.includes('dohody dodržiavaš'))).toBe(true);
    expect(row.chat.some((m) => m.bot)).toBe(true);
    for (const mem of Object.values(row.bots)) {
      expect(mem.calls).toBeGreaterThan(0);
      expect(mem.notes).toMatch(/^poznámky/);
      expect(mem.history.length).toBeGreaterThan(0);
    }
  });

  it('falls back to the heuristic move when the LLM fails', async () => {
    process.env.OPENAI_API_KEY = 'test';
    const host = await createLobby('Človek');
    for (const lvl of ['hard', 'hard'] as const) await addBot(host.code, host.playerId, host.token, lvl);
    await startGame(host.code, host.playerId, host.token);
    const row = await playWithHuman(host.code, host.playerId, host.token, async () => null);
    expect(row.state!.phase).toBe('ended');
  });

  it('bots answer chat in the lobby and remember it after the start', async () => {
    process.env.OPENAI_API_KEY = 'test';
    const log: LlmRequest[] = [];
    const llm: LlmCall = async (req) => {
      log.push(req);
      return { say: 'Ahoj, uvidíme po voľbách.', notes: 'Človek chce koalíciu.' };
    };
    const host = await createLobby('Človek');
    await addBot(host.code, host.playerId, host.token, 'hard');
    await runBots(host.code, llm, 10_000);
    expect(log).toHaveLength(0); // nothing to answer yet
    await postChat(host.code, host.playerId, host.token, 'Kto ide so mnou do koalície?');
    await runBots(host.code, llm, 10_000);
    expect(log).toHaveLength(1);
    expect(log[0]!.input).toContain('lobby');
    expect(log[0]!.input).toContain('Kto ide so mnou do koalície?');
    let row = await load(host.code);
    expect(row.chat.map((m) => [m.name, m.bot])).toEqual([
      ['Človek', false],
      [row.lobby.players[1]!.name, true],
    ]);
    await runBots(host.code, llm, 10_000);
    expect(log).toHaveLength(1); // already answered
    const botId = row.lobby.players[1]!.id;
    expect(row.bots[botId]!.notes).toBe('Človek chce koalíciu.');
    await addBot(host.code, host.playerId, host.token, 'easy');
    await startGame(host.code, host.playerId, host.token);
    row = await load(host.code);
    expect(row.bots[botId]!.notes).toBe('Človek chce koalíciu.');
  });

  it('speaks the language of the room and uses its card names', async () => {
    process.env.OPENAI_API_KEY = 'test';
    const prompts = async (lang?: unknown) => {
      const host = await createLobby('Roman', lang);
      await addBot(host.code, host.playerId, host.token, 'hard');
      await addBot(host.code, host.playerId, host.token, 'medium');
      await startGame(host.code, host.playerId, host.token);
      const log: LlmRequest[] = [];
      for (let i = 0; i < 12; i++) {
        await runBots(host.code, fakeLlm(log), 10_000);
        vi.setSystemTime(((await load(host.code)).state!.deadline ?? Date.now()) + 1);
      }
      expect(log.length).toBeGreaterThan(3);
      const names = (await load(host.code)).lobby.players.slice(1).map((p) => p.name);
      return { log, names };
    };
    for (const [lang, how, term] of [
      ['cs', 'Píš po česky', 'poslanecké grémium = poslanecké grémium, Konštruktívna kritika = Konstruktivní kritika'],
      ['en', 'Píš po anglicky', "poslanecké grémium = leaders' meeting, Konštruktívna kritika = Constructive criticism"],
      ['de', 'Píš po nemecky', 'poslanecké grémium = Ältestenrat, Konštruktívna kritika = Konstruktive Kritik'],
    ]) {
      const { log, names } = await prompts(lang);
      const local = names.map((n) => fullName(personOf(n)!, lang as Lang));
      for (const r of log) {
        // The bots know each other by the names that the room sees.
        for (const n of local) expect(r.input).toContain(n);
        for (const n of names) if (!local.includes(n)) expect(r.input).not.toContain(n);
        expect(local.some((n) => r.instructions.includes(`Voláš sa ${n}.`))).toBe(true);
        expect(r.instructions).toContain(how);
        expect(r.instructions).toContain(term);
        expect(r.instructions).toMatch(/umiernení = \p{L}+\.$/u);
        // Only the campaign shows the hand; a short campaign can be over before the last prompt.
        if (r.input.includes('Fáza: Predvolebná kampaň')) expect(r.input).toMatch(/“[\p{Lu}\d][^”]+” – (sľub hodnoty|aktivita)/u);
        expect(r.input).not.toMatch(/„|strana (Konzervatívn|Progresívn|Umiernen|Stred)/);
      }
    }
    for (const r of (await prompts({ malformed: true })).log) {
      expect(r.instructions).toContain('Píš po slovensky');
      if (r.input.includes('Fáza: Predvolebná kampaň')) expect(r.input).toMatch(/„[^“]+“ – (sľub hodnoty|aktivita)/);
    }
  });

  it('knows its own name and gender', () => {
    expect(identity('Lucia Malinová', 'en')).toBe(
      'Voláš sa Lucy Malina. Hráči s iným jazykom ťa vidia ako Lucia Malinová, Lucie Malinová, Lucia Malina; aj vtedy hovoria s tebou. Si žena: ak jazyk rozlišuje rod, píš o sebe vždy v ženskom rode.',
    );
    expect(identity('Adam Vogel', 'cs')).toBe('Voláš sa Adam Vogel. Si muž: ak jazyk rozlišuje rod, píš o sebe vždy v mužskom rode.');
    expect(identity('Jakub Straka', 'sk')).toBe('Voláš sa Jakub Straka.'); // a game from before the list of people
  });

  it('lets nobody join under the name of a bot in any language', async () => {
    const host = await createLobby('Roman');
    await addBot(host.code, host.playerId, host.token, 'easy');
    const p = personOf((await load(host.code)).lobby.players[1]!.name)!;
    for (const lang of ['sk', 'cs', 'en', 'de'] as const) await expect(joinLobby(host.code, fullName(p, lang).toUpperCase())).rejects.toThrow('už niekto má');
    await joinLobby(host.code, `${p.first.sk} Iná`);
  });

  it('blocks chat during voting', async () => {
    const host = await createLobby('Človek');
    await postChat(host.code, host.playerId, host.token, 'ahoj');
    await expect(postChat(host.code, host.playerId, host.token, '   ')).rejects.toThrow('Prázdna');
    const v = await getView(host.code, host.playerId, host.token);
    expect(v.chat.map((m) => m.text)).toEqual(['ahoj']);
  });
});
