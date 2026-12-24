import { describe, expect, it } from 'vitest';
import { nameForms, personOf } from '@/i18n/people';
import { fictionalName, mentionsName } from './names';

describe('bot names', () => {
  it('are people who do not share a first name or surname with anybody in the room, in any language', () => {
    for (let k = 0; k < 50; k++) {
      const taken = ['Lucy Kováč'];
      for (let i = 0; i < 4; i++) taken.push(fictionalName(taken));
      const words = taken.flatMap((t) => t.toLowerCase().split(' '));
      expect(new Set(words).size).toBe(words.length);
      for (const n of taken.slice(1)) {
        expect(personOf(n)).toBeTruthy();
        expect(nameForms(n)).not.toContain('Lucy Adler');
      }
    }
  });
  it('are found even when people took all of them', () => {
    const taken: string[] = [];
    for (let i = 0; i < 25; i++) taken.push(fictionalName(taken));
    expect(new Set(taken.slice(0, 20)).size).toBe(20);
    expect(taken[24]).toMatch(/ 25$/);
  });
  it('recognise a mention by first name or surname, in any form and language', () => {
    for (const text of ['Lucii by som dal hlas', 'adlerova, ideš do koalície?', 'S Luciou nie', 'Lucie, jdeš do koalice?', 'Lucy, join me!', 'Lucy’s promise is fine', 'Frau Adler, was meinst du?', 'Adlerovej neverím'])
      expect(mentionsName(text, 'Lucia Adlerová'), text).toBe(true);
    for (const text of ['Petrovi neverím', 'Petře, co ty na to?', 'Peter?']) expect(mentionsName(text, 'Peter Winkler'), text).toBe(true);
    expect(mentionsName('Adamovi neverím', 'Adam Vogel')).toBe(true);
    expect(mentionsName('Jakubovi neverím', 'Jakub Straka')).toBe(true); // a game from before the list
  });
  it('do not hear their names inside other words', () => {
    expect(mentionsName('kto ide do koalície?', 'Jakub Weber')).toBe(false);
    expect(mentionsName('moja vláda a dobrá nálada', 'Adam Vogel')).toBe(false);
    expect(mentionsName('som proti', 'Lukáš Roth')).toBe(false);
    expect(mentionsName('Even every event', 'Eva Sommerová')).toBe(false);
    expect(mentionsName('That is false', 'Laura Falková')).toBe(false);
  });
});
