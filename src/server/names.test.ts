import { describe, expect, it } from 'vitest';
import { fictionalName, mentionsName } from './names';

describe('bot names', () => {
  it('are full names that do not repeat a first name or surname in the room', () => {
    for (let k = 0; k < 50; k++) {
      const taken = ['Roman Kováč'];
      for (let i = 0; i < 4; i++) taken.push(fictionalName(taken));
      const words = taken.flatMap((t) => t.toLowerCase().split(' '));
      expect(new Set(words).size).toBe(words.length);
    }
  });
  it('recognise a mention by first name or surname in any form', () => {
    expect(mentionsName('Kataríne by som dal hlas', 'Katarína Holubová')).toBe(true);
    expect(mentionsName('holubova, ideš do koalície?', 'Katarína Holubová')).toBe(true);
    expect(mentionsName('Jakubovi neverím', 'Jakub Straka')).toBe(true);
    expect(mentionsName('kto ide do koalície?', 'Jakub Straka')).toBe(false);
    expect(mentionsName('naša strana vyhrá', 'Jakub Straka')).toBe(false);
  });
});
