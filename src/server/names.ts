// Fictional full names for AI players: random first name + surname (female surnames in their own form).
import { randomInt } from 'node:crypto';

const MALE = ['Adam', 'Andrej', 'Boris', 'Dávid', 'Dušan', 'Erik', 'Filip', 'František', 'Igor', 'Ivan', 'Jakub', 'Ján', 'Jozef',
  'Juraj', 'Kamil', 'Ladislav', 'Lukáš', 'Marek', 'Martin', 'Matej', 'Michal', 'Milan', 'Miroslav', 'Ondrej', 'Pavol', 'Peter',
  'Radovan', 'Rastislav', 'Richard', 'Róbert', 'Roman', 'Samuel', 'Stanislav', 'Štefan', 'Tomáš', 'Vladimír', 'Viktor'];
const FEMALE = ['Adela', 'Alena', 'Andrea', 'Barbora', 'Beáta', 'Dana', 'Daniela', 'Diana', 'Ema', 'Eva', 'Gabriela', 'Helena',
  'Ivana', 'Jana', 'Katarína', 'Klára', 'Kristína', 'Lenka', 'Lucia', 'Mária', 'Marta', 'Michaela', 'Monika', 'Natália', 'Nina',
  'Petra', 'Renáta', 'Silvia', 'Simona', 'Soňa', 'Tatiana', 'Terézia', 'Veronika', 'Zuzana'];
/** [male, female] surname forms. */
const SURNAMES: [string, string][] = [
  ['Baláž', 'Balážová'], ['Benko', 'Benková'], ['Bielik', 'Bieliková'], ['Blaško', 'Blašková'], ['Bobák', 'Bobáková'],
  ['Čierny', 'Čierna'], ['Dobrovodský', 'Dobrovodská'], ['Drobný', 'Drobná'], ['Gajdoš', 'Gajdošová'], ['Gregor', 'Gregorová'],
  ['Hanzel', 'Hanzelová'], ['Holub', 'Holubová'], ['Hudec', 'Hudecová'], ['Jurčík', 'Jurčíková'], ['Kollár', 'Kollárová'],
  ['Kostka', 'Kostková'], ['Kováčik', 'Kováčiková'], ['Krajčí', 'Krajčí'], ['Kubala', 'Kubalová'], ['Lacko', 'Lacková'],
  ['Mikuláš', 'Mikulášová'], ['Molnár', 'Molnárová'], ['Novák', 'Nováková'], ['Oravec', 'Oravcová'], ['Paulík', 'Paulíková'],
  ['Petrovič', 'Petrovičová'], ['Polák', 'Poláková'], ['Rybár', 'Rybárová'], ['Sedlák', 'Sedláková'], ['Slanina', 'Slaninová'],
  ['Straka', 'Straková'], ['Šimko', 'Šimková'], ['Tichý', 'Tichá'], ['Urban', 'Urbanová'], ['Valach', 'Valachová'],
  ['Vavrinec', 'Vavrincová'], ['Zelený', 'Zelená'], ['Žiak', 'Žiaková'], ['Zúbek', 'Zúbková'], ['Ondruš', 'Ondrušová'],
];

const pick = <T>(a: readonly T[]) => a[randomInt(a.length)]!;

/** A random full name that nobody in `taken` uses (first names and surnames are kept distinct too). */
export function fictionalName(taken: string[]): string {
  const words = new Set(taken.flatMap((t) => t.toLowerCase().split(/\s+/)));
  for (let i = 0; i < 200; i++) {
    const female = randomInt(2) === 1;
    const first = pick(female ? FEMALE : MALE);
    const [m, f] = pick(SURNAMES);
    const last = female ? f : m;
    if (!words.has(first.toLowerCase()) && !words.has(last.toLowerCase())) return `${first} ${last}`;
  }
  return `${pick(FEMALE)} ${pick(SURNAMES)[1]} ${taken.length + 1}`;
}

const fold = (t: string) => t.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

/** Whether a chat message addresses this name (first name or surname, any Slovak ending). */
export function mentionsName(text: string, name: string): boolean {
  const t = fold(text);
  return fold(name)
    .split(/\s+/)
    .filter((w) => w.length >= 3)
    .some((w) => t.includes(w.length >= 4 ? w.slice(0, -1) : w));
}
