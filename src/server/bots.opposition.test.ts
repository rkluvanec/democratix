import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StrategyBot, STYLES } from '@/engine/strategy';
import { runBots } from './bots';
import { act, addBot, createLobby, startGame } from './games';
import type { LlmCall } from './llm';
import { load } from './rows';

describe('opposition card picked by the model', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1_800_000_000_000);
    process.env.OPENAI_API_KEY = 'test';
  });
  afterEach(() => {
    vi.useRealTimers();
    delete process.env.OPENAI_API_KEY;
  });

  it('is asked once a year even when it differs from the heuristic, and stays', async () => {
    const host = await createLobby('Roman');
    for (let i = 0; i < 4; i++) await addBot(host.code, host.playerId, host.token, 'medium');
    await startGame(host.code, host.playerId, host.token);
    const asked: Record<string, number> = {};
    // Always the opposite of the recommended opposition card.
    const llm: LlmCall = async (req) => {
      const opp = req.input.includes('Ktorú opozičnú aktivitu');
      if (opp) {
        const s = (await load(host.code)).state!;
        const key = `${s.gov!.year}`;
        asked[key] = (asked[key] ?? 0) + 1;
      }
      return { choice: opp ? 1 : 0, say: '', notes: '' };
    };
    const human = new StrategyBot(STYLES.builder!);
    let kritika = 0;
    for (let i = 0; i < 2000; i++) {
      await runBots(host.code, llm, 5_000);
      const s = (await load(host.code)).state!;
      if (s.phase === 'ended') break;
      kritika += Object.values(s.gov?.revealed ?? {}).filter((o) => o.card === 'kritika').length;
      const a = human.act(s, host.playerId);
      if (a) await act(host.code, host.playerId, host.token, a);
      else vi.setSystemTime((s.deadline ?? Date.now()) + 1);
    }
    expect((await load(host.code)).state!.phase).toBe('ended');
    // At most 4 bots; one more question only when the number of free poslanci changes.
    for (const n of Object.values(asked)) expect(n).toBeLessThanOrEqual(8);
    expect(kritika).toBeGreaterThan(0);
  });
});
