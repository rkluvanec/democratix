import { describe, expect, it } from 'vitest';
import { CARDS } from './cards';
import { apply, createGame, tick, type Action } from './engine';
import { spectrum } from './orientations';
import type { GameState } from './state';

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `H${i + 1}` }));

/** 4-player campaign with p0 on turn and a controlled hand. */
function setup(hand: string[], mutate?: (s: GameState) => void): GameState {
  const drawn = createGame(players(4), { seed: 42 });
  const s = tick(drawn, drawn.deadline!);
  s.campaign!.current = 0;
  s.campaign!.dir = 1;
  s.players[0]!.hand = hand.slice();
  mutate?.(s);
  return s;
}
const p = (s: GameState, i: number) => s.players[i]!;
const play = (s: GameState, a: Omit<Extract<Action, { type: 'play' }>, 'type'>) => apply(s, 'p0', { type: 'play', ...a }, 0);

describe('card data', () => {
  it('has 8 cards per deck: 5 activities, promises 3/2/1', () => {
    expect(CARDS).toHaveLength(80);
    const soc = CARDS.filter((c) => c.deck === 'socialisti');
    expect(soc.filter((c) => c.kind === 'activity')).toHaveLength(5);
    expect(soc.filter((c) => c.kind === 'promise').map((c) => c.value)).toEqual([3, 2, 1]);
  });
});

describe('card effects', () => {
  it('reverse: previous player is next', () => {
    const s = play(setup(['socialisti-5']), { cardId: 'socialisti-5' });
    expect(s.campaign!.current).toBe(3);
    expect(s.campaign!.dir).toBe(-1);
  });
  it('chooseNext: chosen player is next', () => {
    const s = play(setup(['kolektivisti-5']), { cardId: 'kolektivisti-5', target: 'p2' });
    expect(s.campaign!.current).toBe(2);
  });
  it('blockPromise: target cannot play a promise on their turn', () => {
    const s = play(setup(['socialisti-4'], (x) => (p(x, 1).hand = ['socialisti-6', 'socialisti-1'])), {
      cardId: 'socialisti-4',
      target: 'p1',
    });
    expect(() => apply(s, 'p1', { type: 'play', cardId: 'socialisti-6', cells: [] }, 0)).toThrow(/nemôžeš zahrať/);
    expect(p(s, 1).restrict.noPromise).toBe(true);
  });
  it('onlyPromise: target may only play a promise', () => {
    const s = play(setup(['kolektivisti-4'], (x) => (p(x, 1).hand = ['socialisti-8', 'socialisti-1'])), {
      cardId: 'kolektivisti-4',
      target: 'p1',
    });
    expect(() => apply(s, 'p1', { type: 'play', cardId: 'socialisti-1', cells: [] }, 0)).toThrow(/nemôžeš zahrať/);
    const s2 = apply(s, 'p1', { type: 'play', cardId: 'socialisti-8' }, 0);
    expect(p(s2, 1).restrict.onlyPromise).toBe(false);
  });
  it('noDraw: target does not draw at end of turn', () => {
    let s = play(setup(['nacionalisti-4'], (x) => (p(x, 1).hand = ['socialisti-8'])), { cardId: 'nacionalisti-4', target: 'p1' });
    const deck = p(s, 1).deck.length;
    s = apply(s, 'p1', { type: 'play', cardId: 'socialisti-8' }, 0);
    expect(p(s, 1).deck.length).toBe(deck);
    expect(p(s, 1).hand).toHaveLength(0);
  });
  it('takeFromDiscard', () => {
    const s = play(setup(['socialisti-3'], (x) => (p(x, 0).discard = ['socialisti-6'])), { cardId: 'socialisti-3', pick: 'socialisti-6' });
    expect(p(s, 0).hand).toContain('socialisti-6');
    expect(p(s, 0).discard).toEqual(['socialisti-3']);
  });
  it('draw 2 plus normal draw', () => {
    const s = play(setup(['kolektivisti-3']), { cardId: 'kolektivisti-3' });
    expect(p(s, 0).hand).toHaveLength(3);
  });
  it('peekReorder: player reorders top 5', () => {
    let s = play(setup(['centristi-3']), { cardId: 'centristi-3' });
    const pend = s.campaign!.pending!;
    expect(pend.type).toBe('reorder');
    const cards = (pend as { cards: string[] }).cards;
    s = apply(s, 'p0', { type: 'reorder', order: cards.slice().reverse() }, 0);
    // drew the new top card
    expect(p(s, 0).hand).toEqual([cards[cards.length - 1]]);
    expect(s.campaign!.current).toBe(1);
  });
  it('tutor: pick any card from deck', () => {
    let s = play(setup(['teokrati-3']), { cardId: 'teokrati-3' });
    const want = p(s, 0).deck[5]!;
    s = apply(s, 'p0', { type: 'pickFromDeck', cardId: want }, 0);
    expect(p(s, 0).hand).toContain(want);
  });
  it('removeVoter: any voter', () => {
    const s = play(setup(['teokrati-5'], (x) => (x.board[0] = 'p2', p(x, 2).supply--)), { cardId: 'teokrati-5', cells: [0] });
    expect(s.board[0]).toBeNull();
    expect(p(s, 2).supply).toBe(8);
  });
  it('forceRemove: richer target removes 2 own voters', () => {
    let s = setup(['nacionalisti-5'], (x) => {
      [0, 1, 2].forEach((c) => (x.board[c] = 'p1'));
      p(x, 1).supply -= 3;
    });
    expect(() => play(s, { cardId: 'nacionalisti-5', target: 'p2' })).toThrow();
    s = play(s, { cardId: 'nacionalisti-5', target: 'p1' });
    expect(s.campaign!.pending).toEqual({ type: 'removeOwn', player: 'p1', count: 2 });
    expect(() => apply(s, 'p0', { type: 'removeOwn', cells: [0, 1] }, 0)).toThrow();
    s = apply(s, 'p1', { type: 'removeOwn', cells: [0, 2] }, 0);
    expect(s.board.filter((c) => c === 'p1')).toHaveLength(1);
    expect(s.campaign!.current).toBe(1);
  });
  it('discardFromHand: random card of target', () => {
    const s = play(setup(['teokrati-4'], (x) => (p(x, 2).hand = ['socialisti-1', 'socialisti-2'])), { cardId: 'teokrati-4', target: 'p2' });
    expect(p(s, 2).hand).toHaveLength(1);
    expect(p(s, 2).discard).toHaveLength(1);
  });
  it('repeatLast: repeats target last activity', () => {
    const s0 = setup(['nacionalisti-3'], (x) => (p(x, 3).lastActivity = 'kolektivisti-3'));
    const s = play(s0, { cardId: 'nacionalisti-3', target: 'p3', sub: {} });
    expect(p(s, 0).hand).toHaveLength(3); // draw 2 + normal draw
    expect(p(s, 0).lastActivity).toBe('kolektivisti-3');
  });
  it('convince replaces voter inside own spectrum', () => {
    let s = setup(['socialisti-1']);
    const cell = spectrum(p(s, 0).combo).find((c) => spectrum(p(s, 1).combo).includes(c))!;
    s.board[cell] = 'p1';
    p(s, 1).supply--;
    s = play(s, { cardId: 'socialisti-1', cells: [cell] });
    expect(s.board[cell]).toBe('p0');
    expect(p(s, 1).supply).toBe(8);
  });
  it('timeout during pending resolves automatically', () => {
    let s = play(setup(['teokrati-3']), { cardId: 'teokrati-3' });
    s = tick(s, s.deadline!);
    expect(s.campaign!.current).toBe(1);
    expect(p(s, 0).hand).toHaveLength(2);
  });
});
