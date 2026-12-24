import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from '@/engine/cards';
import type { Action } from '@/engine/engine';
import { nextRandom } from '@/engine/rng';
import { STYLES, StrategyBot } from '@/engine/strategy';
import { TRANSLATED, translated } from '@/i18n/testing';
import { sk, type Text } from '@/i18n/text';
import {
  CHAPTERS,
  ME,
  STEPS,
  act,
  back,
  choose,
  finishStep,
  flush,
  hint,
  isDone,
  jump,
  move,
  next,
  openTurn,
  passTurn,
  playToEnd,
  pointSources,
  startRun,
  stepOf,
  textOf,
  waitsForClock,
  watchTurn,
  type Run,
} from './scenario';

const NOW = 1_000_000;
const me = (r: Run) => r.s.players.find((p) => p.id === ME)!;
/** All texts of the current step. */
const read = (r: Run) => {
  const x = textOf(r);
  return say(x.title, ...x.lines, ...x.body, ...(stepOf(r).task ? [stepOf(r).task!(r.s)] : []));
};
/** Texts in Slovak; fails when one of them lacks a translation. */
const say = (...texts: Text[]) => {
  for (const { lang } of TRANSLATED) expect(texts.map((t) => translated(lang, t)).join('\n')).not.toMatch(/undefined|NaN|\[object|[{}]/);
  return texts.map(sk).join('\n');
};
/** What the player hears about a move that the step does not allow. */
const refusal = (r: Run, a: Action) => {
  const x = act(r, a);
  return typeof x === 'string' || 'k' in x ? say(x) : 'allowed';
};
const at = (id: string) => jump(NOW, (st) => st.id === id);

describe('tutorial script', () => {
  it('runs from the first step to the free years with the suggested moves', () => {
    let r = flush(startRun(NOW), true);
    const ids: string[] = [];
    while (r.i < STEPS.length - 1) {
      ids.push(stepOf(r).id);
      expect(read(r)).not.toMatch(/undefined|NaN|\[object/);
      r = finishStep(r);
      expect(isDone(r), stepOf(r).id).toBe(true);
      r = flush(next(r), true);
    }
    expect(stepOf(r).id).toBe('free');
    expect(r.s.gov!.year).toBe(3);
    // The rules the texts talk about really happened.
    expect(ids).toEqual(expect.arrayContaining(['criticize', 'opp-result', 'opp-caucus', 'y1-vote3', 'y2-vote0']));
    expect(r.s.gov!.promises['individualisti-7']!.done).toBe(true);
    expect(me(r).seats).toBe(5);
  });

  it('says nothing about the government part before the elections are over', () => {
    const scoring = /vlád|koalíc|opozíc|kritik|antikampa|hlasu|hlasov|parlament|premiér|výbor|bodov za|získaš .* b\./i;
    let r = flush(startRun(NOW), true);
    for (; stepOf(r).chapter < 2; r = flush(next(finishStep(r)), true)) if (stepOf(r).id !== 'welcome') expect(read(r), stepOf(r).id).not.toMatch(scoring);
    expect(r.s.campaign).toBeFalsy();
    expect(stepOf(r).id).toBe('election');
    // Every way of scoring is explained before the first decision of the government part.
    const order = STEPS.map((st) => st.id);
    for (const id of ['goal-own', 'goal-gain', 'goal-lose', 'goal-opposition']) expect(order.indexOf(id)).toBeLessThan(order.indexOf('propose'));
  });

  it('shows every move of a rival on its own and explains it', () => {
    let r = startRun(NOW);
    const turns: string[] = [];
    while (r.i < STEPS.length - 1) {
      const st = stepOf(r);
      for (let k = 0; r.queue.length; k++) {
        const before = r;
        expect(textOf(r).title).not.toBe('');
        r = flush(r);
        const plays = (r.s.campaign?.plays?.at(-1)?.id ?? 0) - (before.s.campaign?.plays?.at(-1)?.id ?? 0);
        // One card or one line at a time; only votes, which are secret, are cast together.
        if (st.spot && r.s.campaign) expect([k, plays], st.id).toEqual([0, 1]);
        if (st.who && !st.spot) expect(r.lines.length - before.lines.length, st.id).toBeLessThanOrEqual(1);
      }
      if (st.who) {
        turns.push(st.id);
        const x = textOf(r);
        expect(x.body.length + x.lines.length, st.id).toBeGreaterThan(0);
        if (!st.spot) expect(x.lines.length, st.id).toBeGreaterThan(0);
      }
      r = next(finishStep(r));
    }
    // Four rounds of the campaign, the committees of two years and the critics.
    expect(turns).toEqual([
      ...[1, 2, 3, 4].flatMap((n) => ['b', 'c', 'd'].map((p) => p + n)),
      ...['b-place', 'c-place', 'd-place', 'c-critic', 'd-critic', 'b-place2', 'c-place2', 'd-place2'],
    ]);
    const lines = (id: string) => textOf(at(id)).lines.map((l) => say(l));
    expect(lines('b-place')[0]).toBe('Prijíma tvojho poslanca na sľub Zrušenie štátnej zdravotnej poisťovne (1 z 3).');
    expect(lines('d-critic')).toEqual(['Odstraňuje tvojho poslanca z Luciinho sľubu Zrušenie štátnej zdravotnej poisťovne.']);
  });

  it('keeps the player from playing anything else than the step asks for', () => {
    const t1 = at('t1');
    expect(refusal(t1, { type: 'play', cardId: 'individualisti-2', cells: [] })).toMatch(/Zavedenie rovnej dane/);
    expect(refusal(at('board'), { type: 'play', cardId: 'individualisti-6', cells: [12, 16] })).toMatch(/Ďalej/);
    expect(refusal(at('t3'), { type: 'play', cardId: 'individualisti-4', target: 'b' })).toMatch(/Nina/);
    expect(refusal(at('propose'), { type: 'propose', members: [ME, 'c', 'd'], premier: ME })).toMatch(/Luciou/);
    expect(act(at('opp-play'), { type: 'ready', ready: true })).toMatch(/kartu opozície/);
  });

  it('lets the player put the first voters on any two cells of the spectrum, and the story still holds', () => {
    const t1 = at('t1');
    const spec = [4, 8, 9, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23, 24];
    const nina = [0, 5, 6, 10, 11, 12, 15, 16, 17, 18, 20, 21, 22, 23, 24];
    const pairs = spec.flatMap((a, i) => spec.slice(i + 1).map((b) => [a, b]));
    let spared = 0;
    for (const cells of pairs) {
      const placed = act(t1, { type: 'play', cardId: 'individualisti-6', cells });
      if (typeof placed === 'string' || 'k' in placed) throw new Error(`${cells}: ${sk(placed)}`);
      const count = (r: Run, id?: string) => r.s.board.filter((x) => (id ? x === id : x)).length;
      let r = placed;
      const to = (id: string) => {
        while (stepOf(r).id !== id) r = flush(next(finishStep(r)), true);
      };
      to('b1');
      // "On the right side, where your spectrums overlap": Lucia never leaves the player's spectrum.
      expect(spec.filter((c) => r.s.board[c] === 'b')).toHaveLength(2);
      to('d1');
      const hit = cells.some((c) => nina.includes(c));
      if (!hit) spared++;
      expect(count(r, ME)).toBe(hit ? 1 : 2);
      expect(count(r, 'd')).toBe(1);
      expect(read(r)).toMatch(hit ? /Nina ti berie voliča/ : /Nina berie voliča Lucii[^]*Na tvojich voličov nedosiahne/);
      to('t2');
      expect(spec.filter((c) => r.s.board[c] && r.s.board[c] !== ME).length).toBeGreaterThanOrEqual(2);
      to('d2');
      expect(spec.filter((c) => r.s.board[c] === 'd').length).toBeLessThanOrEqual(1);
      to('b4');
      expect(count(r)).toBe(12);
      to('t5');
      expect(count(r)).toBe(14);
      to('election');
      expect(r.s.campaign).toBeFalsy();
    }
    expect([pairs.length, spared]).toEqual([105, 15]);
  });

  it('never gets stuck when the player chooses freely within the steps', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const rng = { rng: seed };
      const rand = () => nextRandom(rng);
      const pick = <T>(list: T[]): T => list[Math.floor(rand() * list.length)]!;
      const some = (list: number[], n: number) => [...list].sort(() => rand() - 0.5).slice(0, n);
      const choice = (r: Run): Action => {
        const st = stepOf(r);
        const wanted = st.auto!(r.s);
        const spec = [4, 8, 9, 12, 13, 14, 16, 17, 18, 19, 20, 21, 22, 23, 24];
        if (wanted.type === 'play' && wanted.cells) {
          const convince = CARD_BY_ID[wanted.cardId]!.effects[0]!.op === 'convince';
          const free = spec.filter((c) => (convince ? r.s.board[c] && r.s.board[c] !== ME : !r.s.board[c]));
          return { ...wanted, cells: some(free, wanted.cells.length) };
        }
        if (wanted.type === 'vote') return { type: 'vote', yes: rand() < 0.5 };
        if (wanted.type === 'order') return { type: 'order', cardIds: [...wanted.cardIds].sort(() => rand() - 0.5) };
        if (st.id === 'criticize' && rand() < 0.3) return { type: 'skipCriticize' };
        if (st.id === 'opp-play' && !r.s.gov!.opp[ME]?.count) return { type: 'setOpposition', card: pick(['kritika', 'antikampan']), count: 1 + Math.floor(rand() * 2) };
        return wanted;
      };
      let r = flush(startRun(NOW), true);
      for (let k = 0; k < 400 && r.i < STEPS.length - 1; k++) {
        expect(read(r)).not.toMatch(/undefined|NaN/);
        if (stepOf(r).allow && !isDone(r)) {
          const n = act(r, choice(r));
          if (typeof n === 'string' || 'k' in n) throw new Error(`${stepOf(r).id}: ${sk(n)}`);
          r = n;
        } else r = flush(next(r), true);
      }
      expect(stepOf(r).id, `seed ${seed}`).toBe('free');
    }
  });

  it('plays the free years to the end in both roles, with every turn of a rival explained', () => {
    const start = at('free');
    const kinds = new Set<string>();
    for (const role of ['coalition', 'opposition'] as const)
      for (let seed = 1; seed <= 25; seed++) {
        const rng = { rng: seed };
        const mine = new StrategyBot(STYLES.easy!, () => nextRandom(rng));
        let r = choose(start, role);
        const seen = new Set<string>();
        let n = 0;
        while (r.s.phase !== 'ended') {
          expect(n++, `${role} ${seed} ${r.s.gov!.step}`).toBeLessThan(400);
          if (r.turn) {
            const before = r;
            r = r.turn.over ? passTurn(r) : watchTurn(r);
            if (before.turn!.over) continue;
            // Nothing happens unseen: every move adds a line (an answer joins the offer), and the phase waits for the player.
            const [was, is] = [before.turn!.lines, r.turn!.lines];
            expect(is.length === was.length + 1 || (is.length === was.length && say(...is).length > say(...was).length)).toBe(true);
            expect(is.length).toBeLessThanOrEqual(6);
            expect(r.s.gov!.step).toBe(before.s.gov!.step);
            expect(say(r.turn!.title, ...r.turn!.lines)).not.toMatch(/undefined|NaN|null/);
            if (r.turn!.over && r.turn!.by && r.s.gov!.step === 'committees') seen.add(`${r.s.gov!.year}${r.turn!.by}`);
            r.turn!.lines.forEach((l) => kinds.add(sk(l).split(' ')[0]!));
            continue;
          }
          const h = hint(r.s);
          expect(say(h.title, ...h.body)).not.toMatch(/undefined|NaN/);
          const a = mine.act(r.s, ME);
          if (!a) expect(waitsForClock(r.s)).toBe(true);
          r = openTurn(move(r, a ? { by: ME, action: a } : { clock: true }));
        }
        expect([...seen].sort()).toEqual(['3b', '3c', '3d', '4b', '4c', '4d']);
        const src = pointSources(r.s);
        expect(src.seats + src.own + src.votes + src.opposition).toBe(me(r).points);
      }
    expect([...kinds]).toEqual(expect.arrayContaining(['Pridáva', 'Prijíma', 'Odmieta', 'Kladie', 'Určuje', 'Tento']));
  });

  it('can be finished at once, walked back and entered at any chapter', () => {
    const free = at('free');
    expect(playToEnd(free.s, free.t).phase).toBe('ended');
    const t2 = at('t2');
    const again = back(next(finishStep(t2)));
    expect([stepOf(again).id, again.s]).toEqual(['t2', t2.s]);
    CHAPTERS.forEach((_, k) => {
      const r = jump(NOW, (st) => st.chapter === k);
      expect(r.i).toBe(STEPS.findIndex((st) => st.chapter === k));
    });
  });
});
