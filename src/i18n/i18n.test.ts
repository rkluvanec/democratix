import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CARDS } from '@/engine/cards';
import { apply, createGame, tick } from '@/engine/engine';
import { STYLES, StrategyBot } from '@/engine/strategy';
import { EN } from './en';
import { FACES } from './faces';
import { FIRST_NAMES, PEOPLE, SURNAMES, fullName, nameForms, namesIn, rename } from './people';
import { list, msg, render, sk } from './text';
import { TRANSLATED, collect, translated } from './testing';

const { keys, seen, loose } = collect(resolve(__dirname, '..'));
/** Names of the values that a text shows: {name} and {name|one|many}. */
const values = (t: string) => [...new Set([...t.matchAll(/\{(\w+)/g)].map((m) => m[1]!))].sort().join();
const english = (t: Parameters<typeof sk>[0]) => translated('en', t);

describe('translations', () => {
  it('keeps every Slovak text translatable', () => {
    expect(loose).toEqual([]);
  });

  describe.each(TRANSLATED)('$lang', ({ lang, dict }) => {
    it('has a text for every Slovak one, with the same values', () => {
      expect([...keys].filter(([k]) => !dict[k]).map(([k, at]) => `${at} ${k}`)).toEqual([]);
      expect([...keys].filter(([k]) => dict[k] && values(k) !== values(dict[k]!)).map(([k]) => k)).toEqual([]);
    });

    it('has no text that nothing uses', () => {
      expect(Object.keys(dict).filter((k) => !keys.has(k) && !seen.has(k) && !(k in namesIn(lang)))).toEqual([]);
    });

    it('has its own cards, each with its own name', () => {
      const { titles } = FACES[lang]!;
      expect(Object.keys(titles).sort()).toEqual(CARDS.map((c) => c.id).sort());
      const names = CARDS.map((c) => dict[c.name]!);
      expect(new Set(names).size).toBe(CARDS.length);
      expect(names.filter((n) => /\||- /.test(n))).toEqual([]);
    });
  });

  it('puts values, lists and plurals into all languages', () => {
    const t = msg('{who} získava {n} {n|voliča|voličov}', { who: 'Ema', n: 1 });
    expect([sk(t), ...TRANSLATED.map(({ lang }) => translated(lang, t))]).toEqual([
      'Ema získava 1 voliča',
      'Ema získává 1 voliče',
      'Ema gains 1 voter',
      'Ema gewinnt 1 Wähler',
    ]);
    const mps = (n: number) => msg('{n} {n|poslanec|poslanci|poslancov}', { n });
    expect([0, 1, 2, 4, 5].map((n) => sk(mps(n)))).toEqual(['0 poslancov', '1 poslanec', '2 poslanci', '4 poslanci', '5 poslancov']);
    expect([0, 1, 2, 4, 5].map((n) => translated('cs', mps(n)))).toEqual(['0 poslanců', '1 poslanec', '2 poslanci', '4 poslanci', '5 poslanců']);
    expect([0, 1, 2].map((n) => english(mps(n)))).toEqual(['0 MPs', '1 MP', '2 MPs']);
    expect([0, 1, 2, 5].map((n) => translated('de', mps(n)))).toEqual(['0 Abgeordnete', '1 Abgeordneter', '2 Abgeordnete', '5 Abgeordnete']);
    expect(english(msg('Vzniká koalícia: {parties}. Premiér: {premier}', { parties: list(['A', 'B']), premier: 'A' }))).toBe(
      'A coalition is formed: A, B. Prime minister: A',
    );
    expect(sk({ ...msg('určuje poradie: {cards}.', { cards: 'X' }), up: true })).toBe('Určuje poradie: X.');
  });

  it('joins names of cards that are divided on the card', () => {
    expect(translated('de', 'Olympijská medaila')).toBe('Olympiamedaille');
    expect(translated('de', 'Zrušenie dane z obchodu s kryptomenami')).toBe('Keine Steuern auf Kryptohandel');
    expect(translated('en', 'Spomienkový optimizmus')).toBe('Rose-tinted nostalgia');
  });

  it('leaves names written by players alone, even when they look like a text of the game', () => {
    expect(english(msg('{who} získava voliča', { who: 'Stred' }))).toBe('Stred gains a voter');
    expect(render('en', EN, msg('{who} {what}', { who: '{n}', what: 'x' }))).toBe('{n} x');
  });

  it('has people whose names work in every language', () => {
    const plain = (n: string) => n.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    const forms = (n: (typeof FIRST_NAMES)[number]) => [...new Set(Object.values(n.first).map(plain))];
    // No two first names or surnames look the same, whichever language each player reads.
    const words = [...FIRST_NAMES.flatMap(forms), ...Object.keys(SURNAMES).map(plain)];
    expect(new Set(words).size).toBe(words.length);
    for (const n of FIRST_NAMES) for (const f of forms(n)) expect(f.replace('ph', 'f')[0]).toBe(plain(n.first.sk)[0]); // Philip is Filip
    for (const [last, real] of Object.entries(SURNAMES)) {
      expect(last).toMatch(/^[A-Z][a-z]*[^eiouy]$/); // the same everywhere, "ová" can be added
      for (const n of real) expect(FIRST_NAMES.map((x) => x.first.sk)).toContain(n);
    }
    for (const p of PEOPLE) {
      expect(fullName(p, 'sk').endsWith('ová')).toBe(p.female);
      expect([fullName(p, 'en'), fullName(p, 'de')].join()).not.toMatch(/ová/);
      expect(fullName(p, 'sk').length).toBeLessThanOrEqual(24);
    }
    expect(PEOPLE).toHaveLength(FIRST_NAMES.length * Object.keys(SURNAMES).length - Object.values(SURNAMES).flat().length);
    expect(nameForms('Lucia Malinová')).toEqual(['Lucia Malinová', 'Lucie Malinová', 'Lucy Malina', 'Lucia Malina']);
    expect(nameForms('Štefan Hofman')).toEqual(['Štefan Hofman', 'Štěpán Hofman', 'Stephen Hofman', 'Stefan Hofman']);
    expect(PEOPLE.some((p) => fullName(p, 'en') === 'Victor Sikora')).toBe(false); // a real footballer
  });

  it('renames people only where the name stands on its own', () => {
    const names = new Map([['Lucia Malinová', 'Lucy Malina']]);
    const data = { players: [{ name: 'Lucia Malinová', seats: 3, gone: null }], log: [{ msg: 'Na ťahu: Lucia Malinová', text: msg('Na ťahu: {who}', { who: list(['Lucia Malinová', 'Ema']) }) }] };
    const out = rename(data, names);
    expect(out.players).toEqual([{ name: 'Lucy Malina', seats: 3, gone: null }]);
    expect(english(out.log[0]!.text)).toBe('Turn: Lucy Malina, Ema');
    expect(out.log[0]!.msg).toBe('Na ťahu: Lucia Malinová');
  });

  it('tells whole games in every language', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const styles = Object.values(STYLES);
      const n = 3 + (seed % 3);
      let s = createGame(Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` })), { seed, now: 0 });
      const bots = s.players.map((p, i) => ({ id: p.id, bot: new StrategyBot(styles[(seed + i) % styles.length]!) }));
      const results = new Map<string, Parameters<typeof sk>[0]>();
      for (let k = 0; k < 3000 && s.phase !== 'ended'; k++) {
        const x = bots.map(({ id, bot }) => ({ id, a: bot.act(s, id) })).find((y) => y.a);
        s = x ? apply(s, x.id, x.a!, k) : tick(s, s.deadline ?? k);
        for (const l of s.log) expect(l.text ? sk(l.text) : l.msg).toBe(l.msg);
        for (const lp of s.campaign?.plays ?? []) for (const r of lp.result) results.set(sk(r), r);
      }
      expect(s.phase).toBe('ended');
      const told = [...s.log.map((l) => l.text ?? l.msg), ...results.values()];
      for (const { lang } of TRANSLATED) expect(told.map((t) => translated(lang, t)).join()).not.toMatch(/undefined|NaN|\{/);
    }
  });
});
