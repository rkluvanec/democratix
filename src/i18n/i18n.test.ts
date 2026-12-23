import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { apply, createGame, tick } from '@/engine/engine';
import { STYLES, StrategyBot } from '@/engine/strategy';
import { EN } from './en';
import { list, msg, render, sk } from './text';
import { collect, english } from './testing';

const { keys, seen, loose } = collect(resolve(__dirname, '..'));
/** Names of the values that a text shows: {name} and {name|one|many}. */
const values = (t: string) => [...new Set([...t.matchAll(/\{(\w+)/g)].map((m) => m[1]!))].sort().join();

describe('translations', () => {
  it('keeps every Slovak text translatable', () => {
    expect(loose).toEqual([]);
  });

  it('has an English text for every Slovak one, with the same values', () => {
    expect([...keys].filter(([k]) => !EN[k]).map(([k, at]) => `${at} ${k}`)).toEqual([]);
    expect([...keys].filter(([k]) => EN[k] && values(k) !== values(EN[k]!)).map(([k]) => k)).toEqual([]);
  });

  it('has no English text that nothing uses', () => {
    expect(Object.keys(EN).filter((k) => !keys.has(k) && !seen.has(k))).toEqual([]);
  });

  it('puts values, lists and plurals into both languages', () => {
    const t = msg('{who} získava {n} {n|voliča|voličov}', { who: 'Ema', n: 1 });
    expect([sk(t), english(t)]).toEqual(['Ema získava 1 voliča', 'Ema gains 1 voter']);
    const mps = (n: number) => msg('{n} {n|poslanec|poslanci|poslancov}', { n });
    expect([0, 1, 2, 4, 5].map((n) => sk(mps(n)))).toEqual(['0 poslancov', '1 poslanec', '2 poslanci', '4 poslanci', '5 poslancov']);
    expect([0, 1, 2].map((n) => english(mps(n)))).toEqual(['0 MPs', '1 MP', '2 MPs']);
    expect(english(msg('Vzniká koalícia: {parties}. Premiér: {premier}', { parties: list(['A', 'B']), premier: 'A' }))).toBe(
      'A coalition is formed: A, B. Prime minister: A',
    );
    expect(sk({ ...msg('určuje poradie: {cards}.', { cards: 'X' }), up: true })).toBe('Určuje poradie: X.');
  });

  it('leaves names written by players alone, even when they look like a text of the game', () => {
    expect(english(msg('{who} získava voliča', { who: 'Stred' }))).toBe('Stred gains a voter');
    expect(render('en', EN, msg('{who} {what}', { who: '{n}', what: 'x' }))).toBe('{n} x');
  });

  it('tells whole games in English', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const styles = Object.values(STYLES);
      const n = 3 + (seed % 3);
      let s = createGame(Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` })), { seed, now: 0 });
      const bots = s.players.map((p, i) => ({ id: p.id, bot: new StrategyBot(styles[(seed + i) % styles.length]!) }));
      for (let k = 0; k < 3000 && s.phase !== 'ended'; k++) {
        const x = bots.map(({ id, bot }) => ({ id, a: bot.act(s, id) })).find((y) => y.a);
        s = x ? apply(s, x.id, x.a!, k) : tick(s, s.deadline ?? k);
        for (const l of s.log) expect(l.text ? sk(l.text) : l.msg).toBe(l.msg);
        for (const lp of s.campaign?.plays ?? []) lp.result.forEach(english);
      }
      expect(s.phase).toBe('ended');
      expect(s.log.map((l) => english(l.text ?? l.msg)).join()).not.toMatch(/undefined|NaN|\{/);
    }
  });
});
