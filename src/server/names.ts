// Names of AI players: a random first name with a random surname, both from lists that work in every language.
import { randomInt } from 'node:crypto';
import { PEOPLE, fullName, nameForms } from '@/i18n/people';

const fold = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
const words = (name: string) => nameForms(name).flatMap((n) => fold(n).split(/\s+/));

/** A random person whose first name and surname nobody in `taken` has, in any language. */
export function fictionalName(taken: string[]): string {
  const used = new Set(taken.flatMap(words));
  const all = PEOPLE.map((p) => fullName(p, 'sk'));
  const free = all.filter((n) => !words(n).some((w) => used.has(w)));
  if (free.length) return free[randomInt(free.length)]!;
  return `${all[randomInt(all.length)]} ${taken.length + 1}`;
}

/** Endings of names in sentences: Lucii, Luciou, Adamovi, Malinovej, Lucys. */
const ENDING = '(?:[aeiouy]|ou|ovi|om|em|ov|ova|ove|ovej|ovou|ovu|s)';

/** Whether a chat message addresses this name: first name or surname, in any language and with any ending. */
export function mentionsName(text: string, name: string): boolean {
  const forms = words(name)
    .filter((w) => w.length >= 3)
    // "Lucia" changes its last letter, "Adam" and "Malinová" only add to the stem.
    .map((w) => (/[aeiouy]$/.test(w) && !w.endsWith('ova') ? `${w.slice(0, -1)}${ENDING}` : `${w.replace(/ova$/, '')}${ENDING}?`));
  return forms.length > 0 && new RegExp(`(?<!\\p{L})(?:${forms.join('|')})(?!\\p{L})`, 'u').test(fold(text));
}
