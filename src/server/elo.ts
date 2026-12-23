// ELO for a game of 3 to 5 players: every pair counts as one duel decided by the final points.

export const START_RATING = 1000;
/** Most points a player can win or lose in one game. */
export const K = 32;

/** Chance of the first player to finish above the second one. */
export const expected = (a: number, b: number) => 1 / (1 + 10 ** ((b - a) / 400));

export interface Finisher {
  id: string;
  rating: number;
  points: number;
}

/** Whole-number rating changes; they add up to zero, so no points appear or vanish. */
export function eloDeltas(players: Finisher[]): Record<string, number> {
  const n = players.length;
  if (n < 2) return Object.fromEntries(players.map((p) => [p.id, 0]));
  const exact = players.map((p) => {
    let sum = 0;
    for (const o of players) {
      if (o === p) continue;
      const score = p.points > o.points ? 1 : p.points < o.points ? 0 : 0.5;
      sum += score - expected(p.rating, o.rating);
    }
    return { id: p.id, value: (K * sum) / (n - 1) };
  });
  // Round down, then hand the missing points to the largest remainders.
  const rounded = exact.map((e) => ({ ...e, whole: Math.floor(e.value) }));
  const missing = -rounded.reduce((a, e) => a + e.whole, 0);
  rounded
    .slice()
    .sort((a, b) => b.value - b.whole - (a.value - a.whole))
    .slice(0, missing)
    .forEach((e) => e.whole++);
  return Object.fromEntries(rounded.map((e) => [e.id, e.whole + 0]));
}

/** Place of a result: 1 + the number of players with more points (equal points share a place). */
export const placeOf = (points: number, all: number[]) => 1 + all.filter((p) => p > points).length;
