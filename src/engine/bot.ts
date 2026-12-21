// Trivial random bot: returns some legal action for a player, or null.
// Used by tests; base for AI players later.

import { CARD_BY_ID } from './cards';
import { canPlay, idle, ranking, type Action } from './engine';
import { spectrum } from './orientations';
import type { GameState } from './state';

export function botAction(s: GameState, pid: string, rand: () => number = Math.random): Action | null {
  const p = s.players.find((x) => x.id === pid)!;
  if (p.eliminated) return null;
  const pick = <T>(a: T[]) => a[Math.floor(rand() * a.length)]!;
  switch (s.phase) {
    case 'setup':
      return p.extraOptions.length ? { type: 'chooseExtra', orientation: pick(p.extraOptions) } : null;
    case 'campaign': {
      const cs = s.campaign!;
      if (s.players[cs.current]!.id !== pid) return null;
      const spec = spectrum(p.combo);
      const free = spec.filter((c) => s.board[c] === null);
      if (cs.pendingAutoVoter) return { type: 'autoVoter', cell: pick(free) };
      const playable = p.hand.filter((id) => canPlay(s, p, id));
      if (!playable.length) return { type: 'discard', cardId: pick(p.hand) };
      const id = pick(playable);
      const card = CARD_BY_ID[id]!;
      const left = 15 - s.board.filter((c) => c !== null).length;
      const cells: number[] = [];
      let supply = p.supply;
      const board = s.board.slice();
      for (const e of card.effects) {
        const pool =
          e.op === 'gainVoters'
            ? spec.filter((c) => board[c] === null)
            : spec.filter((c) => board[c] !== null && board[c] !== pid);
        const n = Math.min(e.n, pool.length, supply, e.op === 'gainVoters' ? left - cells.length : Infinity);
        for (let i = 0; i < n; i++) {
          const c = pool.splice(Math.floor(rand() * pool.length), 1)[0]!;
          cells.push(c);
          board[c] = pid;
          supply--;
        }
      }
      return { type: 'play', cardId: id, cells };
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
          const opts = Object.values(g.promises).filter(
            (pr) =>
              !pr.done &&
              (pr.staff[pid] ?? 0) <= (pr.yearStart[pid] ?? 0) &&
              !g.requests.some((r) => r.cardId === pr.cardId && r.from === pid) &&
              Object.values(pr.staff).reduce((a, b) => a + b, 0) +
                g.requests.filter((r) => r.cardId === pr.cardId).length <
                (CARD_BY_ID[pr.cardId]!.value ?? 1),
          );
          if (opts.length) return { type: 'place', cardId: pick(opts).cardId };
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
