import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apply, createGame, tick, type Action } from '@/engine/engine';
import { nextRandom } from '@/engine/rng';
import { VOTE_REVEAL_MS, type GameState } from '@/engine/state';
import { STYLES, StrategyBot, goalDelta } from '@/engine/strategy';
import { runBots, voteDecision } from './bots';
import { addBot, createLobby, startGame } from './games';
import type { LlmRequest } from './llm';
import { load, mutate } from './rows';

const VOTE: Action = { type: 'vote', yes: false };

/** Plays bot games until parliament votes on a promise that `want` accepts for one of the other players. */
function votingState(want: (s: GameState, voter: string) => boolean, sizes = [3, 4, 5]): { s: GameState; voter: string } {
  for (let seed = 1; seed < 400; seed++) {
    const n = sizes[seed % sizes.length]!;
    const r = { rng: seed * 104_729 };
    const rand = () => nextRandom(r);
    const bots = Array.from({ length: n }, () => new StrategyBot(STYLES.builder!, rand));
    let s = createGame(
      bots.map((_, i) => ({ id: `p${i}`, name: `Hráč ${i + 1}` })),
      { seed },
    );
    let now = 0;
    for (let step = 0; step < 5_000 && s.phase !== 'ended'; step++) {
      if (s.phase === 'government' && s.gov?.step === 'voting') {
        const voter = s.players.find((p) => !p.eliminated && !(p.id in s.gov!.votes) && want(s, p.id));
        if (voter) return { s: structuredClone(s), voter: voter.id };
      }
      let moved = false;
      for (let i = 0; i < n && !moved; i++) {
        const a = bots[i]!.act(s, `p${i}`);
        if (!a) continue;
        s = apply(s, `p${i}`, a, now);
        moved = true;
      }
      if (!moved) {
        now = Math.max(now, s.deadline ?? now);
        s = tick(s, now);
      }
    }
  }
  throw new Error('no such vote found');
}

const onVote = (s: GameState) => {
  const g = s.gov!;
  const pr = g.promises[g.agenda[g.voteIdx]!]!;
  return { pr, owner: s.players.find((p) => p.id === pr.owner)! };
};
const player = (s: GameState, id: string) => s.players.find((p) => p.id === id)!;

const isPartner = (s: GameState, v: string) => {
  const { owner } = onVote(s);
  return owner.id !== v && owner.role === 'coalition' && player(s, v).role === 'coalition';
};
const gain = (s: GameState, v: string) => goalDelta(player(s, v), onVote(s).pr.cardId);

describe('coalition loyalty in parliament', () => {
  it('a partner backs a promise that costs it nothing, without asking the model', () => {
    const { s, voter } = votingState((x, v) => isPartner(x, v) && gain(x, v) === 0);
    player(s, voter).points = 30;
    onVote(s).owner.points = 5;
    for (const level of ['medium', 'hard'] as const)
      expect(voteDecision(s, voter, level, VOTE)).toEqual({ force: { type: 'vote', yes: true } });
  });

  it('only a hard bot thinks it over, and only when the partner would get ahead', () => {
    const { s, voter } = votingState((x, v) => isPartner(x, v) && gain(x, v) === 0);
    player(s, voter).points = 10;
    onVote(s).owner.points = 30;
    expect(voteDecision(s, voter, 'medium', VOTE)).toEqual({ force: { type: 'vote', yes: true } });
    const hard = voteDecision(s, voter, 'hard', VOTE);
    expect(hard).toMatchObject({ options: [VOTE, { type: 'vote', yes: true }] });
  });

  it('a promise that takes points from the partner stays an open question', () => {
    const { s, voter } = votingState((x, v) => isPartner(x, v) && gain(x, v) < 0);
    expect(voteDecision(s, voter, 'medium', VOTE)).toHaveProperty('options');
  });

  it('outside the coalition nothing changes: no gain means no deliberation', () => {
    const neutral = votingState((x, v) => onVote(x).owner.id !== v && !isPartner(x, v) && gain(x, v) === 0);
    expect(voteDecision(neutral.s, neutral.voter, 'hard', VOTE)).toBeNull();
    const pays = votingState((x, v) => onVote(x).owner.id !== v && !isPartner(x, v) && gain(x, v) > 0);
    expect(voteDecision(pays.s, pays.voter, 'medium', VOTE)).toBeNull();
    expect(voteDecision(pays.s, pays.voter, 'hard', VOTE)).toHaveProperty('options');
  });

  it('the expert heuristic is loyal too, even when its vote does not decide', () => {
    const { s, voter } = votingState((x, v) => isPartner(x, v) && gain(x, v) === 0);
    player(s, voter).points = 30;
    onVote(s).owner.points = 5;
    expect(new StrategyBot(STYLES.expert!).act(s, voter)).toEqual({ type: 'vote', yes: true });
  });
});

describe('votes and the timer', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(1_800_000_000_000);
    process.env.OPENAI_API_KEY = 'test';
  });
  afterEach(() => {
    vi.useRealTimers();
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_MODEL;
    delete process.env.OPENAI_MODEL_HARD;
  });

  /** A real room (host + 4 hard bots) put into a vote that pays off for a bot outside the owner's coalition. */
  async function room() {
    const want = (x: GameState, v: string) => onVote(x).owner.id !== v && !isPartner(x, v) && gain(x, v) > 0;
    const host = await createLobby('Roman');
    for (let i = 0; i < 4; i++) await addBot(host.code, host.playerId, host.token, 'hard');
    await startGame(host.code, host.playerId, host.token);
    const ids = (await load(host.code)).lobby.players.map((p) => p.id);
    const { s, voter } = votingState((x, v) => v !== 'p0' && x.gov!.agenda.length > x.gov!.voteIdx + 1 && want(x, v), [5]);
    const text = JSON.stringify(s).replace(/"p(\d)"/g, (_, i: string) => `"${ids[Number(i)]}"`);
    await mutate(host.code, (r) => {
      r.state = JSON.parse(text) as GameState;
      r.state.deadline = Date.now() + 10_000;
      return r;
    });
    return { code: host.code, voter: ids[Number(voter.slice(1))]! };
  }

  it('an answer that comes after the vote ended is not cast on the next promise', async () => {
    const { code, voter } = await room();
    const before = (await load(code)).state!.gov!;
    const card = before.agenda[before.voteIdx]!;
    const seen: string[] = [];
    await runBots(
      code,
      async (req) => {
        seen.push(req.model);
        // The model answers only after the 10 s vote is over and the next promise is being voted on.
        vi.setSystemTime(Date.now() + 10_000 + VOTE_REVEAL_MS + 1_000);
        return { choice: 0, say: '', notes: '' };
      },
      1_000,
    );
    const g = (await load(code)).state!.gov!;
    expect(seen.length).toBeGreaterThan(0);
    expect(g.agenda[g.voteIdx]).not.toBe(card);
    const late = (await load(code)).bots[voter]?.history ?? [];
    expect(late).toEqual([]);
  });

  it('every level uses the cheap model unless the environment says otherwise', async () => {
    const run = async () => {
      const log: LlmRequest[] = [];
      const { code } = await room();
      await runBots(code, async (req) => (log.push(req), { choice: 0, say: '', notes: '' }), 1_000);
      return new Set(log.map((r) => r.model));
    };
    expect(await run()).toEqual(new Set(['gpt-6-luna']));
    process.env.OPENAI_MODEL_HARD = 'other';
    expect(await run()).toEqual(new Set(['other']));
  });
});
