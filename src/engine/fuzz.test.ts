// Adversarial tests: random and malformed actions from every player at any time.
// The engine must reject bad input with GameError, keep its invariants and always reach the end.
import { describe, expect, it } from 'vitest';
import { botAction } from './bot';
import { CARD_BY_ID } from './cards';
import { apply, createGame, GameError, tick, type Action } from './engine';
import { nextRandom } from './rng';
import { FIGURES_PER_PLAYER, TOTAL_VOTERS, type GameState } from './state';
import { viewFor } from './view';

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Hráč ${i}` }));
const CARD_IDS = Object.keys(CARD_BY_ID);
const NASTY = ['__proto__', 'constructor', 'prototype', 'toString', '', 'x'.repeat(5000), 'p9', '../../etc', '<script>'];

function junk(s: GameState, rand: () => number): unknown {
  const pick = <T>(a: T[]) => a[Math.floor(rand() * a.length)]!;
  // Mostly ids that exist in this game (cards in hands, promises, requests, players), so that
  // plausible-but-wrong actions reach the rules, not only the shape check.
  const live = [
    ...s.players.flatMap((p) => [p.id, ...p.hand, ...p.promises, ...p.discard.slice(0, 2)]),
    ...Object.keys(s.gov?.promises ?? {}),
    ...(s.gov?.requests ?? []).map((r) => r.id),
  ];
  const anyId = () => (rand() < 0.8 && live.length ? pick(live) : pick([...CARD_IDS, ...NASTY]));
  const anyNum = () => (rand() < 0.8 ? Math.floor(rand() * 25) : pick([25, -1, 1.5, NaN, Infinity, 1e9, '3' as unknown as number]));
  const types = ['chooseExtra', 'play', 'discard', 'autoVoter', 'reorder', 'pickFromDeck', 'removeOwn', 'propose', 'skipProposal',
    'voteProposal', 'place', 'unplace', 'respond', 'setOpposition', 'ready', 'criticize', 'skipCriticize', 'order', 'vote', 'nonsense'];
  const shapes: (() => unknown)[] = [
    () => null,
    () => 'play',
    () => [],
    () => ({}),
    () => ({ type: pick(types) }),
    () => ({ type: 'play', cardId: anyId(), cells: [anyNum(), anyNum()], target: anyId(), pick: anyId() }),
    () => ({ type: 'play', cardId: anyId(), cells: 'abc' }),
    () => ({ type: 'play', cardId: anyId(), cells: [3, 3] }),
    () => ({ type: 'play', cardId: anyId(), target: anyId(), sub: { cells: [anyNum()], sub: { cells: [1] } } }),
    () => ({ type: 'discard', cardId: anyId() }),
    () => ({ type: 'autoVoter', cell: anyNum() }),
    () => ({ type: 'reorder', order: [anyId(), anyId()] }),
    () => ({ type: 'pickFromDeck', cardId: anyId() }),
    () => ({ type: 'removeOwn', cells: [anyNum(), anyNum()] }),
    () => ({ type: 'propose', members: [anyId(), anyId(), anyId()], premier: anyId() }),
    () => ({ type: 'voteProposal', accept: pick([true, false, 'yes', 1]) }),
    () => ({ type: pick(['place', 'unplace']), cardId: anyId() }),
    () => ({ type: 'respond', requestId: anyId(), accept: pick([true, false]) }),
    () => ({ type: 'setOpposition', card: pick(['kritika', 'antikampan', null, 'x']), count: anyNum() }),
    () => ({ type: 'ready', ready: pick([true, false, 'no']) }),
    () => ({ type: 'criticize', cardId: anyId(), target: anyId() }),
    () => ({ type: 'order', cardIds: [anyId(), anyId(), anyId()] }),
    () => ({ type: 'vote', yes: pick([true, false, 0]) }),
  ];
  return pick(shapes)();
}

/** Invariants that must hold after every step. */
function check(s: GameState, deckSize: Map<string, number>) {
  expect(s.phase === 'ended' || s.deadline !== null).toBe(true); // otherwise nothing ever moves on
  const onBoard = s.board.filter(Boolean).length;
  expect(onBoard).toBeLessThanOrEqual(TOTAL_VOTERS);
  for (const owner of s.board) if (owner) expect(s.players.some((p) => p.id === owner)).toBe(true);
  for (const p of s.players) {
    expect(Number.isInteger(p.points)).toBe(true);
    if (s.phase === 'campaign') {
      expect(p.supply + s.board.filter((c) => c === p.id).length).toBe(FIGURES_PER_PLAYER);
      expect(p.supply).toBeGreaterThanOrEqual(0);
      const cards = p.hand.length + p.deck.length + p.discard.length + p.promises.length;
      const pending = s.campaign?.pending?.type === 'reorder' && s.campaign.pending.player === p.id ? 0 : 0;
      expect(cards + pending).toBe(deckSize.get(p.id));
      expect(new Set([...p.hand, ...p.deck, ...p.discard, ...p.promises]).size).toBe(cards);
    }
  }
  if (s.phase === 'coalition' || s.phase === 'government' || s.phase === 'ended') {
    expect(s.players.reduce((a, p) => a + p.seats, 0)).toBeLessThanOrEqual(TOTAL_VOTERS);
  }
  if (s.gov) {
    for (const pr of Object.values(s.gov.promises)) {
      const total = Object.values(pr.staff).reduce((a, b) => a + b, 0);
      expect(total).toBeLessThanOrEqual(CARD_BY_ID[pr.cardId]!.value ?? 1);
      for (const n of Object.values(pr.staff)) expect(n).toBeGreaterThanOrEqual(0);
      // At most one new poslanec per player and promise each year.
      for (const [pid, n] of Object.entries(pr.staff)) expect(n - (pr.yearStart[pid] ?? 0)).toBeLessThanOrEqual(1);
    }
    for (const p of s.players) {
      const placed =
        Object.values(s.gov.promises).reduce((a, pr) => a + (pr.staff[p.id] ?? 0), 0) +
        (s.gov.opp[p.id]?.count ?? 0) +
        s.gov.requests.filter((r) => r.from === p.id).length;
      expect(placed).toBeLessThanOrEqual(p.seats);
    }
  }
}

function deckSizes(s: GameState) {
  return new Map(s.players.map((p) => [p.id, p.hand.length + p.deck.length + p.discard.length + p.promises.length]));
}

describe('adversarial play', () => {
  it('rejects malformed and out-of-turn actions without changing the state, and always finishes', { timeout: 60_000 }, () => {
    let games = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const r = { rng: seed * 7919 };
      const rand = () => nextRandom(r);
      let s = createGame(players(3 + (seed % 3)), { seed, now: 0 });
      let sizes: Map<string, number> | null = s.phase === 'campaign' ? deckSizes(s) : null;
      let now = 0;
      for (let step = 0; step < 6000 && s.phase !== 'ended'; step++) {
        const who = s.players[Math.floor(rand() * s.players.length)]!.id;
        const roll = rand();
        const before = JSON.stringify(s);
        if (roll < 0.45) {
          const a = junk(s, rand);
          try {
            s = apply(s, who, a as Action, now);
          } catch (e) {
            if (!(e instanceof GameError)) throw new Error(`${(e as Error).message} for ${JSON.stringify(a).slice(0, 200)} in ${s.phase}/${s.gov?.step ?? ''}`);
            expect(JSON.stringify(s)).toBe(before); // a refused action changes nothing
          }
        } else if (roll < 0.9) {
          const a = botAction(s, who, rand);
          if (a) s = apply(s, who, a, now);
        } else {
          now = s.deadline ?? now; // everybody is away: time runs out
          s = tick(s, now);
        }
        now += 50;
        if (!sizes && s.phase === 'campaign') sizes = deckSizes(s);
        check(s, sizes ?? new Map());
        // Hidden information never leaks into another player's view.
        if (step % 50 === 0) {
          const v = viewFor(s, 'p0');
          for (const p of v.players.filter((x) => x.id !== 'p0')) {
            expect(p.hand).toBeUndefined();
            expect(p.deck).toBeUndefined();
          }
          if (v.gov) for (const [pid, o] of Object.entries(v.gov.opp)) if (pid !== 'p0') expect(o.card).toBeNull();
          if (v.gov) expect('votes' in v.gov).toBe(false); // parliament votes stay secret until resolved
        }
      }
      expect(s.phase).toBe('ended');
      games++;
    }
    expect(games).toBe(60);
  });

  it('a game where nobody ever acts still ends by timers alone', () => {
    for (const n of [3, 4, 5]) {
      let s = createGame(players(n), { seed: n, now: 0 });
      for (let i = 0; i < 2000 && s.phase !== 'ended'; i++) s = tick(s, s.deadline!);
      expect(s.phase).toBe('ended');
    }
  });
});
