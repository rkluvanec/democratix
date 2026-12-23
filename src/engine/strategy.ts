// Heuristic strategy bots with configurable playing styles.
// Used by the simulator (sim/) to compare tactics, and as the base for AI players.
// Bots read only public information plus their own hand/deck.

import { CARD_BY_ID, type CardDef } from './cards';
import { botAction } from './bot';
import { apply, canPlay, GameError, idle, repeatTargets, wasRejected, targetsFor, type Action, type PlayParams } from './engine';
import { ORIENTATIONS, spectrum, type Dir } from './orientations';
import { TOTAL_VOTERS, YEARS, type GameState, type PlayerState, type PromiseState } from './state';

export interface Style {
  name: string;
  // --- campaign ---
  /** Value of one own voter on the board. */
  seatW: number;
  /** Value of one voter less for any rival. */
  rivalW: number;
  /** Extra value of one voter less for the strongest rival. */
  leaderW: number;
  /** Value per promise point (value 1–3) laid out. */
  promiseW: number;
  /** Penalty per laid-out promise (election tie-break: fewer promises wins). */
  promiseCountW: number;
  /** Bonus per own voter on a cell no rival can convince. */
  safeW: number;
  /** Value of hurting a rival's tempo (no draw, blocked promise, discard). */
  disruptW: number;
  /** Value per card in hand. */
  handW: number;
  // --- coalition ---
  /** smart = stay in opposition when I would be its only member and it pays more. */
  coalition: 'aligned' | 'minimal' | 'opposition' | 'smart';
  // --- government ---
  /** Vote yes for partners' neutral promises / accept partner help. */
  loyal: boolean;
  /** Voting: 'goal' = by goal card, 'calc' = pivot-aware, denies rivals. */
  vote: 'goal' | 'calc';
  /** Opposition card: always antikampaň, always kritika, or tit-for-tat. */
  opp: 'antikampan' | 'kritika' | 'tft';
  /** Accept others' poslanci on own promises: only when needed, or always. */
  acceptHelp: 'needed' | 'always';
  /** Offer own poslanci to promises matching own goal. */
  help: boolean;
  /** Share of decisions taken at random (easy difficulty). */
  noise?: number;
}

const BASE: Style = {
  name: 'base',
  seatW: 10,
  rivalW: 3,
  leaderW: 2,
  promiseW: 2,
  promiseCountW: 0.5,
  safeW: 2,
  disruptW: 2,
  handW: 1,
  coalition: 'aligned',
  loyal: true,
  vote: 'goal',
  opp: 'antikampan',
  acceptHelp: 'needed',
  help: true,
};

export const STYLES: Record<string, Style> = {
  builder: { ...BASE, name: 'Budovateľ' },
  promiser: { ...BASE, name: 'Sľubotvorca', promiseW: 8, promiseCountW: 0 },
  attacker: { ...BASE, name: 'Agresor', rivalW: 8, leaderW: 6, disruptW: 5, safeW: 0.5 },
  calculator: { ...BASE, name: 'Kalkulátor', coalition: 'minimal', vote: 'calc', loyal: false, help: false, promiseW: 4 },
  opposer: { ...BASE, name: 'Opozičník', coalition: 'opposition', loyal: false, promiseW: 1, promiseCountW: 1 },
  easy: { ...BASE, name: 'Ľahký', noise: 0.5 },
  expert: {
    ...BASE,
    name: 'Expert',
    promiseW: 1,
    promiseCountW: 2,
    rivalW: 8,
    leaderW: 6,
    coalition: 'smart',
    vote: 'calc',
    acceptHelp: 'always',
  },
};

export function makeStyle(over: Partial<Style>, base: Style = BASE): Style {
  return { ...base, ...over };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const card = (id: string): CardDef => CARD_BY_ID[id]!;
const pl = (s: GameState, id: string) => s.players.find((p) => p.id === id)!;
const activeP = (s: GameState) => s.players.filter((p) => !p.eliminated);
const voters = (s: GameState, id: string) => s.board.filter((c) => c === id).length;
const boardCount = (s: GameState) => s.board.filter((c) => c !== null).length;
const majority = (s: GameState) => Math.floor(s.players.reduce((a, p) => a + p.seats, 0) / 2) + 1;
const dirOf = (cardId: string): Dir => ORIENTATIONS[card(cardId).deck].dir;
const val = (cardId: string) => card(cardId).value ?? 1;
const staffTotal = (pr: PromiseState) => Object.values(pr.staff).reduce((a, b) => a + b, 0);

function legal(s: GameState, pid: string, a: Action): GameState | null {
  try {
    return apply(s, pid, a, 0);
  } catch (e) {
    if (e instanceof GameError) return null;
    throw e;
  }
}

/** How many active rivals could convince a voter on this cell. */
function threat(s: GameState, me: string, cell: number): number {
  return activeP(s).filter((p) => p.id !== me && spectrum(p.combo).includes(cell)).length;
}

/** Goal delta for player p if promise cardId passes with p voting yes. */
export function goalDelta(p: PlayerState, cardId: string): number {
  const d = dirOf(cardId);
  if (p.goal.gain.includes(d)) return val(cardId);
  if (p.goal.lose.includes(d)) return -val(cardId);
  return 0;
}

/** Points the owner gets if the promise passes. */
export const ownerGain = (pr: PromiseState) => val(pr.cardId) * (pr.staff[pr.owner] ?? 0);

/** Would the owner be ahead of p once this promise passes? The only good reason to let a coalition partner down. */
export const overtakes = (s: GameState, p: PlayerState, pr: PromiseState) =>
  pl(s, pr.owner).points + ownerGain(pr) > p.points + goalDelta(p, pr.cardId);

// ---------------------------------------------------------------------------
// Bot
// ---------------------------------------------------------------------------

export class StrategyBot {
  /** Opposition cards other players revealed last briefing (for tit-for-tat). */
  private lastRevealed: Record<string, string> = {};

  constructor(readonly style: Style, readonly rand: () => number = Math.random) {}

  act(s: GameState, pid: string): Action | null {
    const p = pl(s, pid);
    if (p.eliminated) return null;
    // Easy bots err in the campaign and negotiations, but never vote against their own points.
    const voting = s.phase === 'government' && s.gov?.step === 'voting';
    if (this.style.noise && !voting && this.rand() < this.style.noise) {
      const a = botAction(s, pid, this.rand);
      if (a) return a;
    }
    switch (s.phase) {
      case 'setup':
        if (p.extraOptions.length) return { type: 'chooseExtra', orientation: this.pickExtra(p) };
        return s.setup?.ready.includes(pid) ? null : { type: 'ready', ready: true };
      case 'campaign':
        return this.campaign(s, p);
      case 'coalition':
        return this.coalition(s, p);
      case 'government':
        return this.government(s, p);
      default:
        return null;
    }
  }

  private pickExtra(p: PlayerState) {
    // Prefer the deck whose specials attack more (repeat/force/remove/discard) when aggressive.
    return p.extraOptions[Math.floor(this.rand() * p.extraOptions.length)]!;
  }

  // ------------------------------------------------------------- campaign

  /** Static value of a card (for tutor / reorder / take-from-discard / discard). */
  private cardValue(id: string): number {
    const st = this.style;
    const c = card(id);
    if (c.kind === 'promise') {
      const gain = c.effects.length ? (c.effects[0] as { n: number }).n : 0;
      return gain * st.seatW + (c.value ?? 0) * st.promiseW - st.promiseCountW;
    }
    const e = c.effects[0]!;
    switch (e.op) {
      case 'convince':
        return e.n * (st.seatW + st.rivalW + st.leaderW / 2);
      case 'removeVoter':
        return st.rivalW + st.leaderW;
      case 'forceRemove':
        return 2 * (st.rivalW + st.leaderW);
      case 'draw':
        return e.n * st.handW + 2;
      case 'tutor':
        return 8;
      case 'repeatLast':
        return 7;
      default:
        return st.disruptW + 1;
    }
  }

  /** Board/position evaluation from my point of view. */
  private evaluate(s: GameState, me: string): number {
    const st = this.style;
    const p = pl(s, me);
    const counts = new Map<string, number>();
    for (const c of s.board) if (c) counts.set(c, (counts.get(c) ?? 0) + 1);
    // Pending forced removal: assume it happens.
    const pend = s.campaign?.pending;
    if (pend?.type === 'removeOwn') counts.set(pend.player, (counts.get(pend.player) ?? 0) - pend.count);
    let v = st.seatW * (counts.get(me) ?? 0);
    let leader = 0;
    for (const r of activeP(s)) {
      if (r.id === me) continue;
      const n = counts.get(r.id) ?? 0;
      v -= st.rivalW * n;
      leader = Math.max(leader, n);
      // Tempo effects on rivals.
      if (r.restrict.noDraw) v += st.disruptW;
      if (r.restrict.noPromise) v += st.disruptW * 0.7;
      if (r.restrict.onlyPromise) v += st.disruptW * 0.7;
      v -= st.handW * 0.5 * r.hand.length;
    }
    v -= st.leaderW * leader;
    if (p.restrict.noDraw) v -= st.disruptW;
    if (p.restrict.noPromise) v -= st.disruptW * 0.7;
    if (p.restrict.onlyPromise) v -= st.disruptW * 0.7;
    for (const id of p.promises) v += st.promiseW * val(id) - st.promiseCountW;
    s.board.forEach((c, i) => {
      if (c === me && threat(s, me, i) === 0) v += st.safeW;
    });
    v += st.handW * p.hand.length;
    if (pend?.type === 'tutor' && pend.player === me) v += 8;
    if (pend?.type === 'reorder' && pend.player === me) v += 3;
    return v;
  }

  /** Cells ranked for placing my own voter (safest first). */
  private freeRanked(s: GameState, me: string, p: PlayerState): number[] {
    return spectrum(p.combo)
      .filter((c) => s.board[c] === null)
      .sort((a, b) => threat(s, me, a) - threat(s, me, b) || this.rand() - 0.5);
  }

  /** Rival voters ranked for convincing/removal (leader first, then cells I can keep). */
  private enemyRanked(s: GameState, me: string, cells: number[]): number[] {
    const n = (id: string) => voters(s, id);
    return cells.sort(
      (a, b) => n(s.board[b]!) - n(s.board[a]!) || threat(s, me, a) - threat(s, me, b) || this.rand() - 0.5,
    );
  }

  private params(s: GameState, p: PlayerState, cardId: string, depth = 0): PlayParams[] {
    const c = card(cardId);
    const me = p.id;
    const out: PlayParams[] = [];
    const left = TOTAL_VOTERS - boardCount(s);
    for (const e of c.effects) {
      switch (e.op) {
        case 'gainVoters': {
          const free = this.freeRanked(s, me, p);
          const k = Math.min(e.n, free.length, p.supply, left);
          out.push({ cells: free.slice(0, k) });
          break;
        }
        case 'convince': {
          const pool = spectrum(p.combo).filter((x) => s.board[x] !== null && s.board[x] !== me);
          const k = Math.min(e.n, pool.length, p.supply);
          const ranked = this.enemyRanked(s, me, pool);
          out.push({ cells: ranked.slice(0, k) });
          if (ranked.length > k) out.push({ cells: ranked.slice(ranked.length - k) });
          break;
        }
        case 'removeVoter': {
          const pool = s.board.flatMap((o, i) => (o && o !== me ? [i] : []));
          const ranked = this.enemyRanked(s, me, pool);
          if (ranked.length) out.push({ cells: [ranked[0]!] });
          else out.push({ cells: [s.board.findIndex((o) => o)] });
          break;
        }
        case 'takeFromDiscard': {
          const best = p.discard.slice().sort((a, b) => this.cardValue(b) - this.cardValue(a))[0];
          if (best) out.push({ pick: best });
          break;
        }
        case 'repeatLast':
          if (depth === 0)
            for (const t of repeatTargets(s, p))
              for (const sub of this.params(s, p, t.lastActivity!, 1)) out.push({ target: t.id, sub });
          break;
        default: {
          const ts = targetsFor(s, p, e.op);
          for (const t of ts) out.push({ target: t.id });
          if (!ts.length) out.push({});
        }
      }
    }
    if (!out.length) out.push({});
    return out;
  }

  private campaign(s: GameState, p: PlayerState): Action | null {
    const cs = s.campaign!;
    const me = p.id;
    const pend = cs.pending;
    if (pend) {
      if (pend.player !== me) return null;
      switch (pend.type) {
        case 'autoVoter':
          return { type: 'autoVoter', cell: this.freeRanked(s, me, p)[0]! };
        case 'reorder':
          return { type: 'reorder', order: pend.cards.slice().sort((a, b) => this.cardValue(b) - this.cardValue(a)) };
        case 'tutor':
          return { type: 'pickFromDeck', cardId: p.deck.slice().sort((a, b) => this.cardValue(b) - this.cardValue(a))[0]! };
        case 'removeOwn': {
          // Give up the voters that rivals could take anyway.
          const own = s.board.flatMap((c, i) => (c === me ? [i] : []));
          own.sort((a, b) => threat(s, me, b) - threat(s, me, a));
          return { type: 'removeOwn', cells: own.slice(0, pend.count) };
        }
      }
    }
    if (s.players[cs.current]!.id !== me) return null;
    return this.campaignOptions(s, me, 1)[0]!.action;
  }

  /** Scored plays for the player on turn, best first (deduplicated). Discard only when nothing is playable. */
  campaignOptions(s: GameState, me: string, k = 5): { action: Action; score: number }[] {
    const p = pl(s, me);
    const out: { action: Action; score: number; key: string }[] = [];
    for (const id of new Set(p.hand)) {
      if (!canPlay(s, p, id)) continue;
      for (const prm of this.params(s, p, id)) {
        const a: Action = { type: 'play', cardId: id, ...prm };
        const next = legal({ ...s, log: [] }, me, a);
        if (!next) continue;
        const key = JSON.stringify(a);
        if (out.some((o) => o.key === key)) continue;
        out.push({ action: a, score: this.evaluate(next, me) + this.rand() * 0.01, key });
      }
    }
    if (out.length) return out.sort((a, b) => b.score - a.score).slice(0, k).map(({ action, score }) => ({ action, score }));
    return p.hand
      .slice()
      .sort((a, b) => this.cardValue(a) - this.cardValue(b))
      .slice(0, k)
      .map((cardId, i) => ({ action: { type: 'discard', cardId } as Action, score: -i }));
  }

  // ------------------------------------------------------------ coalition

  /** How much player a likes promises of player b (by b's laid-out promises). */
  private affinity(s: GameState, a: PlayerState, b: PlayerState): number {
    let v = 0;
    for (const id of b.promises) v += goalDelta(a, id);
    for (const id of a.promises) v += goalDelta(b, id);
    return v;
  }

  private coalitionScore(s: GameState, me: PlayerState, members: string[]): number {
    const seats = members.reduce((acc, m) => acc + pl(s, m).seats, 0);
    const excess = seats - majority(s);
    const aff = members.filter((m) => m !== me.id).reduce((acc, m) => acc + this.affinity(s, me, pl(s, m)), 0);
    if (this.style.coalition === 'minimal' || this.style.coalition === 'smart') return -2 * excess - members.length + 0.3 * aff;
    return aff - 0.5 * excess - 0.5 * members.length;
  }

  /** Smart: would I rather be the lone opposition (antikampaň every year) than govern? */
  private prefersOpposition(s: GameState, p: PlayerState): boolean {
    if (this.style.coalition === 'opposition') return true;
    if (this.style.coalition !== 'smart') return false;
    const others = activeP(s).filter((x) => x.id !== p.id);
    // Others can govern without me, and I'd be alone in opposition only if all of them join.
    const othersSeats = others.reduce((a, x) => a + x.seats, 0);
    if (othersSeats < majority(s)) return false;
    const lone = others.length === 2 || others.every((x) => x.seats >= 2);
    const oppValue = lone && others.length <= 2 ? 4 * p.seats : p.seats;
    const govValue = p.promises.reduce((a, id) => a + (val(id) <= p.seats ? val(id) * val(id) : 0), 0) * 0.6;
    return oppValue > govValue;
  }

  private coalition(s: GameState, p: PlayerState): Action | null {
    const cs = s.coalition!;
    const me = p.id;
    if (cs.proposal) {
      const pr = cs.proposal;
      if (!pr.members.includes(me) || me in pr.votes) return null;
      if (this.prefersOpposition(s, p)) return { type: 'voteProposal', accept: false };
      const score = this.coalitionScore(s, p, pr.members);
      const best = this.bestCoalition(s, p);
      const accept = cs.round >= 2 || score >= (best ? best.score : -Infinity) - 2;
      return { type: 'voteProposal', accept };
    }
    if (cs.order[cs.idx] !== me) return null;
    if (this.prefersOpposition(s, p)) {
      // Smart: propose a coalition of the others so that I end up alone in opposition is not allowed
      // (proposer must be a member), so just pass.
      return { type: 'skipProposal' };
    }
    const best = this.bestCoalition(s, p);
    if (!best) return { type: 'skipProposal' };
    return { type: 'propose', members: best.members, premier: me };
  }

  /** Ranked coalition proposals for me (best first), plus skipping. */
  coalitionOptions(s: GameState, me: string, k = 3): { action: Action; score: number }[] {
    const p = pl(s, me);
    const others = activeP(s).filter((x) => x.id !== me);
    const all: { action: Action; score: number }[] = [];
    for (let mask = 0; mask < 1 << others.length; mask++) {
      const members = [me, ...others.filter((_, i) => mask & (1 << i)).map((x) => x.id)];
      const seats = members.reduce((acc, m) => acc + pl(s, m).seats, 0);
      if (seats < majority(s)) continue;
      all.push({ action: { type: 'propose', members, premier: me }, score: this.coalitionScore(s, p, members) });
    }
    all.sort((a, b) => b.score - a.score);
    const top = all.slice(0, k);
    const skip = { action: { type: 'skipProposal' } as Action, score: this.prefersOpposition(s, p) ? Infinity : -Infinity };
    return skip.score > 0 ? [skip, ...top] : [...top, skip];
  }

  /** Heuristic vote on the promise currently being voted. */
  recommendVote(s: GameState, me: string): boolean {
    return this.vote(s, pl(s, me));
  }

  private bestCoalition(s: GameState, p: PlayerState): { members: string[]; score: number } | null {
    const others = activeP(s).filter((x) => x.id !== p.id);
    let best: { members: string[]; score: number } | null = null;
    for (let mask = 0; mask < 1 << others.length; mask++) {
      const members = [p.id, ...others.filter((_, i) => mask & (1 << i)).map((x) => x.id)];
      const seats = members.reduce((acc, m) => acc + pl(s, m).seats, 0);
      if (seats < majority(s)) continue;
      const score = this.coalitionScore(s, p, members);
      if (!best || score > best.score) best = { members, score };
    }
    return best;
  }

  // ----------------------------------------------------------- government

  private partners(s: GameState, p: PlayerState): string[] {
    if (p.role !== 'coalition') return [];
    return activeP(s).filter((x) => x.role === 'coalition' && x.id !== p.id).map((x) => x.id);
  }

  /** Predicted vote of player x on promise (simple goal/loyalty model). */
  private predictVote(s: GameState, x: PlayerState, pr: PromiseState): boolean {
    if (pr.owner === x.id) return true;
    const d = goalDelta(x, pr.cardId);
    if (d !== 0) return d > 0;
    return x.role === 'coalition' && pl(s, pr.owner).role === 'coalition';
  }

  /** Whether my promise would pass if it reached the vote. */
  private wouldPass(s: GameState, pr: PromiseState): boolean {
    const yes = activeP(s).reduce((acc, x) => acc + (this.predictVote(s, x, pr) ? x.seats : 0), 0);
    return yes >= majority(s);
  }

  private government(s: GameState, p: PlayerState): Action | null {
    const g = s.gov!;
    const me = p.id;
    const yearsLeft = YEARS - g.year + 1; // including the current year
    if (g.step === 'committees') {
      // Answer requests on my promises (also after I declared ready).
      const req = g.requests.find((r) => g.promises[r.cardId]!.owner === me);
      if (req) {
        const pr = g.promises[req.cardId]!;
        const need = val(pr.cardId) - staffTotal(pr);
        const pending = g.requests.filter((r) => r.cardId === pr.cardId).length;
        const myFuture = Math.min(p.seats, (pr.staff[me] ?? 0) + yearsLeft);
        const aloneOk = myFuture >= val(pr.cardId) && need <= yearsLeft;
        const accept =
          this.style.acceptHelp === 'always' ||
          !aloneOk ||
          (this.style.loyal && this.partners(s, p).includes(req.from) && need - pending <= 0);
        return { type: 'respond', requestId: req.id, accept };
      }
      if (g.ready.includes(me)) return null;
      // Wait for my outstanding requests to be answered.
      if (g.requests.some((r) => r.from === me)) return null;
      const free = idle(s, me);
      if (free > 0) {
        // Own promises: biggest first, only if they can still be completed and pass.
        const own = Object.values(g.promises)
          .filter((pr) => pr.owner === me && !pr.done)
          .sort((a, b) => val(b.cardId) - val(a.cardId));
        for (const pr of own) {
          const v = val(pr.cardId);
          const total = staffTotal(pr);
          if (total >= v) continue;
          if ((pr.staff[me] ?? 0) >= (pr.yearStart[me] ?? 0) + 1) continue;
          const reachable = Math.min(p.seats, (pr.staff[me] ?? 0) + yearsLeft) + (total - (pr.staff[me] ?? 0)) >= v;
          if (!reachable && !this.style.help) continue;
          if (!this.wouldPass(s, pr)) continue;
          return { type: 'place', cardId: pr.cardId };
        }
        // Help promises that give me points, when their owner cannot finish alone.
        if (this.style.help) {
          for (const pr of Object.values(g.promises)) {
            if (pr.owner === me || pr.done) continue;
            if (wasRejected(g, me, pr.cardId)) continue;
            if (goalDelta(p, pr.cardId) <= 0) continue;
            const v = val(pr.cardId);
            if (staffTotal(pr) + g.requests.filter((r) => r.cardId === pr.cardId).length >= v) continue;
            if ((pr.staff[me] ?? 0) >= (pr.yearStart[me] ?? 0) + 1) continue;
            const owner = pl(s, pr.owner);
            const ownerAlone = Math.min(owner.seats, (pr.staff[owner.id] ?? 0) + yearsLeft) >= v;
            if (ownerAlone) continue;
            if (!this.wouldPass(s, pr)) continue;
            return { type: 'place', cardId: pr.cardId };
          }
        }
      }
      if (p.role === 'opposition') {
        const cur = g.opp[me];
        const want = free + (cur?.count ?? 0);
        // A card already chosen this year stays (the model may have picked the other one): never argue with it.
        const cardType = cur?.card ?? this.oppCard(s, p);
        if (want > 0 && cur?.count !== want)
          return { type: 'setOpposition', card: cardType, count: want };
      }
      return { type: 'ready', ready: true };
    }
    if (g.step === 'briefing') {
      if (g.revealed) for (const [id, o] of Object.entries(g.revealed)) this.lastRevealed[id] = o.card;
      if (!g.pendingRemovals.includes(me)) return null;
      return this.criticize(s, p);
    }
    if (g.revealed) for (const [id, o] of Object.entries(g.revealed)) this.lastRevealed[id] = o.card;
    if (g.step === 'caucus') return p.premier ? { type: 'order', cardIds: g.agenda.slice() } : null;
    if (g.step === 'voting') return me in g.votes ? null : { type: 'vote', yes: this.vote(s, p) };
    return null;
  }

  private oppCard(s: GameState, p: PlayerState) {
    const others = activeP(s).filter((x) => x.role === 'opposition' && x.id !== p.id);
    if (others.length === 0) return 'antikampan' as const;
    if (this.style.opp === 'antikampan') return 'antikampan' as const;
    if (this.style.opp === 'kritika') return 'kritika' as const;
    // Tit-for-tat: start with kritika, copy what the others did last year.
    const last = others.map((o) => this.lastRevealed[o.id]).filter(Boolean);
    return last.some((c) => c === 'antikampan') ? ('antikampan' as const) : ('kritika' as const);
  }

  private criticize(s: GameState, p: PlayerState): Action {
    const g = s.gov!;
    const leaderPts = Math.max(...activeP(s).filter((x) => x.id !== p.id).map((x) => x.points));
    let best: { cardId: string; target: string; score: number } | null = null;
    for (const pr of Object.values(g.promises)) {
      if (pr.done) continue;
      const owner = pl(s, pr.owner);
      for (const [t, n] of Object.entries(pr.staff)) {
        if (t === p.id || n <= 0) continue;
        let score = val(pr.cardId) * (pr.staff[pr.owner] ?? 0) * (owner.points >= leaderPts ? 1.5 : 1);
        if (pr.owner === p.id) score = -100;
        score -= goalDelta(p, pr.cardId) * 2;
        if (staffTotal(pr) >= val(pr.cardId)) score += 3; // stops a vote this year
        if (!best || score > best.score) best = { cardId: pr.cardId, target: t, score };
      }
    }
    if (best && best.score > 0) return { type: 'criticize', cardId: best.cardId, target: best.target };
    return { type: 'skipCriticize' };
  }

  private vote(s: GameState, p: PlayerState): boolean {
    const g = s.gov!;
    const pr = g.promises[g.agenda[g.voteIdx]!]!;
    if (pr.owner === p.id) return true;
    const d = goalDelta(p, pr.cardId);
    const partner = this.partners(s, p).includes(pr.owner);
    if (this.style.vote === 'goal') {
      if (d !== 0) return d > 0;
      // A promise outside my goal (e.g. grey) gives me nothing and the owner points: only a loyal partner helps.
      return this.style.loyal && partner;
    }
    // Coalition loyalty: a partner's promise that costs me nothing gets my vote, unless it puts the partner ahead of me.
    if (partner && this.style.loyal && d >= 0 && !overtakes(s, p, pr)) return true;
    // Pivot-aware: if my vote does not decide, take the free points.
    const others = activeP(s).filter((x) => x.id !== p.id);
    const yesOthers = others.reduce((acc, x) => acc + (this.predictVote(s, x, pr) ? x.seats : 0), 0);
    const maj = majority(s);
    const passesWithout = yesOthers >= maj;
    const passesWith = yesOthers + p.seats >= maj;
    if (passesWithout || !passesWith) return d > 0;
    // Pivotal: weigh my gain against the owner's gain, scaled by how threatening the owner is.
    const owner = pl(s, pr.owner);
    const threatF = owner.points >= p.points ? 0.8 : 0.3;
    return d - threatF * ownerGain(pr) + (partner && this.style.loyal ? 2 : 0) > 0;
  }
}
