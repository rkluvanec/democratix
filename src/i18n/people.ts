// Fictional people of the game: AI players and the rivals in the tutorial.
// A person is any of the first names with any of the surnames. First names are known in all languages, slightly
// adapted (Lucia, Lucie, Lucy); surnames are the same everywhere, only women's get "ová" in Slovak and Czech.
// The game stores the Slovak full name; everybody sees the name in their own language.
import type { Dict, Lang } from './text';

interface FirstName {
  first: Record<Lang, string>;
  female: boolean;
}
export interface Person extends FirstName {
  last: string;
}

/** One form for all languages, or [sk, cs, en, de]. */
const name = (female: boolean) => (form: string | [string, string, string, string]): FirstName => {
  const [sk, cs, en, de] = typeof form === 'string' ? [form, form, form, form] : form;
  return { first: { sk, cs, en, de }, female };
};
const woman = name(true);
const man = name(false);

export const FIRST_NAMES: FirstName[] = [
  woman(['Adela', 'Adéla', 'Adele', 'Adele']),
  woman(['Lucia', 'Lucie', 'Lucy', 'Lucia']),
  woman('Nina'),
  woman(['Eva', 'Eva', 'Eve', 'Eva']),
  woman(['Monika', 'Monika', 'Monica', 'Monika']),
  woman('Laura'),
  woman(['Veronika', 'Veronika', 'Veronica', 'Veronika']),
  woman(['Helena', 'Helena', 'Helen', 'Helene']),
  woman(['Júlia', 'Julie', 'Julia', 'Julia']),
  woman('Diana'),
  man('Adam'),
  man(['Peter', 'Petr', 'Peter', 'Peter']),
  man(['Tomáš', 'Tomáš', 'Thomas', 'Thomas']),
  man(['Viktor', 'Viktor', 'Victor', 'Viktor']),
  man(['Filip', 'Filip', 'Philip', 'Philipp']),
  man('Oliver'),
  man(['Jakub', 'Jakub', 'Jacob', 'Jakob']),
  man('Daniel'),
  man(['Lukáš', 'Lukáš', 'Lucas', 'Lukas']),
  man(['Štefan', 'Štěpán', 'Stephen', 'Stefan']),
];

/**
 * Surnames with the first names they never go with: those pairs are real people with an article on Wikipedia
 * (checked on Wikidata in all forms, 2026-12-24). Check new names the same way.
 */
export const SURNAMES: Record<string, string[]> = {
  // Slavic
  Baran: ['Daniel', 'Jakub', 'Peter'],
  Dolina: ['Veronika'],
  Javor: [],
  Kalina: ['Lucia', 'Peter', 'Tomáš', 'Viktor'],
  Lipka: [],
  Malina: ['Adam', 'Peter', 'Tomáš'],
  Mikula: [],
  Sikora: ['Adam', 'Monika', 'Peter', 'Tomáš', 'Viktor'],
  // Germanic
  Falkner: ['Adam', 'Monika', 'Peter', 'Tomáš', 'Viktor'],
  Hofman: ['Adam'],
  Linden: ['Eva', 'Tomáš'],
  Lorenz: ['Helena', 'Jakub', 'Peter', 'Štefan', 'Tomáš'],
  Norden: ['Peter'],
  Vogel: ['Daniel', 'Filip', 'Jakub', 'Peter', 'Štefan', 'Tomáš', 'Viktor'],
  // Neither
  Alban: [],
  Corvin: ['Daniel'],
  Florian: ['Filip', 'Peter'],
  Marten: ['Helena'],
  Roland: ['Júlia'],
  Valentin: ['Peter', 'Tomáš'],
};

export const PEOPLE: Person[] = Object.entries(SURNAMES).flatMap(([last, real]) =>
  FIRST_NAMES.filter((n) => !real.includes(n.first.sk)).map((n) => ({ ...n, last })),
);

export const fullName = (p: Person, lang: Lang) =>
  `${p.first[lang]} ${p.female && (lang === 'sk' || lang === 'cs') ? `${p.last.replace(/a$/, '')}ová` : p.last}`;

const BY_NAME = new Map(PEOPLE.map((p) => [fullName(p, 'sk'), p]));
/** The person with this stored (Slovak) full name; AI players in games from before this list have none. */
export const personOf = (name: string) => BY_NAME.get(name);

/** The name in all languages, the stored one first. */
export function nameForms(name: string): string[] {
  const p = personOf(name);
  return p ? [...new Set((Object.keys(p.first) as Lang[]).map((l) => fullName(p, l)))] : [name];
}

/** The names as entries of a dictionary: full names and first names on their own. */
export const namesIn = (lang: Lang): Dict =>
  Object.fromEntries([...PEOPLE.map((p) => [fullName(p, 'sk'), fullName(p, lang)]), ...FIRST_NAMES.map((n) => [n.first.sk, n.first[lang]])]);

/** Replaces names wherever they stand on their own in the data of a game (players, values of texts), not inside longer texts. */
export function rename<T>(data: T, names: Map<string, string>): T {
  if (typeof data === 'string') return (names.get(data) ?? data) as T;
  if (Array.isArray(data)) return data.map((x) => rename(x, names)) as T;
  if (data && typeof data === 'object') return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, rename(v, names)])) as T;
  return data;
}
