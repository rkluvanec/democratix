import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from '@/engine/cards';
import type { Action } from '@/engine/engine';
import { nextRandom } from '@/engine/rng';
import { STYLES, StrategyBot } from '@/engine/strategy';
import {
  CHAPTERS,
  ME,
  STEPS,
  act,
  back,
  easyMove,
  finishStep,
  flush,
  hint,
  isDone,
  jump,
  move,
  next,
  playToEnd,
  pointSources,
  setRoles,
  startRun,
  stepOf,
  waitsForClock,
  type Run,
} from './scenario';

const NOW = 1_000_000;
const me = (r: Run) => r.s.players.find((p) => p.id === ME)!;
/** All texts of the current step. */
const read = (r: Run) => [stepOf(r).title(r.s), ...stepOf(r).body(r.s), stepOf(r).task?.(r.s) ?? ''].join('\n');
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

  it('keeps the player from playing anything else than the step asks for', () => {
    const t1 = at('t1');
    expect(act(t1, { type: 'play', cardId: 'individualisti-2', cells: [] })).toMatch(/Zavedenie rovnej dane/);
    expect(act(at('board'), { type: 'play', cardId: 'individualisti-6', cells: [12, 16] })).toMatch(/Ďalej/);
    expect(act(at('t3'), { type: 'play', cardId: 'individualisti-4', target: 'b' })).toMatch(/Nina/);
    expect(act(at('propose'), { type: 'propose', members: [ME, 'c', 'd'], premier: ME })).toMatch(/Luciou/);
    expect(act(at('opp-play'), { type: 'ready', ready: true })).toMatch(/kartu opozície/);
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
          const free = st.cells?.(r.s) ?? spec.filter((c) => (convince ? r.s.board[c] && r.s.board[c] !== ME : !r.s.board[c]));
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
          if (typeof n === 'string') throw new Error(`${stepOf(r).id}: ${n}`);
          r = n;
        } else r = flush(next(r), true);
      }
      expect(stepOf(r).id, `seed ${seed}`).toBe('free');
    }
  });

  it('plays the free years to the end in both roles, with advice for every moment', () => {
    const start = at('free');
    for (const role of ['coalition', 'opposition'] as const)
      for (let seed = 1; seed <= 25; seed++) {
        const rng = { rng: seed };
        const mine = new StrategyBot(STYLES.easy!, () => nextRandom(rng));
        let r = move(start, { set: (s) => setRoles(s, role) });
        let n = 0;
        while (r.s.phase !== 'ended') {
          expect(n++, `${role} ${seed} ${r.s.gov!.step}`).toBeLessThan(400);
          const h = hint(r.s);
          expect([h.title, ...h.body].join()).not.toMatch(/undefined|NaN/);
          const rival = easyMove(r.s);
          const a = rival ? null : mine.act(r.s, ME);
          if (!rival && !a) expect(waitsForClock(r.s)).toBe(true);
          r = move(r, rival ?? (a ? { by: ME, action: a } : { clock: true }));
        }
        const src = pointSources(r.s);
        expect(src.seats + src.own + src.votes + src.opposition).toBe(me(r).points);
      }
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
