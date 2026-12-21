// Tournament simulator: plays bot-vs-bot games and reports per-style statistics.
// Build: npx esbuild sim/run.ts --bundle --platform=node --format=esm --outfile=/tmp/sim.mjs
// Run:   node /tmp/sim.mjs <experiment> [games]

import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { cpus } from 'node:os';
import { fileURLToPath } from 'node:url';
import { botAction } from '../src/engine/bot';
import { apply, createGame, tick, type Action } from '../src/engine/engine';
import { comboKey } from '../src/engine/orientations';
import { nextRandom } from '../src/engine/rng';
import type { GameState } from '../src/engine/state';
import { STYLES, StrategyBot, makeStyle, type Style } from '../src/engine/strategy';

export type Seat = Style | 'random';

export interface PlayerResult {
  style: string;
  n: number;
  combo: string;
  seat: number;
  win: number; // 1/k for k-way tie
  points: number;
  seats: number;
  own: number;
  votes: number;
  opp: number;
  promises: number;
  promiseValue: number;
  passed: number;
  role: string;
  premier: boolean;
  eliminated: boolean;
}

export interface GameResult {
  players: PlayerResult[];
  campaignTurns: number;
  coalitionSize: number;
  coalitionByFallback: boolean;
  passedTotal: number;
  failedVotes: number;
}

export function playGame(seats: Seat[], seed: number): GameResult {
  const n = seats.length;
  const r = { rng: seed };
  const rand = () => nextRandom(r);
  const ids = seats.map((_, i) => `P${i}`);
  let s: GameState = createGame(
    ids.map((id) => ({ id, name: id })),
    { seed, now: 0 },
  );
  const bots = seats.map((st) => (st === 'random' ? null : new StrategyBot(st, rand)));
  const pts: Record<string, { own: number; votes: number; opp: number; passed: number }> = {};
  for (const id of ids) pts[id] = { own: 0, votes: 0, opp: 0, passed: 0 };
  let campaignTurns = 0;
  let fallback = false;
  let failedVotes = 0;
  let promisesAtElection: Record<string, number> = {};
  const parse = (st: GameState) => {
    for (const e of st.log) {
      const m = /^(P\d) (získava|stráca) (\d+) b\. \((.*)\)$/.exec(e.msg);
      if (m) {
        const v = (m[2] === 'stráca' ? -1 : 1) * Number(m[3]);
        const why = m[4]!;
        const t = pts[m[1]!]!;
        if (why.startsWith('splnený')) {
          t.own += v;
          t.passed++;
        } else if (why.startsWith('hlas')) t.votes += v;
        else t.opp += v;
      }
      if (e.msg.includes('hrá ') && st.phase === 'campaign') campaignTurns++;
      if (e.msg.startsWith('Koalícia nevznikla')) fallback = true;
      if (/: neschválený \(/.test(e.msg)) failedVotes++;
    }
  };
  let now = 0;
  for (let step = 0; step < 50000 && s.phase !== 'ended'; step++) {
    const wasCampaign = s.phase === 'campaign';
    let acted = false;
    const start = Math.floor(rand() * n);
    for (let k = 0; k < n; k++) {
      const i = (start + k) % n;
      const id = ids[i]!;
      const bot = bots[i];
      const a: Action | null = bot ? bot.act(s, id) : botAction(s, id, rand);
      if (a) {
        s = apply({ ...s, log: [] }, id, a, now);
        acted = true;
        break;
      }
    }
    if (!acted) {
      now = s.deadline ?? now;
      s = tick({ ...s, log: [] }, now);
    }
    if (wasCampaign && s.phase !== 'campaign') promisesAtElection = Object.fromEntries(s.players.map((p) => [p.id, p.promises.length]));
    parse(s);
    now += 10;
  }
  if (s.phase !== 'ended') throw new Error('game did not end');
  const coalition = s.players.filter((p) => p.role === 'coalition');
  const res: PlayerResult[] = s.players.map((p, i) => ({
    style: seats[i] === 'random' ? 'Náhodný' : (seats[i] as Style).name,
    n,
    combo: comboKey(p.combo),
    seat: i,
    win: s.winners.includes(p.id) ? 1 / s.winners.length : 0,
    points: p.points,
    seats: p.seats,
    own: pts[p.id]!.own,
    votes: pts[p.id]!.votes,
    opp: pts[p.id]!.opp,
    promises: promisesAtElection[p.id] ?? p.promises.length,
    promiseValue: p.promises.reduce((a, id) => a + (Number(id.split('-')[1]) === 6 ? 3 : Number(id.split('-')[1]) === 7 ? 2 : 1), 0),
    passed: pts[p.id]!.passed,
    role: p.role ?? 'none',
    premier: p.premier,
    eliminated: p.eliminated,
  }));
  return {
    players: res,
    campaignTurns,
    coalitionSize: coalition.length,
    coalitionByFallback: fallback,
    passedTotal: Object.values(pts).reduce((a, t) => a + t.passed, 0),
    failedVotes,
  };
}

// ---------------------------------------------------------------------------
// Experiments
// ---------------------------------------------------------------------------

const S = STYLES;
const ARCH = [S.builder!, S.promiser!, S.attacker!, S.calculator!, S.opposer!];

type Job = { seats: Seat[]; seed: number; tag: string };

function experiment(name: string, games: number): Job[] {
  const jobs: Job[] = [];
  let seed = 1;
  const rnd = { rng: 12345 };
  const pickArch = () => ARCH[Math.floor(nextRandom(rnd) * ARCH.length)]!;
  const sizes = [3, 4, 5];
  switch (name) {
    case 'random':
      for (const n of sizes) for (let g = 0; g < games; g++) jobs.push({ seats: Array(n).fill('random'), seed: seed++, tag: `n${n}` });
      break;
    case 'skill':
      // One heuristic bot vs random bots.
      for (const n of sizes)
        for (const a of ARCH)
          for (let g = 0; g < games; g++) {
            const seats: Seat[] = Array(n).fill('random');
            seats[g % n] = a;
            jobs.push({ seats, seed: seed++, tag: `n${n}` });
          }
      break;
    case 'mixed':
      // Random mix of archetypes.
      for (const n of sizes)
        for (let g = 0; g < games; g++) jobs.push({ seats: Array.from({ length: n }, pickArch), seed: seed++, tag: `n${n}` });
      break;
    case 'ablation': {
      // One deviating bot among builders; each variant changes one dimension.
      const B = S.builder!;
      const variants: Style[] = [
        makeStyle({ name: 'A0 baseline' }, B),
        makeStyle({ name: 'A1 sľuby x4', promiseW: 8, promiseCountW: 0 }, B),
        makeStyle({ name: 'A2 sľuby 0', promiseW: 0, promiseCountW: 3 }, B),
        makeStyle({ name: 'A3 bez bezpečných políčok', safeW: 0 }, B),
        makeStyle({ name: 'A4 bezpečné políčka x3', safeW: 6 }, B),
        makeStyle({ name: 'A5 útok na lídra', rivalW: 8, leaderW: 6 }, B),
        makeStyle({ name: 'A6 iba vlastní voliči', rivalW: 0, leaderW: 0 }, B),
        makeStyle({ name: 'A7 sabotáž (disrupt x4)', disruptW: 8 }, B),
        makeStyle({ name: 'A8 kalkulované hlasovanie', vote: 'calc' }, B),
        makeStyle({ name: 'A9 nelojálny', loyal: false }, B),
        makeStyle({ name: 'A10 minimálna koalícia', coalition: 'minimal' }, B),
        makeStyle({ name: 'A11 chce do opozície', coalition: 'opposition' }, B),
        makeStyle({ name: 'A12 opozícia kritika', opp: 'kritika' }, B),
        makeStyle({ name: 'A13 opozícia tit-for-tat', opp: 'tft' }, B),
        makeStyle({ name: 'A14 prijíma každú pomoc', acceptHelp: 'always' }, B),
        makeStyle({ name: 'A15 nepomáha', help: false }, B),
      ];
      for (const n of sizes)
        for (const v of variants)
          for (let g = 0; g < games; g++) {
            const seats: Seat[] = Array(n).fill(B);
            seats[g % n] = v;
            jobs.push({ seats, seed: seed++, tag: `n${n}` });
          }
      break;
    }
    case 'opp': {
      // Opposition card game: field of opposers with different card policies.
      const pols = ['antikampan', 'kritika', 'tft'] as const;
      for (const n of [4, 5])
        for (let g = 0; g < games; g++) {
          const seats: Seat[] = Array.from({ length: n }, () => {
            const pol = pols[Math.floor(nextRandom(rnd) * 3)]!;
            return makeStyle({ name: `opp:${pol}`, opp: pol }, S.builder!);
          });
          jobs.push({ seats, seed: seed++, tag: `n${n}` });
        }
      break;
    }
    case 'expert':
      // One expert among builders, and one expert among random archetypes.
      for (const n of sizes)
        for (let g = 0; g < games; g++) {
          const a: Seat[] = Array(n).fill(S.builder!);
          a[g % n] = S.expert!;
          jobs.push({ seats: a, seed: seed++, tag: `n${n} vs Budovatelia` });
          const b: Seat[] = Array.from({ length: n }, pickArch);
          b[g % n] = S.expert!;
          jobs.push({ seats: b, seed: seed++, tag: `n${n} vs mix` });
        }
      break;
    case 'levels': {
      // Difficulty ladder: random (easy), builder (medium), expert (hard) at the same table.
      const L: Seat[] = [S.easy!, S.builder!, S.expert!];
      for (const n of sizes)
        for (let g = 0; g < games; g++)
          jobs.push({ seats: Array.from({ length: n }, (_, i) => L[(i + g) % 3]!), seed: seed++, tag: `n${n}` });
      break;
    }
    case 'easy': {
      // Easy bot (and its noise level) against builders and against random bots.
      for (const noise of [0.25, 0.5, 0.75])
        for (const n of sizes)
          for (let g = 0; g < games; g++) {
            const e = makeStyle({ name: `Ľahký ${noise}`, noise }, S.builder!);
            const a: Seat[] = Array(n).fill(S.builder!);
            a[g % n] = e;
            jobs.push({ seats: a, seed: seed++, tag: `n${n} vs Budovatelia` });
          }
      break;
    }
    default:
      throw new Error(`unknown experiment ${name}`);
  }
  return jobs;
}

// ---------------------------------------------------------------------------
// Parallel runner
// ---------------------------------------------------------------------------

type Out = { tag: string; r: GameResult };

async function runAll(jobs: Job[]): Promise<Out[]> {
  const nw = Math.max(1, cpus().length);
  const chunks: Job[][] = Array.from({ length: nw }, () => []);
  jobs.forEach((j, i) => chunks[i % nw]!.push(j));
  const file = fileURLToPath(import.meta.url);
  const parts = await Promise.all(
    chunks.map(
      (chunk) =>
        new Promise<Out[]>((resolve, reject) => {
          const w = new Worker(file, { workerData: chunk });
          w.on('message', resolve);
          w.on('error', reject);
        }),
    ),
  );
  return parts.flat();
}

if (!isMainThread) {
  const out: Out[] = (workerData as Job[]).map((j) => ({ tag: j.tag, r: playGame(j.seats, j.seed) }));
  parentPort!.postMessage(out);
} else if (process.argv[2]) {
  const name = process.argv[2];
  const games = Number(process.argv[3] ?? 200);
  const t0 = Date.now();
  const outs = await runAll(experiment(name, games));
  const fs = await import('node:fs');
  fs.writeFileSync(`/tmp/sim-${name}.json`, JSON.stringify(outs));
  console.log(`${name}: ${outs.length} games in ${((Date.now() - t0) / 1000).toFixed(1)} s -> /tmp/sim-${name}.json`);
}
