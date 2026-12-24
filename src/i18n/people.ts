// Fictional people of the game: AI players and the rivals in the tutorial.
// Every person has a first name known in all languages, slightly adapted (Lucia, Lucie, Lucy), and a surname
// that is the same everywhere; in Slovak and Czech, women's surnames only add "ová".
// The game stores the Slovak full name; everybody sees the name in their own language.
import type { Dict, Lang } from './text';

export interface Person {
  first: Record<Lang, string>;
  last: string;
  female: boolean;
}

/** First name in one form for all languages, or [sk, cs, en, de]. */
const person = (female: boolean) => (first: string | [string, string, string, string], last: string): Person => {
  const [sk, cs, en, de] = typeof first === 'string' ? [first, first, first, first] : first;
  return { first: { sk, cs, en, de }, last, female };
};
const woman = person(true);
const man = person(false);

export const PEOPLE: Person[] = [
  woman(['Adela', 'Adéla', 'Adele', 'Adele'], 'Winter'),
  woman(['Lucia', 'Lucie', 'Lucy', 'Lucia'], 'Adler'),
  woman('Nina', 'Keller'),
  woman(['Eva', 'Eva', 'Eve', 'Eva'], 'Sommer'),
  woman(['Monika', 'Monika', 'Monica', 'Monika'], 'Lambert'),
  woman('Laura', 'Falk'),
  woman(['Veronika', 'Veronika', 'Veronica', 'Veronika'], 'Steiner'),
  woman(['Helena', 'Helena', 'Helen', 'Helene'], 'Urban'),
  woman(['Júlia', 'Julie', 'Julia', 'Julia'], 'Lorenz'),
  woman('Diana', 'Wolf'),
  man('Adam', 'Vogel'),
  man(['Peter', 'Petr', 'Peter', 'Peter'], 'Winkler'),
  man(['Tomáš', 'Tomáš', 'Thomas', 'Thomas'], 'Baran'),
  man(['Viktor', 'Viktor', 'Victor', 'Viktor'], 'Moser'),
  man(['Filip', 'Filip', 'Philip', 'Philipp'], 'Stern'),
  man('Oliver', 'Hartman'),
  man(['Jakub', 'Jakub', 'Jacob', 'Jakob'], 'Weber'),
  man('Daniel', 'Kramer'),
  man(['Lukáš', 'Lukáš', 'Lucas', 'Lukas'], 'Roth'),
  man(['Štefan', 'Štěpán', 'Stephen', 'Stefan'], 'Hofman'),
];

export const fullName = (p: Person, lang: Lang) => `${p.first[lang]} ${p.last}${p.female && (lang === 'sk' || lang === 'cs') ? 'ová' : ''}`;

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
  Object.fromEntries(PEOPLE.flatMap((p) => [[fullName(p, 'sk'), fullName(p, lang)], [p.first.sk, p.first[lang]]]));

/** Replaces names wherever they stand on their own in the data of a game (players, values of texts), not inside longer texts. */
export function rename<T>(data: T, names: Map<string, string>): T {
  if (typeof data === 'string') return (names.get(data) ?? data) as T;
  if (Array.isArray(data)) return data.map((x) => rename(x, names)) as T;
  if (data && typeof data === 'object') return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, rename(v, names)])) as T;
  return data;
}
