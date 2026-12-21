// Summarise /tmp/sim-<name>.json: per style (and player count) win rate and point sources.
// Usage: node sim/report.mjs <name> [groupBy=style|combo|seat|role]
import fs from 'node:fs';

const [name, by = 'style'] = process.argv.slice(2);
const outs = JSON.parse(fs.readFileSync(`/tmp/sim-${name}.json`, 'utf8'));
const groups = new Map();
for (const { tag, r } of outs)
  for (const p of r.players) {
    const key = `${tag} | ${by === 'role' ? `${p.role}${p.premier ? '+premiér' : ''}` : p[by]}`;
    const g = groups.get(key) ?? { n: 0, win: 0, points: 0, seats: 0, own: 0, votes: 0, opp: 0, promises: 0, passed: 0, coal: 0, elim: 0 };
    g.n++;
    g.win += p.win;
    for (const k of ['points', 'seats', 'own', 'votes', 'opp', 'promises', 'passed']) g[k] += p[k];
    g.coal += p.role === 'coalition' ? 1 : 0;
    g.elim += p.eliminated ? 1 : 0;
    groups.set(key, g);
  }
const f = (x, d = 1) => x.toFixed(d).padStart(6);
console.log('skupina'.padEnd(44), '   hier  výhry%  body  kreslá vl.sľuby hlasy  opoz.  sľuby splnené koal% vyrad%');
for (const [k, g] of [...groups].sort()) {
  const n = g.n;
  console.log(
    k.padEnd(44),
    String(n).padStart(6),
    f((100 * g.win) / n),
    f(g.points / n),
    f(g.seats / n),
    f(g.own / n),
    f(g.votes / n),
    f(g.opp / n),
    f(g.promises / n),
    f(g.passed / n),
    f((100 * g.coal) / n, 0),
    f((100 * g.elim) / n, 0),
  );
}
const games = outs.map((o) => o.r);
const avg = (fn) => (games.reduce((a, g) => a + fn(g), 0) / games.length).toFixed(2);
console.log(`\nhier ${games.length}; ťahov kampane ${avg((g) => g.campaignTurns)}; veľkosť koalície ${avg((g) => g.coalitionSize)}; koalícia núdzovo ${avg((g) => (g.coalitionByFallback ? 1 : 0))}; splnených sľubov/hru ${avg((g) => g.passedTotal)}; zamietnutých hlasovaní/hru ${avg((g) => g.failedVotes)}`);
