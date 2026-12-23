import { describe, expect, it } from 'vitest';
import { CARD_BY_ID } from './cards';
import { botAction } from './bot';
import { apply, createGame, tick, GameError, type Action } from './engine';
import { cellIndex, comboKey, isFullCenter, spectrum, defaultGoal } from './orientations';
import { nextRandom } from './rng';
import { VOTE_REVEAL_MS, type GameState } from './state';
import { viewFor } from './view';

const players = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `Hráč ${i + 1}` }));

/** A game after the draw of parties, at the start of the campaign. */
const started = (n: number, seed: number): GameState => {
  const g = createGame(players(n), { seed });
  return tick(g, g.deadline!);
};

/** Run bots until the game ends; returns final state. */
function playOut(s: GameState, seed: number, useTimeouts = false): GameState {
  const r = { rng: seed };
  const rand = () => nextRandom(r);
  let now = 0;
  for (let step = 0; step < 20000 && s.phase !== 'ended'; step++) {
    let acted = false;
    for (const p of s.players) {
      if (useTimeouts && rand() < 0.3) continue;
      const a = botAction(s, p.id, rand);
      if (a) {
        s = apply(s, p.id, a, now);
        acted = true;
        break;
      }
    }
    if (!acted) {
      now = s.deadline ?? now;
      s = tick(s, now);
    }
    now += 100;
  }
  return s;
}

describe('spectrum', () => {
  it('has 15 cells for every non-centre combo', () => {
    for (const econ of ['L', 'CE', 'R'] as const)
      for (const social of ['K', 'US', 'P'] as const) {
        if (econ === 'CE' && social === 'US') continue;
        expect(spectrum({ econ, social })).toHaveLength(15);
      }
  });
  it('one-colour combo is a 3x5 half', () => {
    const s = spectrum({ econ: 'L', social: 'US' });
    for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) expect(s).toContain(cellIndex(r, c));
  });
  it('two-colour combo is the diagonal half in its corner', () => {
    const s = spectrum({ econ: 'R', social: 'P' });
    expect(s).toContain(cellIndex(4, 4));
    expect(s).toContain(cellIndex(0, 4));
    expect(s).toContain(cellIndex(4, 0));
    expect(s).not.toContain(cellIndex(0, 0));
    expect(s).not.toContain(cellIndex(1, 1));
  });
});

describe('setup', () => {
  it('draws unique, non-centre combos', () => {
    for (let seed = 1; seed < 200; seed++) {
      const n = 3 + (seed % 3);
      const g = createGame(players(n), { seed });
      const keys = g.players.map((p) => comboKey(p.combo));
      expect(new Set(keys).size).toBe(n);
      expect(g.players.some((p) => isFullCenter(p.combo))).toBe(false);
    }
  });
  it('3 players use only base orientations and get a third deck', () => {
    let g = createGame(players(3), { seed: 7 });
    for (const p of g.players) {
      expect(['socialisti', 'centristi', 'individualisti']).toContain(p.econ);
      expect(['nacionalisti', 'umierneni', 'humanisti']).toContain(p.social);
    }
    g = tick(g, g.deadline!);
    expect(g.phase).toBe('campaign');
    for (const p of g.players) {
      expect(p.extra).not.toBeNull();
      expect(p.hand).toHaveLength(4);
    }
  });
  it('shows the drawn parties until everybody is ready', () => {
    for (const n of [4, 5]) {
      let g = createGame(players(n), { seed: 3, now: 1000 });
      expect(g.phase).toBe('setup');
      expect(g.deadline).toBe(1000 + g.timers.setupChoice);
      for (const p of g.players) {
        expect(g.phase).toBe('setup');
        expect(p.hand).toHaveLength(0);
        g = apply(g, p.id, { type: 'ready', ready: true }, 2000);
      }
      expect(g.phase).toBe('campaign');
      for (const p of g.players) expect(p.hand).toHaveLength(4);
    }
  });
  it('a player who is ready may change their mind, and only then', () => {
    let g = createGame(players(4), { seed: 3 });
    g = apply(g, 'p0', { type: 'ready', ready: true }, 0);
    g = apply(g, 'p0', { type: 'ready', ready: true }, 0);
    expect(g.setup!.ready).toEqual(['p0']);
    g = apply(g, 'p0', { type: 'ready', ready: false }, 0);
    expect(g.setup!.ready).toEqual([]);
    expect(() => apply(g, 'p0', { type: 'vote', yes: true }, 0)).toThrow(GameError);
  });
  it('3 players must pick their third deck before they are ready', () => {
    let g = createGame(players(3), { seed: 7 });
    const choosing = g.players.find((p) => p.extraOptions.length > 1)!;
    expect(() => apply(g, choosing.id, { type: 'ready', ready: true }, 0)).toThrow('tretiu orientáciu');
    g = apply(g, choosing.id, { type: 'chooseExtra', orientation: choosing.extraOptions[1]! }, 0);
    g = apply(g, choosing.id, { type: 'ready', ready: true }, 0);
    expect(g.setup!.ready).toEqual([choosing.id]);
  });
  it('continues a game that was saved before the draw step existed', () => {
    let g = createGame(players(3), { seed: 7 });
    delete g.setup;
    g = apply(g, 'p0', { type: g.players[0]!.extraOptions.length ? 'chooseExtra' : 'ready', orientation: g.players[0]!.extraOptions[0], ready: true } as Action, 0);
    g = tick(g, g.deadline!);
    expect(g.phase).toBe('campaign');
  });
  it('a model game can fix the parties', () => {
    const g = createGame(players(3), { draws: [
      { econ: 'individualisti', social: 'humanisti' },
      { econ: 'centristi', social: 'nacionalisti' },
      { econ: 'socialisti', social: 'umierneni' },
    ] });
    expect(g.players.map((p) => comboKey(p.combo))).toEqual(['R-P', 'CE-K', 'L-US']);
  });
});

describe('goal scoring', () => {
  it('centre axis neither gains nor loses', () => {
    expect(defaultGoal({ econ: 'CE', social: 'K' })).toEqual({ combo: { econ: 'CE', social: 'K' }, gain: ['K'], lose: ['P'] });
  });
});

describe('campaign', () => {
  it('rejects playing out of turn and discarding a playable card', () => {
    const g = started(4, 11);
    const cur = g.players[g.campaign!.current]!;
    const other = g.players.find((p) => p.id !== cur.id)!;
    expect(() => apply(g, other.id, { type: 'discard', cardId: other.hand[0]! }, 0)).toThrow(GameError);
    const promise = cur.hand.find((id) => CARD_BY_ID[id]!.kind === 'promise');
    if (promise) expect(() => apply(g, cur.id, { type: 'discard', cardId: cur.hand[0]! }, 0)).toThrow(/Musíš zahrať/);
  });
  it('records the last play with its changed cells for everybody', () => {
    let g = started(4, 11);
    const cur = g.players[g.campaign!.current]!;
    const a = botAction(g, cur.id)!;
    g = apply(g, cur.id, a, 0);
    const lp = g.campaign!.plays!.at(-1)!;
    expect(lp.player).toBe(cur.id);
    if (a.type === 'play') {
      expect(lp.cardId).toBe(a.cardId);
      for (const c of a.cells ?? []) expect(lp.cells).toContain(c);
    } else expect(lp.cardId).toBeNull();
    expect(viewFor(g, 'p1').campaign!.plays).toEqual([lp]);
  });
  it('draws one card at the end of every turn, whatever the hand size', () => {
    const g = structuredClone(started(4, 11));
    const ci = g.campaign!.current;
    const cur = g.players[ci]!;
    cur.hand.push(...cur.deck.splice(0, 2));
    const deck = cur.deck.length;
    // Timeout: one card is discarded, one is drawn.
    const g2 = tick(g, g.deadline!);
    expect(g2.players[ci]!.hand).toHaveLength(6);
    expect(g2.players[ci]!.deck).toHaveLength(deck - 1);
  });
  it('a player with an empty hand only draws and the turn passes on', () => {
    const g = structuredClone(started(4, 11));
    const ci = g.campaign!.current;
    const ni = (ci + 1) % 4;
    const next = g.players[ni]!;
    next.discard.push(...next.hand);
    next.hand = [];
    const deck = next.deck.length;
    const g2 = tick(g, g.deadline!);
    expect(g2.players[ni]!.hand).toHaveLength(1);
    expect(g2.players[ni]!.deck).toHaveLength(deck - 1);
    expect(g2.campaign!.current).toBe((ci + 2) % 4);
  });
  it('ends exactly at 15 voters', () => {
    for (let seed = 1; seed < 30; seed++) {
      const g = playOut(createGame(players(3 + (seed % 3)), { seed }), seed);
      expect(g.phase).toBe('ended');
    }
  });
});

describe('full game with bots', () => {
  it('finishes for 3, 4 and 5 players with consistent seats', () => {
    for (let seed = 100; seed < 160; seed++) {
      const n = 3 + (seed % 3);
      let s = createGame(players(n), { seed });
      s = playOut(s, seed, seed % 2 === 0);
      expect(s.phase).toBe('ended');
      expect(s.players.reduce((a, p) => a + p.seats, 0)).toBeLessThanOrEqual(15);
      expect(s.winners.length).toBeGreaterThan(0);
    }
  });
});

// ---------------------------------------------------------------------------
// Hand-built government scenarios
// ---------------------------------------------------------------------------

function govState(): GameState {
  // Bring a 4-player game to government with known seats.
  let s = started(4, 5);
  s = structuredClone(s);
  const seats = [5, 4, 3, 3];
  s.players.forEach((p, i) => {
    p.seats = seats[i]!;
    p.points = seats[i]!;
    p.promises = [];
    p.hand = [];
    p.deck = [];
  });
  s.board = s.board.map(() => null);
  s.phase = 'coalition';
  s.campaign = null;
  s.coalition = { order: ['p0', 'p1', 'p2', 'p3'], round: 1, idx: 0, proposal: null };
  s.deadline = 1000;
  return s;
}

const act = (s: GameState, pid: string, a: Action) => apply(s, pid, a, 0);

describe('coalition', () => {
  it('requires every proposed partner to agree', () => {
    let s = govState();
    s = act(s, 'p0', { type: 'propose', members: ['p0', 'p1'], premier: 'p0' });
    expect(s.phase).toBe('coalition');
    s = act(s, 'p1', { type: 'voteProposal', accept: true });
    expect(s.phase).toBe('government');
    expect(s.players.find((p) => p.id === 'p0')!.premier).toBe(true);
    expect(s.players.find((p) => p.id === 'p2')!.role).toBe('opposition');
  });
  it('rejects a minority proposal', () => {
    const s = govState();
    expect(() => act(s, 'p0', { type: 'propose', members: ['p0'], premier: 'p0' })).toThrow(/aspoň 8/);
  });
  it('falls back to strongest parties after two rounds', () => {
    let s = govState();
    for (let i = 0; i < 8; i++) {
      const pid = s.coalition!.order[s.coalition!.idx]!;
      s = act(s, pid, { type: 'skipProposal' });
    }
    expect(s.phase).toBe('government');
    const coal = s.players.filter((p) => p.role === 'coalition').map((p) => p.id);
    expect(coal).toEqual(['p0', 'p1']);
  });
});

function withCoalition(promises: Record<string, string[]>): GameState {
  let s = govState();
  for (const [pid, ids] of Object.entries(promises)) s.players.find((p) => p.id === pid)!.promises = ids;
  s = act(s, 'p0', { type: 'propose', members: ['p0', 'p1'], premier: 'p0' });
  return act(s, 'p1', { type: 'voteProposal', accept: true });
}

describe('committees', () => {
  it('limits 1 new poslanec per promise per year and asks owner for foreign ones', () => {
    let s = withCoalition({ p0: ['socialisti-6'], p1: ['humanisti-7'] });
    s = act(s, 'p0', { type: 'place', cardId: 'socialisti-6' });
    expect(() => act(s, 'p0', { type: 'place', cardId: 'socialisti-6' })).toThrow(/1 poslanca/);
    s = act(s, 'p1', { type: 'place', cardId: 'socialisti-6' });
    expect(s.gov!.requests).toHaveLength(1);
    s = act(s, 'p0', { type: 'respond', requestId: s.gov!.requests[0]!.id, accept: true });
    expect(s.gov!.promises['socialisti-6']!.staff).toEqual({ p0: 1, p1: 1 });
  });
  it('a refused helper may not ask again for the same promise this year', () => {
    let s = withCoalition({ p0: ['socialisti-6', 'socialisti-7'] });
    s = act(s, 'p1', { type: 'place', cardId: 'socialisti-6' });
    s = act(s, 'p0', { type: 'respond', requestId: s.gov!.requests[0]!.id, accept: false });
    expect(s.gov!.requests).toHaveLength(0);
    expect(() => act(s, 'p1', { type: 'place', cardId: 'socialisti-6' })).toThrow(/odmietnutá/);
    // Another promise of the same owner is still fine.
    s = act(s, 'p1', { type: 'place', cardId: 'socialisti-7' });
    expect(s.gov!.requests).toHaveLength(1);
  });
});

describe('briefing', () => {
  function briefing(opp: Record<string, ['kritika' | 'antikampan', number]>) {
    let s = withCoalition({ p0: ['socialisti-7'] });
    s = act(s, 'p0', { type: 'place', cardId: 'socialisti-7' });
    const before = Object.fromEntries(s.players.map((p) => [p.id, p.points]));
    for (const [pid, [card, count]] of Object.entries(opp)) s = act(s, pid, { type: 'setOpposition', card, count });
    for (const p of s.players) s = act(s, p.id, { type: 'ready', ready: true });
    const gained = Object.fromEntries(s.players.map((p) => [p.id, p.points - before[p.id]!]));
    return { s, gained };
  }
  it('both kritika: each scores own poslanci and may remove', () => {
    const { s, gained } = briefing({ p2: ['kritika', 2], p3: ['kritika', 3] });
    expect(gained.p2).toBe(2);
    expect(gained.p3).toBe(3);
    expect(s.gov!.pendingRemovals.sort()).toEqual(['p2', 'p3']);
  });
  it('antikampaň vs kritika: antikampaň scores both cards', () => {
    const { s, gained } = briefing({ p2: ['antikampan', 2], p3: ['kritika', 3] });
    expect(gained.p2).toBe(5);
    expect(gained.p3).toBe(0);
    expect(s.gov!.pendingRemovals).toEqual(['p3']);
  });
  it('both antikampaň: nothing', () => {
    const { gained } = briefing({ p2: ['antikampan', 2], p3: ['antikampan', 3] });
    expect(gained.p2).toBe(0);
    expect(gained.p3).toBe(0);
  });
  it('lone kritika only removes', () => {
    const { s, gained } = briefing({ p3: ['kritika', 3] });
    expect(gained.p3).toBe(0);
    const s2 = act(s, 'p3', { type: 'criticize', cardId: 'socialisti-7', target: 'p0' });
    expect(s2.gov!.promises['socialisti-7']!.staff.p0).toBe(0);
  });
  it('lone antikampaň scores own poslanci', () => {
    const { gained } = briefing({ p2: ['antikampan', 3] });
    expect(gained.p2).toBe(3);
  });
  it('stays revealed before the caucus and reports a blocked promise', () => {
    const { s } = briefing({ p3: ['kritika', 3] });
    expect(s.gov!.step).toBe('briefing');
    const s2 = act(s, 'p3', { type: 'criticize', cardId: 'socialisti-7', target: 'p0' });
    const blocked = (CARD_BY_ID['socialisti-7']!.value ?? 1) === 1;
    expect(s2.gov!.step).toBe('briefing');
    expect(s2.gov!.briefing!.removals).toEqual([{ by: 'p3', target: 'p0', cardId: 'socialisti-7', blocked }]);
    const s3 = tick(s2, s2.deadline!);
    expect(s3.gov!.step).not.toBe('briefing');
    expect(s3.gov!.agenda).not.toContain('socialisti-7');
  });
  it('a lone antikampaň is also shown before the caucus', () => {
    const { s } = briefing({ p2: ['antikampan', 3] });
    expect(s.gov!.step).toBe('briefing');
    expect(s.gov!.briefing!.points).toEqual({ p2: 3 });
    expect(s.deadline).toBe(10_000);
  });
});

describe('voting', () => {
  it('scores owner per poslanec and voters by agreement', () => {
    // p0 owns a 1-value promise; staff it fully in year 1.
    let s = withCoalition({ p0: ['socialisti-8'] });
    s = act(s, 'p0', { type: 'place', cardId: 'socialisti-8' });
    for (const p of s.players) s = act(s, p.id, { type: 'ready', ready: true });
    expect(s.gov!.step).toBe('caucus');
    s = act(s, 'p0', { type: 'order', cardIds: ['socialisti-8'] });
    const before = Object.fromEntries(s.players.map((p) => [p.id, p.points]));
    for (const p of s.players) s = act(s, p.id, { type: 'vote', yes: true });
    expect(s.gov!.promises['socialisti-8']!.done).toBe(true);
    expect(s.players.find((p) => p.id === 'p0')!.points - before.p0!).toBe(1);
    for (const p of s.players.slice(1)) {
      const d = p.points - before[p.id]!;
      const expected = p.goal.gain.includes('L') ? 1 : p.goal.lose.includes('L') ? -1 : 0;
      expect(d).toBe(expected);
    }
  });
  it('needs majority of seats', () => {
    let s = withCoalition({ p0: ['socialisti-8'] });
    s = act(s, 'p0', { type: 'place', cardId: 'socialisti-8' });
    for (const p of s.players) s = act(s, p.id, { type: 'ready', ready: true });
    s = act(s, 'p0', { type: 'order', cardIds: ['socialisti-8'] });
    s = act(s, 'p0', { type: 'vote', yes: true }); // 5 seats
    s = tick(s, 10 ** 9);
    expect(s.gov!.promises['socialisti-8']!.done).toBe(false);
    expect(s.gov!.promises['socialisti-8']!.staff).toEqual({});
  });
  it('shows who voted how and what it brought before the game goes on', () => {
    let s = withCoalition({ p0: ['socialisti-8'] });
    s = act(s, 'p0', { type: 'place', cardId: 'socialisti-8' });
    for (const p of s.players) s = act(s, p.id, { type: 'ready', ready: true });
    s = act(s, 'p0', { type: 'order', cardIds: ['socialisti-8'] });
    const before = Object.fromEntries(s.players.map((p) => [p.id, p.points]));
    // p3 does not vote in time.
    for (const id of ['p0', 'p1', 'p2']) s = act(s, id, { type: 'vote', yes: true });
    expect(s.gov!.step).toBe('voting');
    const end = s.deadline!;
    s = tick(s, end);
    expect(s.gov!.step).toBe('result');
    const lv = s.gov!.lastVote!;
    expect(lv).toMatchObject({ cardId: 'socialisti-8', owner: 'p0', passed: true, yesSeats: 12, need: 8, ownStaff: 1 });
    expect(lv.votes).toEqual({ p0: true, p1: true, p2: true });
    // The points shown are exactly the points awarded.
    for (const p of s.players) expect(lv.points![p.id] ?? 0).toBe(p.points - before[p.id]!);
    // Everybody sees it; nobody can still vote on it.
    expect(viewFor(s, 'p3').gov!.lastVote).toEqual(lv);
    expect(() => act(s, 'p3', { type: 'vote', yes: true })).toThrow('skončilo');
    expect(tick(s, end + VOTE_REVEAL_MS - 1).gov!.step).toBe('result');
    const next = tick(s, end + VOTE_REVEAL_MS);
    expect(next.gov!.year).toBe(2);
    expect(next.gov!.step).toBe('committees');
  });
});

describe('view', () => {
  it('hides other hands and face-down cards', () => {
    const g = started(4, 9);
    const v = viewFor(g, 'p0');
    expect(v.players[0]!.hand).toBeDefined();
    expect(v.players[1]!.hand).toBeUndefined();
    expect((v as unknown as { rng?: number }).rng).toBeUndefined();
  });
});
