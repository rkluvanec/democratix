// Random bot: returns some legal action for a player, or null.
// Used by tests; base for AI players later.

import { CARD_BY_ID } from './cards';
import { GameError, apply, canPlay, idle, ranking, repeatTargets, targetsFor, type Action, type PlayParams } from './engine';
import { spectrum } from './orientations';
import type { GameState, PlayerState } from './state';

function legal(s: GameState, pid: string, a: Action): boolean {
  try {
    apply(s, pid, a, 0);
    return true;
  } catch (e) {
    if (e instanceof GameError) return false;
    throw e;
  }
}

function sample<T>(arr: T[], n: number, rand: () => number): T[] {
  const a = arr.slice();
  const out: T[] = [];
  while (out.length < n && a.length) out.push(a.splice(Math.floor(rand() * a.length), 1)[0]!);
  return out;
}

/** Candidate parameter sets for playing a card. */
function paramCandidates(s: GameState, p: PlayerState, cardId: string, rand: () => number, depth = 0): PlayParams[] {
  const c = CARD_BY_ID[cardId]!;
  const out: PlayParams[] = [];
  const spec = spectrum(p.combo);
  for (const e of c.effects) {
    switch (e.op) {
      case 'gainVoters':
      case 'convince':
      case 'removeVoter': {
        const pool =
          e.op === 'gainVoters'
            ? spec.filter((x) => s.board[x] === null)
            : e.op === 'convince'
              ? spec.filter((x) => s.board[x] !== null && s.board[x] !== p.id)
              : s.board.flatMap((o, i) => (o && o !== p.id ? [i] : []));
        const n = e.op === 'removeVoter' ? 1 : e.n;
        for (let k = n; k >= 0; k--) for (let t = 0; t < 3; t++) out.push({ cells: sample(pool, k, rand) });
        if (e.op === 'removeVoter') out.push({ cells: [s.board.findIndex((o) => o)] });
        break;
      }
      case 'takeFromDiscard':
        for (const d of p.discard) out.push({ pick: d });
        break;
      case 'repeatLast':
        if (depth === 0)
          for (const t of repeatTargets(s, p))
            for (const sub of paramCandidates(s, p, t.lastActivity!, rand, 1)) out.push({ target: t.id, sub });
        break;
      default:
        for (const t of targetsFor(s, p, e.op)) out.push({ target: t.id });
        out.push({});
    }
  }
  if (!out.length) out.push({});
  return out;
}

export function botAction(s: GameState, pid: string, rand: () => number = Math.random): Action | null {
  const p = s.players.find((x) => x.id === pid)!;
  if (p.eliminated) return null;
  const pick = <T>(a: T[]) => a[Math.floor(rand() * a.length)]!;
  switch (s.phase) {
    case 'setup':
      if (p.extraOptions.length) return { type: 'chooseExtra', orientation: pick(p.extraOptions) };
      return s.setup?.ready.includes(pid) ? null : { type: 'ready', ready: true };
    case 'campaign': {
      const cs = s.campaign!;
      const pend = cs.pending;
      if (pend) {
        if (pend.player !== pid) return null;
        if (pend.type === 'autoVoter')
          return { type: 'autoVoter', cell: pick(spectrum(p.combo).filter((c) => s.board[c] === null)) };
        if (pend.type === 'reorder') return { type: 'reorder', order: sample(pend.cards, pend.cards.length, rand) };
        if (pend.type === 'tutor') return { type: 'pickFromDeck', cardId: pick(p.deck) };
        const own = s.board.flatMap((c, i) => (c === pid ? [i] : []));
        return { type: 'removeOwn', cells: sample(own, pend.count, rand) };
      }
      if (s.players[cs.current]!.id !== pid) return null;
      const playable = sample(p.hand.filter((id) => canPlay(s, p, id)), p.hand.length, rand);
      for (const id of playable)
        for (const prm of paramCandidates(s, p, id, rand)) {
          const a: Action = { type: 'play', cardId: id, ...prm };
          if (legal(s, pid, a)) return a;
        }
      return { type: 'discard', cardId: pick(p.hand) };
    }
    case 'coalition': {
      const cs = s.coalition!;
      if (cs.proposal) {
        const pr = cs.proposal;
        if (pr.members.includes(pid) && !(pid in pr.votes)) return { type: 'voteProposal', accept: rand() < 0.6 };
        return null;
      }
      if (cs.order[cs.idx] !== pid) return null;
      if (rand() < 0.2) return { type: 'skipProposal' };
      const need = Math.floor(s.players.reduce((a, x) => a + x.seats, 0) / 2) + 1;
      const members = [pid];
      let seats = p.seats;
      for (const o of ranking(s)) {
        if (seats >= need) break;
        if (o.id === pid) continue;
        members.push(o.id);
        seats += o.seats;
      }
      return { type: 'propose', members, premier: pid };
    }
    case 'government': {
      const g = s.gov!;
      if (g.step === 'committees') {
        if (g.ready.includes(pid)) return null;
        const req = g.requests.find((r) => g.promises[r.cardId]!.owner === pid);
        if (req) return { type: 'respond', requestId: req.id, accept: rand() < 0.7 };
        if (idle(s, pid) > 0 && rand() < 0.8) {
          if (p.role === 'opposition' && rand() < 0.3)
            return { type: 'setOpposition', card: rand() < 0.5 ? 'kritika' : 'antikampan', count: idle(s, pid) };
          const opts = Object.values(g.promises)
            .map((pr): Action => ({ type: 'place', cardId: pr.cardId }))
            .filter((a) => legal(s, pid, a));
          if (opts.length) return pick(opts);
        }
        return { type: 'ready', ready: true };
      }
      if (g.step === 'briefing') {
        if (!g.pendingRemovals.includes(pid)) return null;
        for (const pr of Object.values(g.promises))
          for (const [t, n] of Object.entries(pr.staff))
            if (!pr.done && t !== pid && n > 0) return { type: 'criticize', cardId: pr.cardId, target: t };
        return { type: 'skipCriticize' };
      }
      if (g.step === 'caucus') return p.premier ? { type: 'order', cardIds: g.agenda.slice().reverse() } : null;
      if (g.step === 'voting') return pid in g.votes ? null : { type: 'vote', yes: rand() < 0.6 };
      return null;
    }
    default:
      return null;
  }
}
