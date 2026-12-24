import { describe, expect, it } from 'vitest';
import { apply, createGame, tick, type Action } from './engine';
import { nextRandom } from './rng';
import type { GameState } from './state';
import { STYLES, StrategyBot, goalDelta } from './strategy';

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Hráč ${i + 1}` }));

describe('bot votes in parliament', () => {
  it('never support a promise that gives the bot nothing or costs it points, unless it is a coalition partner', { timeout: 30_000 }, () => {
    const styles = Object.keys(STYLES);
    let checked = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const n = 3 + (seed % 3);
      const r = { rng: seed * 7919 };
      const rand = () => nextRandom(r);
      const bots = players(n).map((_, i) => new StrategyBot(STYLES[styles[(seed + i) % styles.length]!]!, rand));
      let s: GameState = createGame(players(n), { seed });
      let now = 0;
      for (let step = 0; step < 20_000 && s.phase !== 'ended'; step++) {
        let acted = false;
        for (let i = 0; i < n; i++) {
          const pid = `p${i}`;
          const a: Action | null = bots[i]!.act(s, pid);
          if (!a) continue;
          if (a.type === 'vote' && a.yes) {
            const g = s.gov!;
            const pr = g.promises[g.agenda[g.voteIdx]!]!;
            const me = s.players[i]!;
            const owner = s.players.find((p) => p.id === pr.owner)!;
            if (owner.id !== pid) {
              const d = goalDelta(me, pr.cardId);
              const partner = me.role === 'coalition' && owner.role === 'coalition';
              expect(d, `${bots[i]!.style.name} votes for ${pr.cardId}`).toBeGreaterThanOrEqual(0);
              if (d === 0) expect(partner, `${bots[i]!.style.name} supports a neutral promise of a non-partner`).toBe(true);
              checked++;
            }
          }
          s = apply(s, pid, a, now);
          acted = true;
          break;
        }
        if (!acted) {
          now = Math.max(now, s.deadline ?? now);
          s = tick(s, now);
        }
      }
      expect(s.phase).toBe('ended');
    }
    expect(checked).toBeGreaterThan(20);
  });
});
