// Deterministic RNG (mulberry32) whose state lives in GameState.

export interface HasRng {
  rng: number;
}

export function nextRandom(s: HasRng): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0;
  let t = s.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function randInt(s: HasRng, n: number): number {
  return Math.floor(nextRandom(s) * n);
}

export function shuffle<T>(s: HasRng, arr: T[]): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(s, i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

export function pick<T>(s: HasRng, arr: T[]): T {
  return arr[randInt(s, arr.length)]!;
}
