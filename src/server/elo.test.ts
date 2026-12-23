import { describe, expect, it } from 'vitest';
import { eloDeltas, expected, K, placeOf } from './elo';

const player = (id: string, rating: number, points: number) => ({ id, rating, points });

describe('ELO', () => {
  it('equal ratings: the winner gains what the last one loses', () => {
    expect(eloDeltas([player('a', 1000, 30), player('b', 1000, 20), player('c', 1000, 10)])).toEqual({ a: 16, b: 0, c: -16 });
  });

  it('a tie between equals changes nothing', () => {
    expect(eloDeltas([player('a', 1000, 9), player('b', 1000, 9), player('c', 1000, 9)])).toEqual({ a: 0, b: 0, c: 0 });
  });

  it('beating stronger players pays more than beating weaker ones', () => {
    const underdog = eloDeltas([player('a', 900, 30), player('b', 1200, 20), player('c', 1200, 10)]).a!;
    const favourite = eloDeltas([player('a', 1200, 30), player('b', 900, 20), player('c', 900, 10)]).a!;
    expect(underdog).toBeGreaterThan(20);
    expect(favourite).toBeLessThan(8);
    expect(favourite).toBeGreaterThan(0);
    expect(expected(1200, 900) + expected(900, 1200)).toBeCloseTo(1);
  });

  it('always adds up to zero and stays within K for 3 to 5 players', () => {
    let seed = 7;
    const rnd = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
    for (let i = 0; i < 2000; i++) {
      const ps = Array.from({ length: 3 + rnd(3) }, (_, j) => player(`p${j}`, 600 + rnd(1200), rnd(12)));
      const d = Object.values(eloDeltas(ps));
      expect(d.reduce((a, b) => a + b, 0)).toBe(0);
      for (const x of d) {
        expect(Number.isInteger(x)).toBe(true);
        expect(Math.abs(x)).toBeLessThanOrEqual(K);
      }
    }
  });

  it('shares places on equal points', () => {
    expect([12, 8, 8, 3].map((p, _, all) => placeOf(p, all))).toEqual([1, 2, 2, 4]);
  });
});
