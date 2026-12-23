// The tutorial: a model game against three easy rivals that runs only in the browser.
// The engine and the heuristic bots are the real ones; decks and the rivals' first moves are scripted,
// so that every rule, option and goal comes up. The campaign is explained on its own; what happens after the
// elections (scoring of promises, coalition, opposition cards) comes only once they are over. Pure functions: the UI and the tests drive the same steps.

import { CARD_BY_ID } from '@/engine/cards';
import { apply, createGame, tick, type Action } from '@/engine/engine';
import { ORIENTATIONS, spectrum, type Dir } from '@/engine/orientations';
import { nextRandom } from '@/engine/rng';
import { YEARS, type GameState, type PlayerState } from '@/engine/state';
import { STYLES, StrategyBot, goalDelta, ownerGain } from '@/engine/strategy';
import { plural, poslanci } from '@/engine/text';

export const ME = 'me';
const LUCIA = 'b';
const STEFAN = 'c';
const NINA = 'd';
const RIVALS = [LUCIA, STEFAN, NINA];

export const CHAPTERS = ['Strany', 'Kampaň', 'Voľby a bodovanie', 'Koalícia', 'Vláda: koalícia', 'Vláda: opozícia', 'Dohraj hru'] as const;

export type Figure =
  | { type: 'goal'; mark?: 'seats' | 'own' | 'gain' | 'lose' | 'spectrum' }
  | { type: 'opposition' }
  | { type: 'activities' }
  | { type: 'outcomes' };

/** Something that happens without the player: a rival's action, the clock running out, or a change made by the scenario. */
export type Move = { by: string; action: Action } | { clock: true } | { set: (s: GameState) => void };
type MoveOf = Move | ((s: GameState) => Move | null);

export interface Step {
  id: string;
  chapter: number;
  title: (s: GameState) => string;
  body: (s: GameState) => string[];
  /** What the player should do now (action steps). */
  task?: (s: GameState) => string;
  /** CSS selector of the part of the table the text talks about; ' | ' separates alternatives (computer | phone). */
  target?: string;
  /**
   * Phone: the text sheet normally lies over the half of the table it does not talk about.
   * 'split' = the table shrinks above it, 'names' = the same with only the names and roles of the parties.
   */
  phone?: 'split' | 'names';
  figure?: Figure;
  /** Draw of parties: how much is face up. */
  reveal?: 0 | 1 | 2 | 3;
  /** Rivals play one after another and their last card stays on the table. */
  spot?: boolean;
  /** Rivals' moves appear one after another. */
  slow?: boolean;
  /** Show the game's decision dialogs also while reading. */
  dialogs?: boolean;
  /** The step is skipped unless this holds. */
  when?: (s: GameState) => boolean;
  enter?: MoveOf[];
  leave?: MoveOf[];
  /** Action step: what is allowed (true or the reason why not), when it is finished, and a suggested move. */
  allow?: (a: Action, s: GameState) => true | string;
  done?: (s: GameState) => boolean;
  auto?: (s: GameState) => Action;
  /** Only this card and these cells can be clicked. */
  card?: string;
  cells?: (s: GameState) => number[];
  choices?: { label: string; pick: Choice }[];
}
export type Choice = 'coalition' | 'opposition' | 'end';

// ---------------------------------------------------------------------------
// The model game
// ---------------------------------------------------------------------------

export const PLAYERS = [
  { id: ME, name: 'Tvoja strana', econ: 'individualisti', social: 'humanisti' },
  { id: LUCIA, name: 'Lucia Kostková', econ: 'kapitalisti', social: 'umierneni' },
  { id: STEFAN, name: 'Štefan Hudec', econ: 'centristi', social: 'teokrati' },
  { id: NINA, name: 'Nina Straková', econ: 'kolektivisti', social: 'futuristi' },
] as const;

/** First cards of each deck: the opening hand (4) and then the order of drawing. The rest follows in any order. */
const STACK: Record<string, string[]> = {
  [ME]: ['individualisti-6', 'individualisti-2', 'individualisti-4', 'individualisti-7', 'humanisti-5', 'humanisti-1', 'humanisti-6'],
  [LUCIA]: ['kapitalisti-6', 'kapitalisti-8', 'umierneni-6', 'umierneni-7'],
  [STEFAN]: ['centristi-6', 'centristi-4', 'centristi-8', 'teokrati-6'],
  [NINA]: ['kolektivisti-1', 'kolektivisti-6', 'kolektivisti-4', 'kolektivisti-8'],
};
const TAX = 'individualisti-6'; // hodnota 3, pravicový
const DOCTOR = 'individualisti-7'; // hodnota 2, pravicový
const CHURCH = 'humanisti-6'; // hodnota 3, progresívny
const INSURANCE = 'kapitalisti-6'; // Luciin sľub s hodnotou 3

export const newTutorialGame = (now: number): GameState => {
  const s = createGame(
    PLAYERS.map(({ id, name }) => ({ id, name })),
    { seed: 2026, now, draws: PLAYERS.map(({ econ, social }) => ({ econ, social })) },
  );
  s.deadline = null; // no clock in the tutorial
  return s;
};

const pl = (s: GameState, id: string): PlayerState => s.players.find((p) => p.id === id)!;
const seats = (s: GameState, id: string) => pl(s, id).seats;
const first = (s: GameState, id: string) => (id === ME ? 'ty' : pl(s, id).name.split(' ')[0]!);
const cardName = (id: string) => CARD_BY_ID[id]!.name;
const value = (id: string) => CARD_BY_ID[id]!.value ?? 1;
const total = (staff: Record<string, number>) => Object.values(staff).reduce((a, b) => a + b, 0);
const bodov = (n: number) => `${n} ${plural(n, 'bod', 'body', 'bodov')}`;

/** Deals the prepared cards; the player starts. */
function stack(s: GameState) {
  for (const p of s.players) {
    const all = [...p.hand, ...p.deck];
    const top = STACK[p.id]!;
    const cards = [...top, ...all.filter((id) => !top.includes(id)).sort()];
    p.hand = cards.slice(0, 4);
    p.deck = cards.slice(4);
  }
  s.campaign!.current = 0;
  s.log[s.log.length - 1]!.msg = `Predvolebná kampaň začína. Na ťahu: ${s.players[0]!.name}`;
}

const cell = (r: number, c: number) => r * 5 + c;
const spec = (s: GameState, id: string) => spectrum(pl(s, id).combo);
const freeOf = (s: GameState, id: string) => spec(s, id).filter((c) => s.board[c] === null);
/** `n` free cells of a rival, those listed first being preferred. */
function spots(s: GameState, id: string, n: number, prefer: number[]): number[] {
  const free = freeOf(s, id);
  const order = [...prefer.filter((c) => free.includes(c)), ...free.filter((c) => !prefer.includes(c))];
  return order.slice(0, n);
}
const play = (by: string, cardId: string, prm: (s: GameState) => { cells?: number[]; target?: string } = () => ({})) =>
  (s: GameState): Move => ({ by, action: { type: 'play', cardId, ...prm(s) } });
const does = (by: string, action: Action): Move => ({ by, action });

// ---------------------------------------------------------------------------
// Rivals
// ---------------------------------------------------------------------------

/** Next move of the rivals. In the guided years they never offer help on their own (that would open an unexplained dialog). */
function rivalMove(s: GameState, style = STYLES.builder!, rand = () => 0.5, help = false): Move | null {
  for (const id of RIVALS) {
    const a = new StrategyBot(style, rand).act(s, id);
    if (!a) continue;
    if (!help && a.type === 'place' && s.gov!.promises[a.cardId]!.owner === ME) return does(id, { type: 'ready', ready: true });
    return does(id, a);
  }
  return null;
}
const settle: MoveOf[] = Array.from({ length: 24 }, () => (s: GameState) => rivalMove(s));

/** Free play at the end: easy bots with their own mistakes. */
export function easyMove(s: GameState): Move | null {
  const r = { rng: s.seq * 7919 + s.log.length * 104_729 };
  return rivalMove(s, STYLES.easy, () => nextRandom(r), true);
}

export function applyMove(s: GameState, m: Move, now: number): GameState {
  let next: GameState;
  if ('clock' in m) next = tick({ ...s, deadline: now }, now);
  else if ('set' in m) {
    next = structuredClone(s);
    m.set(next);
  } else next = apply(s, m.by, m.action, now);
  return { ...next, deadline: null };
}

/** The player's and Lucia's camps for the demonstration of both roles. */
export function setRoles(s: GameState, me: 'coalition' | 'opposition') {
  for (const p of s.players) {
    if (me === 'coalition') p.role = p.id === ME || p.id === LUCIA ? 'coalition' : 'opposition';
    else p.role = p.id === ME ? 'opposition' : 'coalition';
    p.premier = p.id === (me === 'coalition' ? ME : LUCIA);
  }
}

// ---------------------------------------------------------------------------
// Texts that depend on the state
// ---------------------------------------------------------------------------

const DIR_ADJ: Record<Dir, string> = { L: 'Ľavicový', R: 'Pravicový', K: 'Konzervatívny', P: 'Progresívny', CE: 'Sivý', US: 'Sivý' };

function onVote(s: GameState) {
  const g = s.gov!;
  const cardId = g.agenda[g.voteIdx]!;
  const pr = g.promises[cardId]!;
  return { cardId, pr, v: value(cardId), delta: goalDelta(pl(s, ME), cardId), dir: DIR_ADJ[ORIENTATIONS[CARD_BY_ID[cardId]!.deck].dir] };
}

export function voteText(s: GameState): { title: string; body: string[]; task: string; yes: boolean } {
  const { cardId, pr, v, delta, dir } = onVote(s);
  const title = `Hlasovanie: ${cardName(cardId)}`;
  const owner = first(s, pr.owner);
  if (pr.owner === ME)
    return {
      title,
      body: [`Tvoj vlastný sľub. Ak prejde, získaš ${ownerGain(pr)} b.: hodnota ${v} × ${poslanci(pr.staff[ME] ?? 0)}.`],
      task: 'Hlasuj ÁNO.',
      yes: true,
    };
  if (delta > 0)
    return {
      title,
      body: [`${dir} sľub je v tvojom cieli. Ak hlasuješ ÁNO a sľub prejde, získaš ${v} b. ${owner} získa ${ownerGain(pr)} b.`],
      task: 'Hlasuj ÁNO.',
      yes: true,
    };
  if (delta < 0)
    return {
      title,
      body: [`${dir} sľub je proti tvojmu cieľu. Hlas ÁNO ťa pri schválení stojí ${v} b. Hlas NIE ťa nestojí nič, ani keď sľub prejde.`],
      task: 'Hlasuj NIE.',
      yes: false,
    };
  const partner = pl(s, ME).role === 'coalition' && pl(s, pr.owner).role === 'coalition';
  return {
    title,
    body: [
      `Sivý sľub ti body nedá ani nevezme. Tvoje ÁNO pomôže iba majiteľovi (${owner}).`,
      partner ? 'Partnerovi z koalície sa oplatí pomôcť, vráti ti to pri tvojich sľuboch.' : 'Za taký hlas si v online hre vypýtaj v chate protislužbu, ešte pred hlasovaním.',
    ],
    task: 'Hlasuj podľa seba.',
    yes: partner,
  };
}

export function resultText(s: GameState): string[] {
  const lv = s.gov!.lastVote!;
  const mine = lv.points?.[ME] ?? 0;
  const out = [`${lv.passed ? 'Sľub prešiel' : 'Sľub neprešiel'}: ${poslanci(lv.yesSeats)} za, treba ${lv.need}.`];
  if (mine > 0) out.push(lv.owner === ME ? `Získavaš ${bodov(mine)} za vlastný splnený sľub.` : `Získavaš ${bodov(mine)}: tvoje ÁNO za sľub v tvojom smere.`);
  else if (mine < 0) out.push(`Strácaš ${bodov(-mine)}: tvoje ÁNO za sľub proti tvojmu cieľu.`);
  else out.push('Tvoje body sa nemenia.');
  const others = Object.entries(lv.points ?? {}).filter(([id]) => id !== ME);
  if (others.length) out.push(others.map(([id, n]) => `${first(s, id)} ${n > 0 ? 'získava' : 'stráca'} ${Math.abs(n)} b.`).join(' '));
  return out;
}

/** Where the player's points came from (read from the game log). */
export function pointSources(s: GameState) {
  const src = { seats: seats(s, ME), own: 0, votes: 0, opposition: 0 };
  for (const { msg } of s.log) {
    const m = /^Tvoja strana (získava|stráca) (\d+) b\. \((.*)\)$/.exec(msg);
    if (!m) continue;
    const n = (m[1] === 'stráca' ? -1 : 1) * Number(m[2]);
    if (m[3]!.startsWith('splnený')) src.own += n;
    else if (m[3]!.startsWith('hlas')) src.votes += n;
    else src.opposition += n;
  }
  return src;
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

type Opts = Partial<Omit<Step, 'id' | 'chapter' | 'title' | 'body' | 'task'>>;
type Text = string | ((s: GameState) => string);
type Texts = string[] | ((s: GameState) => string[]);
const text = (t: Text) => (typeof t === 'function' ? t : () => t);

const read = (chapter: number, id: string, title: Text, body: Texts, o: Opts = {}): Step => ({
  id,
  chapter,
  title: text(title),
  body: typeof body === 'function' ? body : () => body,
  ...o,
});
type Doing = Opts & Required<Pick<Step, 'allow' | 'done' | 'auto'>>;
const doIt = (chapter: number, id: string, title: Text, body: Texts, task: Text, o: Doing): Step => ({
  ...read(chapter, id, title, body, { dialogs: true, ...o }),
  task: text(task),
});

/** The player must play this card; cells and targets may be limited too. */
function playCard(cardId: string, auto: (s: GameState) => { cells?: number[]; target?: string }, target?: string): Doing {
  return {
    card: cardId,
    target: `.hand [data-card="${cardId}"]`,
    allow: (a) => {
      if (a.type !== 'play' || a.cardId !== cardId) return `V ukážke teraz zahraj kartu ${cardName(cardId)}.`;
      if (target && a.target !== target) return `V ukážke vyber hráča ${PLAYERS.find((p) => p.id === target)!.name}.`;
      return true;
    },
    done: (s) => !s.campaign || s.campaign.current !== 0,
    auto: (s) => ({ type: 'play', cardId, ...auto(s) }),
  };
}

const overlap = (s: GameState) => freeOf(s, ME).filter((c) => spec(s, NINA).includes(c));
const rivalsInMine = (s: GameState) => spec(s, ME).filter((c) => s.board[c] !== null && s.board[c] !== ME);
const inYear = (s: GameState, y: number, step: string) => s.phase === 'government' && s.gov!.year === y && s.gov!.step === step;
const slot = (id: string) => `[data-slot="${id}"]`;

const VOTES = 6;
/** Votes of one year: as many rounds as there are promises on the agenda. */
function votes(chapter: number, year: number, extra: (i: number) => { vote?: string[]; result?: string[] }): Step[] {
  return Array.from({ length: VOTES }, (_, i) => [
    doIt(
      chapter,
      `y${year}-vote${i}`,
      (s) => voteText(s).title,
      (s) => [...(extra(i).vote ?? []), ...voteText(s).body],
      (s) => voteText(s).task,
      {
        when: (s) => inYear(s, year, 'voting'),
        enter: RIVALS.map((id) => (s: GameState): Move => does(id, new StrategyBot(STYLES.builder!, () => 0.5).act(s, id)!)),
        allow: (a) => (a.type === 'vote' ? true : 'Najprv hlasuj kartou ÁNO alebo NIE.'),
        done: (s) => s.gov!.step !== 'voting',
        auto: (s) => ({ type: 'vote', yes: voteText(s).yes }),
      },
    ),
    read(chapter, `y${year}-result${i}`, 'Výsledok hlasovania', (s) => [...resultText(s), ...(extra(i).result ?? [])], {
      when: (s) => inYear(s, year, 'result'),
      dialogs: true,
      leave: [{ clock: true }],
    }),
  ]).flat();
}

export const STEPS: Step[] = [
  // ------------------------------------------------------------------ 0 strany
  read(0, 'welcome', 'Vitaj v Democratixe', [
    'Vedieš politickú stranu. Vyhráva strana s najviac politickými bodmi.',
    'Hra má dve časti: predvolebnú kampaň a vládne obdobie. Začneme kampaňou, k vláde sa dostaneme až po voľbách.',
    'Toto je ukážková hra proti 3 ľahkým súperom. Čas tu nebeží a nič nepokazíš.',
  ], { reveal: 0 }),
  read(0, 'econ', 'Žreb 1: ekonomická orientácia', [
    'Každá strana si najprv vyžrebuje ekonomickú orientáciu: ľavicu (červená), stred (sivá) alebo pravicu (zelená).',
    'Tebe pripadli Individualisti, teda pravica.',
  ], { reveal: 1 }),
  read(0, 'social', 'Žreb 2: spoločenská orientácia', [
    'Potom spoločenskú: konzervatívnu (modrá), umiernenú (sivá) alebo progresívnu (žltá).',
    'Tebe pripadli Humanisti, teda progresívny smer. Dve strany nikdy nemajú rovnakú kombináciu farieb.',
  ], { reveal: 2 }),
  read(0, 'party', 'Tvoja strana: Progresívna pravica', [
    'Z oboch orientácií vznikne strana. Od každej dostaneš balíček 8 kariet, spolu 16.',
    'Mriežka ukazuje, kde na plániku získavaš voličov. Znamienka + a − aj zvyšok cieľovej karty si vysvetlíme až po voľbách.',
    'Keď hrajú iba traja, každý si pridá ešte tretí balíček.',
  ], { reveal: 3, target: `.party[data-player="${ME}"]` }),
  read(0, 'rivals', 'Súperi', [
    'Lucia má s tebou spoločnú pravicu. Nina má spoločný progresívny smer, ale opačnú ekonomiku. Štefan ide v spoločenských otázkach proti tebe.',
    'Porovnaj si mriežky: najviac spoločných políčok má s tebou Lucia, najmenej Štefan.',
    'Kliknutím na stranu si pozrieš jej karty.',
  ], { reveal: 3 }),

  // ------------------------------------------------------------------ 1 kampaň
  read(1, 'goal-seats', 'O čo ide v kampani', [
    'V kampani ide o jediné: získať čo najviac voličov.',
    'Každý tvoj volič sa po voľbách zmení na poslanca a za každého poslanca má tvoja strana 1 bod.',
  ], {
    enter: [...PLAYERS.map(({ id }) => does(id, { type: 'ready', ready: true })), { set: stack }],
    figure: { type: 'goal', mark: 'seats' },
  }),
  read(1, 'goal-spectrum', 'Tvoje spektrum', [
    'Voličov získavaš iba na 15 políčkach svojho spektra, teda v rohu medzi pravicou a progresívnym smerom.',
    'Stredové políčko patrí všetkým. Spektrá strán sa prekrývajú, o spoločné políčka sa bojuje.',
  ], { figure: { type: 'goal', mark: 'spectrum' } }),
  read(1, 'board', 'Hrací plánik', [
    'Každé políčko je jeden volič. Kampaň sa končí, keď je na plániku 15 voličov.',
    'Stmavené políčka do tvojho spektra nepatria.',
  ], { target: '.board' }),
  read(1, 'players', 'Strany na jednom mieste', [
    'Tu vidíš, kto má koľko voličov. Zvýraznená je strana na ťahu, teraz si to ty.',
    'Počet kariet v ruke, vyložené sľuby aj obmedzenia strán nájdeš tiež tu. Na telefóne na strany ťukni.',
  ], { target: '.players | .pstrip' }),
  read(1, 'hand', 'Tvoje karty', [
    'V ruke máš 4 karty. Na ťahu zahráš jednu a na konci ťahu si jednu potiahneš.',
    'Sľuby majú vľavo hore číslo. Ostatné karty sú aktivity.',
    'Odhodiť kartu smieš, iba ak sa žiadna z ruky nedá zahrať.',
  ], { target: '.hand' }),
  read(1, 'promise', 'Karta sľubu', [
    'Sľuby sú hlavný zdroj voličov. Zahraný sľub ostane vyložený pred tebou.',
    'Číslo je jeho hodnota. Sľub s hodnotou 3 ti dá 2 voličov, s hodnotou 2 jedného a s hodnotou 1 žiadneho.',
    'Vykladaj ich bez obáv: za nesplnený sľub nie je žiadny trest.',
  ], { target: `.hand [data-card="${TAX}"]` }),
  doIt(1, 't1', 'Tvoj prvý ťah', [
    'Klikni na sľub a potom na 2 voľné políčka. Vyznačené sú tentoraz tie, kam dosiahne aj Nina. Uvidíš, čo to znamená.',
  ], `Zahraj ${cardName(TAX)} a umiestni 2 voličov.`, {
    ...playCard(TAX, (s) => ({ cells: overlap(s).slice(0, 2) })),
    cells: overlap,
  }),
  read(1, 't1-after', 'Prví voliči', [
    'Na plániku máš 2 voličov, sľub leží pri tvojej strane a z balíčka ti pribudla nová karta.',
    'Teraz idú súperi. Hrá sa po poradí v zozname strán.',
  ], { target: '.board' }),
  read(1, 'b1', 'Lucia hrá sľub', [
    'Lucia vykladá sľub s hodnotou 3 a získava 2 voličov. Kartu, ktorú zahrá súper, vždy uvidíš zväčšenú.',
  ], { spot: true, enter: [play(LUCIA, INSURANCE, (s) => ({ cells: spots(s, LUCIA, 2, [cell(3, 4), cell(2, 4), cell(4, 4), cell(3, 3)]) }))] }),
  read(1, 'c1', 'Štefan hrá sľub', ['Aj Štefan získava 2 voličov. Všetko, čo sa stalo, si môžeš prečítať v časti Priebeh hry.'], {
    spot: true,
    enter: [play(STEFAN, 'centristi-6', (s) => ({ cells: spots(s, STEFAN, 2, [cell(1, 4), cell(1, 3), cell(2, 3), cell(0, 4)]) }))],
  }),
  read(1, 'd1', 'Nina ti berie voliča', [
    'Toto je aktivita: Nina presviedča tvojho voliča a jeho figúrku nahrádza svojou.',
    'Môže to urobiť iba na políčku zo svojho spektra. Voliči tam, kam súperi nedosiahnu, sú v bezpečí.',
  ], {
    spot: true,
    enter: [play(NINA, 'kolektivisti-1', (s) => ({ cells: spec(s, NINA).filter((c) => s.board[c] === ME).slice(0, 1) }))],
  }),
  doIt(1, 't2', 'Vráť úder', [
    'Presviedčať vieš aj ty. Oplatí sa brať silnejšiemu súperovi a na políčkach, z ktorých ti voliča ťažko vezmú späť.',
    'Počet voličov na plániku sa presviedčaním nemení.',
  ], `Zahraj ${cardName('individualisti-2')} a vyber 2 cudzích voličov.`, playCard('individualisti-2', (s) => ({ cells: rivalsInMine(s).slice(0, 2) }))),
  read(1, 'b2', 'Lucia hrá malý sľub', [
    'Sľub s hodnotou 1 nedáva žiadneho voliča. Načo je dobrý, uvidíš po voľbách.',
  ], { spot: true, enter: [play(LUCIA, 'kapitalisti-8')] }),
  read(1, 'c2', 'Štefan ťa obmedzuje', [
    'Niektoré aktivity brzdia súperov. V najbližšom ťahu nesmieš hrať sľub.',
    'Obmedzenie platí iba na jeden ťah a vidíš ho aj pri svojej strane.',
  ], { spot: true, enter: [play(STEFAN, 'centristi-4', () => ({ target: ME }))] }),
  read(1, 'd2', 'Nina hrá sľub', ['Nina získava ďalších 2 voličov. Na ťahu si zasa ty, ale bez sľubov.'], {
    spot: true,
    enter: [play(NINA, 'kolektivisti-6', (s) => ({ cells: spots(s, NINA, 2, [cell(1, 0), cell(2, 1), cell(3, 0), cell(1, 1), cell(2, 0)]) }))],
  }),
  read(1, 'activities', 'Čo všetko vedia aktivity', [
    'Každý balíček má 2 presviedčacie karty a 3 špeciálne. Toto sú všetky účinky v hre.',
    'Text účinku je vždy priamo na karte. Kliknutím kedykoľvek kartu zväčšíš.',
  ], { figure: { type: 'activities' } }),
  doIt(1, 't3', 'Zablokuj súpera', [
    'Investigatívny novinár zakáže vybranej strane zahrať v jej najbližšom ťahu sľub. Bez sľubu sa noví voliči získavajú ťažko, preto to zabolí.',
  ], 'Zahraj Investigatívneho novinára a vyber Ninu.', playCard('individualisti-4', () => ({ target: NINA }), NINA)),
  read(1, 'round3', 'Súperi sú na ťahu', [
    'Lucia získava voličov veľkým sľubom, Štefan vykladá malý.',
    'Nina kvôli tebe sľub hrať nesmie, a tak vracia úder: v najbližšom ťahu smieš hrať iba sľub.',
  ], {
    spot: true,
    enter: [
      play(LUCIA, 'umierneni-6', (s) => ({ cells: spots(s, LUCIA, 2, [cell(0, 2), cell(0, 3), cell(1, 2)]) })),
      play(STEFAN, 'centristi-8'),
      play(NINA, 'kolektivisti-4', () => ({ target: ME })),
    ],
  }),
  doIt(1, 't4', 'Stredný sľub', [
    'Sľub s hodnotou 2 ti dá 1 voliča. Vyber mu políčko, kam dosiahne čo najmenej súperov.',
    'V online hre máš na ťah 60 sekúnd. Kto nestihne, príde o náhodnú kartu z ruky.',
  ], `Zahraj ${cardName(DOCTOR)} a umiestni 1 voliča.`, playCard(DOCTOR, (s) => ({ cells: freeOf(s, ME).slice(-1) }))),
  read(1, 'round4', 'Kampaň vrcholí', [
    'Po ťahoch súperov je na plániku 14 voličov. Pätnásty kampaň okamžite ukončí.',
    'Kto by mal vtedy získať dvoch voličov, položí už iba jedného.',
    'Keby sa všetky sľuby minuli skôr, každá strana by na konci svojho ťahu dostala jedného voliča zadarmo.',
  ], {
    spot: true,
    enter: [
      play(LUCIA, 'umierneni-7', (s) => ({ cells: spots(s, LUCIA, 1, [cell(0, 3), cell(1, 2), cell(0, 4)]) })),
      play(STEFAN, 'teokrati-6', (s) => ({ cells: spots(s, STEFAN, 2, [cell(0, 0), cell(0, 1), cell(1, 1), cell(2, 0)]) })),
      play(NINA, 'kolektivisti-8'),
    ],
  }),
  doIt(1, 't5', 'Posledný ťah kampane', [
    'Tentoraz môžeš kampaň ukončiť ty. Sľub s hodnotou 3 by ti dal 2 voličov, na plánik sa však zmestí už iba jeden.',
  ], `Zahraj ${cardName(CHURCH)} a umiestni posledného voliča.`, playCard(CHURCH, (s) => ({ cells: freeOf(s, ME).slice(0, 1) }))),

  // ------------------------------------------------------- 2 voľby a bodovanie
  read(2, 'election', 'Výsledky volieb', (s) => [
    `Voliči sa zmenili na poslancov. Tvoja strana ich má ${seats(s, ME)}, a teda má aj ${bodov(seats(s, ME))}.`,
    'Pri rovnosti je vyššie strana s menším počtom sľubov. Strana bez jediného poslanca z hry vypadáva.',
  ], { target: '.center-panel' }),
  read(2, 'goal', 'Teraz prídu na rad sľuby', [
    'Po kampani sa 4 roky vládne. Strany plnia sľuby, ktoré v kampani vyložili, a získavajú za ne ďalšie body.',
    'Sľub splníš tak, že ho tvoji poslanci pripravia a parlament ho schváli.',
    'Koľko bodov ti sľuby prinesú, ukazuje pravá časť tvojej cieľovej karty. Prejdeme si ju po riadkoch.',
  ], { figure: { type: 'goal' } }),
  read(2, 'goal-own', 'Body za vlastné sľuby', [
    'Keď parlament schváli tvoj sľub, získaš jeho hodnotu za každého svojho poslanca, ktorý ho pripravoval.',
    'Príklad: sľub s hodnotou 3 a na ňom 3 tvoji poslanci, to je 9 bodov.',
    'Hodnota zároveň určuje, koľko poslancov treba. Sľub s hodnotou 1 preto pripraví jediný poslanec.',
  ], { figure: { type: 'goal', mark: 'own' } }),
  read(2, 'goal-gain', 'Body za cudzie sľuby', [
    'Ak hlasuješ ÁNO za cudzí pravicový alebo progresívny sľub a ten prejde, získaš jeho hodnotu.',
    'Práve tieto dva smery ukazuje zelený a žltý štvorček pri tvojej strane.',
  ], { figure: { type: 'goal', mark: 'gain' } }),
  read(2, 'goal-lose', 'Pozor na sľuby proti tebe', [
    'Ak hlasuješ ÁNO za ľavicový alebo konzervatívny sľub a ten prejde, jeho hodnotu stratíš.',
    'Pri hlase NIE nestrácaš nič. Sivé sľuby ti body nedajú ani nevezmú.',
  ], { figure: { type: 'goal', mark: 'lose' } }),

  // ------------------------------------------------------ 3 koalícia a opozícia
  read(3, 'coalition', 'Koalícia', [
    'Vládnuť budú strany, ktoré majú spolu väčšinu: aspoň 8 z 15 poslancov. Navrhuje sa od najsilnejšej strany.',
    'Každý navrhnutý partner musí súhlasiť, jedno NIE stačí na odmietnutie. Po 2 neúspešných kolách vytvoria koalíciu najsilnejšie strany.',
    'Koalícia má dosť hlasov, aby si navzájom schválila sľuby.',
  ], { target: '.center-panel' }),
  read(3, 'goal-opposition', 'Opozícia', [
    'Kto sa do koalície nedostane, je v opozícii. Aj tak pripravuje sľuby a hlasuje, navyše má dve karty.',
    'Antikampaň dáva bod za každého poslanca, ktorého na ňu strana položí, ak ju nezahrá aj niekto ďalší.',
    'Kritika odstráni poslanca zo sľubu súpera. Body dáva, iba keď ju zahrajú aspoň dve strany a nikto nezahrá Antikampaň.',
  ], { figure: { type: 'opposition' } }),
  doIt(3, 'propose', 'Navrhni koalíciu', (s) => [
    `Partnera hľadaj medzi stranami s rovnakou farbou, ich sľuby prinášajú body aj tebe. S Luciou máš spoločnú pravicu a spolu máte ${poslanci(seats(s, ME) + seats(s, LUCIA))}.`,
    'Premiér určuje poradie hlasovania o sľuboch. Nechaj túto výhodu svojej strane.',
  ], 'Zaškrtni Luciu, premiéra nechaj pri svojej strane a klikni na Navrhnúť.', {
    allow: (a) =>
      a.type === 'propose' && a.premier === ME && a.members.length === 2 && a.members.includes(LUCIA)
        ? true
        : 'V ukážke navrhni koalíciu s Luciou a premiérom z tvojej strany.',
    done: (s) => !!s.coalition?.proposal,
    auto: () => ({ type: 'propose', members: [ME, LUCIA], premier: ME }),
  }),
  read(3, 'formed', 'Koalícia vznikla', [
    'Lucia súhlasí. Štefan a Nina sú v opozícii.',
    'Keď návrh dostaneš ty, odpovieš kartou ÁNO alebo NIE. V online hre sa vopred dohodnite v chate, komu čo podporíte.',
  ], { target: '.players | .gov-rows', phone: 'names', enter: [does(LUCIA, { type: 'voteProposal', accept: true })] }),

  // -------------------------------------------------------- 4 vláda v koalícii
  read(4, 'government', 'Štyri roky vlády', [
    'Každý rok má štyri kroky: parlamentné výbory, tlačový brífing, poslanecké grémium a hlasovanie.',
    'Každá strana má svoj riadok s vyloženými sľubmi. Prvý je ten tvoj.',
  ], { target: `.gov-row[data-player="${ME}"]` }),
  read(4, 'committees', 'Krok 1: parlamentné výbory', [
    'Poslancov rozdeľuješ na sľuby. Sľub ide na hlasovanie, až keď je na ňom toľko poslancov, aká je jeho hodnota.',
    'Na jeden sľub pridáš najviac 1 poslanca za rok. Sľub s hodnotou 3 teda bez pomoci pripravuješ 3 roky.',
    'Tlačidlom − poslanca vezmeš späť.',
  ], { target: `.gov-row[data-player="${ME}"]` }),
  doIt(4, 'place1', 'Najprv stredný sľub', [
    'Na sľube s hodnotou 2 stačia dvaja poslanci. Jedného dáš ty a s druhým ti môže niekto pomôcť.',
  ], `Klikni na + pri sľube ${cardName(DOCTOR)}.`, {
    target: slot(DOCTOR),
    allow: (a) => (a.type === 'place' && a.cardId === DOCTOR ? true : `V ukážke pridaj poslanca na sľub ${cardName(DOCTOR)}.`),
    done: (s) => (s.gov!.promises[DOCTOR]!.staff[ME] ?? 0) > 0,
    auto: () => ({ type: 'place', cardId: DOCTOR }),
  }),
  doIt(4, 'place2', 'Mysli na ďalšie roky', [
    'Veľké sľuby treba začať pripravovať hneď, inak ich do konca 4. roka nestihneš. Tvoji 3 poslanci na sľube s hodnotou 3 prinesú 9 bodov.',
  ], 'Pridaj po 1 poslancovi na oba svoje sľuby s hodnotou 3.', {
    target: `.gov-row[data-player="${ME}"]`,
    allow: (a) => (a.type === 'place' && (a.cardId === TAX || a.cardId === CHURCH) ? true : 'V ukážke pridaj po 1 poslancovi na svoje sľuby s hodnotou 3.'),
    done: (s) => [TAX, CHURCH].every((id) => (s.gov!.promises[id]!.staff[ME] ?? 0) > 0),
    auto: (s) => ({ type: 'place', cardId: (s.gov!.promises[TAX]!.staff[ME] ?? 0) > 0 ? CHURCH : TAX }),
  }),
  doIt(4, 'help-in', 'Lucia ponúka pomoc', [
    'Cudzí poslanec môže prísť na tvoj sľub iba s tvojím súhlasom. Tento bude vďaka nemu hotový už tento rok.',
    'Body za sľub máš len za svojich poslancov. Lucia pomáha, lebo pravicový sľub má v cieli tiež.',
    'Koho odmietneš, ten sa k tomuto sľubu môže prihlásiť znova až o rok.',
  ], 'Klikni na Prijať.', {
    enter: [does(LUCIA, { type: 'place', cardId: DOCTOR })],
    allow: (a) => (a.type === 'respond' && a.accept ? true : 'V ukážke Luciinu pomoc prijmi.'),
    done: (s) => !s.gov!.requests.length,
    auto: (s) => ({ type: 'respond', requestId: s.gov!.requests[0]!.id, accept: true }),
  }),
  doIt(4, 'help-out', 'Pomôž aj ty', [
    'Rovnako môžeš pomôcť ty. Keď sľub v tvojom smere prejde rýchlejšie, skôr za svoje ÁNO získaš body.',
    'Figúrka je polopriehľadná, kým majiteľ nesúhlasí.',
  ], `Klikni na + pri Luciinom sľube ${cardName(INSURANCE)}.`, {
    target: slot(INSURANCE),
    allow: (a) => (a.type === 'place' && a.cardId === INSURANCE ? true : `V ukážke pridaj poslanca na sľub ${cardName(INSURANCE)}.`),
    done: (s) => s.gov!.requests.some((r) => r.from === ME),
    auto: () => ({ type: 'place', cardId: INSURANCE }),
  }),
  read(4, 'rivals-place', 'Ostatní rozdeľujú poslancov', [
    'Lucia tvoju pomoc prijíma a pripravuje vlastné sľuby.',
    'Štefan a Nina dávajú poslancov aj na karty opozície. Tie ležia lícom dolu: vidíš iba počet poslancov, nie to, o ktorú kartu ide.',
  ], {
    target: RIVALS.map((id) => `.gov-row[data-player="${id}"]`).join(','),
    slow: true,
    enter: [
      (s) => does(LUCIA, { type: 'respond', requestId: s.gov!.requests[0]!.id, accept: true }),
      does(LUCIA, { type: 'place', cardId: 'kapitalisti-8' }),
      does(LUCIA, { type: 'place', cardId: 'umierneni-7' }),
      does(LUCIA, { type: 'ready', ready: true }),
      does(STEFAN, { type: 'place', cardId: 'centristi-8' }),
      (s) => does(STEFAN, { type: 'setOpposition', card: 'kritika', count: seats(s, STEFAN) - 1 }),
      does(STEFAN, { type: 'ready', ready: true }),
      does(NINA, { type: 'place', cardId: 'kolektivisti-8' }),
      (s) => does(NINA, { type: 'setOpposition', card: 'kritika', count: seats(s, NINA) - 1 }),
      does(NINA, { type: 'ready', ready: true }),
    ],
  }),
  doIt(4, 'ready', 'Hotovo', [
    'Použiť všetkých poslancov nemusíš. Výbory sa skončia, keď sú pripravené všetky strany, v online hre najneskôr po 2 minútach.',
  ], 'Klikni na Hotovo.', {
    target: '.strip button.primary',
    allow: (a) => (a.type === 'ready' && a.ready ? true : 'V ukážke teraz klikni na Hotovo.'),
    done: (s) => s.gov!.step !== 'committees',
    auto: () => ({ type: 'ready', ready: true }),
  }),
  read(4, 'briefing', 'Krok 2: tlačový brífing', [
    'Opozícia odhaľuje karty. Štefan aj Nina hrajú Kritiku, a tak má každá z ich strán bod za svojho poslanca na karte.',
    'Každý kritik navyše odstráni 1 cudzieho poslanca. Tentoraz prichádzaš o dvoch: jedného na svojom a jedného na Luciinom sľube.',
    'O rok ich môžeš použiť znova. O sľube, ktorému poslanec chýba, sa tento rok nehlasuje.',
  ], {
    target: '.briefing-stage',
    enter: [
      does(STEFAN, { type: 'criticize', cardId: TAX, target: ME }),
      does(NINA, { type: 'criticize', cardId: INSURANCE, target: ME }),
    ],
  }),
  read(4, 'outcomes', 'Ako sa vyhodnotia karty opozície', [
    'Kritici si pomáhajú, kým ich niekto nepodrazí: jediná Antikampaň im zoberie všetky body.',
    'Opozícia sa preto dohaduje rovnako ako koalícia, a rovnako môže podviesť.',
  ], { figure: { type: 'outcomes' }, leave: [{ clock: true }] }),
  doIt(4, 'caucus', 'Krok 3: poslanecké grémium', [
    'Na hlasovanie idú iba sľuby s plným počtom poslancov. Poradie určuje premiér, teraz teda ty.',
    'Zvyčajne sa oplatí dať vlastné sľuby dopredu, kým máš istú podporu partnera.',
  ], 'Šípkami uprav poradie a potvrď ho.', {
    when: (s) => inYear(s, 1, 'caucus'),
    allow: (a) => (a.type === 'order' ? true : 'Najprv potvrď poradie hlasovania.'),
    done: (s) => s.gov!.step !== 'caucus',
    auto: (s) => ({ type: 'order', cardIds: [...s.gov!.agenda].sort((a, b) => Number(s.gov!.promises[b]!.owner === ME) - Number(s.gov!.promises[a]!.owner === ME)) }),
  }),
  ...votes(4, 1, (i) =>
    i === 0
      ? {
          vote: ['Krok 4: parlament hlasuje. Každá strana hlasuje všetkými svojimi poslancami naraz a treba ich aspoň 8.'],
          result: ['Poslanci zo sľubu sa po hlasovaní vracajú svojim stranám.'],
        }
      : i === 1
        ? { vote: ['Počas hlasovania sa nediskutuje. V online hre máš na hlas 10 sekúnd, kto nestihne, tomu sa ráta NIE.'] }
        : {},
  ),

  // -------------------------------------------------------- 5 vláda v opozícii
  read(5, 'swap', 'Rok 2: skús si opozíciu', [
    'Pre ukážku si teraz vymeníme roly. Vládnu Lucia, Štefan a Nina, tvoja strana je v opozícii.',
    'V skutočnej hre sa roly po zostavení koalície už nemenia.',
  ], {
    target: '.players | .gov-rows',
    phone: 'names',
    enter: [{ set: (s) => setRoles(s, 'opposition') }],
  }),
  read(5, 'opp-cards', 'Karty opozície', [
    'Antikampaň ti dá bod za každého poslanca, ktorého na ňu položíš. V opozícii je teraz iba tvoja strana, takže ti ju nikto nezruší.',
    'Kritika bez ďalšieho kritika body nedá, zato odstráni 1 cudzieho poslanca. Ak tým zablokuješ hotový sľub, súper príde o body.',
    'Sľuby môžeš pripravovať aj v opozícii, na schválenie však potrebuješ hlasy ostatných.',
  ], { figure: { type: 'opposition' }, enter: settle }),
  doIt(5, 'opp-play', 'Zahraj kartu opozície', [
    'Tlačidlom ⇄ prepneš medzi Antikampaňou a Kritikou, tlačidlom + pridáš poslanca. Vyber si, čo chceš vyskúšať.',
    'Nezabudni pridať po 1 poslancovi aj na vlastné sľuby, nech ich do 4. roka stihneš.',
  ], 'Daj na kartu opozície aspoň 1 poslanca a klikni na Hotovo.', {
    target: `.gov-row[data-player="${ME}"]`,
    allow: (a, s) => {
      if (a.type === 'ready') return s.gov!.opp[ME]?.count ? true : 'Najprv daj aspoň 1 poslanca na kartu opozície.';
      if (a.type === 'place' && s.gov!.promises[a.cardId]?.owner !== ME) return 'V tejto ukážke pripravuj iba vlastné sľuby.';
      return a.type === 'setOpposition' || a.type === 'place' || a.type === 'unplace' ? true : 'Teraz rozdeľuj poslancov.';
    },
    done: (s) => s.gov!.step !== 'committees',
    auto: (s) => {
      const promise = [CHURCH, TAX].map((id) => s.gov!.promises[id]!).find((pr) => (pr.staff[ME] ?? 0) === (pr.yearStart[ME] ?? 0))?.cardId;
      if (promise) return { type: 'place', cardId: promise };
      return s.gov!.opp[ME]?.count ? { type: 'ready', ready: true } : { type: 'setOpposition', card: 'kritika', count: 2 };
    },
  }),
  doIt(5, 'criticize', 'Odstráň poslanca', [
    'Kritika ti teraz dovolí odstrániť jedného cudzieho poslanca. Najviac zabolí na sľube, ktorý je už hotový: tento rok sa o ňom hlasovať nebude.',
  ], 'Vyber poslanca, ktorého odstrániš.', {
    when: (s) => inYear(s, 2, 'briefing') && s.gov!.pendingRemovals.includes(ME),
    allow: (a) => (a.type === 'criticize' || a.type === 'skipCriticize' ? true : 'Najprv vyber poslanca.'),
    done: (s) => !s.gov!.pendingRemovals.includes(ME),
    auto: (s) => {
      const full = Object.values(s.gov!.promises)
        .filter((pr) => !pr.done && pr.owner !== ME && total(pr.staff) > 0)
        .sort((a, b) => Number(total(b.staff) >= value(b.cardId)) - Number(total(a.staff) >= value(a.cardId)))[0];
      const target = full && Object.entries(full.staff).find(([id, n]) => id !== ME && n > 0)?.[0];
      return full && target ? { type: 'criticize', cardId: full.cardId, target } : { type: 'skipCriticize' };
    },
  }),
  read(5, 'opp-result', 'Výsledok brífingu', (s) => {
    const br = s.gov!.briefing!;
    const pts = br.points[ME] ?? 0;
    const hit = br.removals.find((r) => r.by === ME);
    return [
      pts ? `Antikampaň ti priniesla ${bodov(pts)}.` : 'Osamotená Kritika body neprináša.',
      hit
        ? `${hit.blocked ? 'Sľub' : 'Zo sľubu'} ${cardName(hit.cardId)} ${hit.blocked ? 'tento rok na hlasovanie nejde.' : 'odišiel jeden poslanec, súper ho musí o rok pridať znova.'}`
        : 'Rozloženie sľubov sa nemení, hlasovať sa bude o všetkých hotových.',
    ];
  }, { target: '.briefing-stage', when: (s) => inYear(s, 2, 'briefing'), leave: [{ clock: true }] }),
  read(5, 'opp-caucus', 'Poradie určuje niekto iný', ['Premiérom je teraz Lucia, a tak o poradí hlasovania nerozhoduješ. O hlasoch sa však dá vyjednávať až do začiatku hlasovania.'], {
    target: '.strip',
    when: (s) => inYear(s, 2, 'caucus'),
    leave: [(s) => does(LUCIA, { type: 'order', cardIds: s.gov!.agenda })],
  }),
  ...votes(5, 2, (i) => (i === 0 ? { vote: ['Hlasuje aj opozícia, a za sľuby vo svojom smere získava body rovnako ako koalícia.'] } : {})),

  // ----------------------------------------------------------------- 6 dohranie
  read(6, 'free', 'Posledné dva roky sú na tebe', [
    'Teraz už poznáš všetky kroky. Roky 3 a 4 odohraj bez pokynov, dostaneš už iba rady.',
    'V ktorej role chceš pokračovať?',
  ], {
    choices: [
      { label: 'V koalícii', pick: 'coalition' },
      { label: 'V opozícii', pick: 'opposition' },
      { label: 'Preskočiť na záver', pick: 'end' },
    ],
  }),
];

// ---------------------------------------------------------------------------
// Running the steps
// ---------------------------------------------------------------------------

export interface Run {
  s: GameState;
  i: number;
  /** Moves of the current step that still have to happen. */
  queue: MoveOf[];
  /** The clock of the model game; every move has its own time. */
  t: number;
  /** Earlier steps, for going back. */
  past: { s: GameState; i: number }[];
  /** State when the current step was ready for the player. */
  start: GameState;
}

export function startRun(now: number): Run {
  const s = newTutorialGame(now);
  return { s, i: 0, queue: [], t: now, past: [], start: s };
}

export const stepOf = (r: Run): Step => STEPS[r.i]!;

/** Plays the next queued move; when none is left, the step is ready for the player. */
export function flush(r: Run, all = false): Run {
  let { s, t } = r;
  let queue = r.queue;
  while (queue.length) {
    const m = typeof queue[0] === 'function' ? queue[0](s) : queue[0]!;
    queue = queue.slice(1);
    if (!m) continue;
    t += 1000;
    s = applyMove(s, m, t);
    if (!all) break;
  }
  return { ...r, s, t, queue, start: s };
}

/** Moves on to the next step that makes sense in the current state. */
export function next(r: Run): Run {
  let { s, t } = r;
  for (const m of stepOf(r).leave ?? []) {
    const move = typeof m === 'function' ? m(s) : m;
    if (!move) continue;
    t += 1000;
    s = applyMove(s, move, t);
  }
  let i = Math.min(r.i + 1, STEPS.length - 1);
  while (i < STEPS.length - 1 && STEPS[i]!.when && !STEPS[i]!.when!(s)) i++;
  return { s, t, i, queue: STEPS[i]!.enter ?? [], past: [...r.past, { s: r.start, i: r.i }], start: s };
}

export function back(r: Run): Run {
  const prev = r.past.at(-1);
  return prev ? { ...r, ...prev, queue: [], past: r.past.slice(0, -1), start: prev.s } : r;
}

/** Applies a move to the run, one second later. */
export function move(r: Run, m: Move): Run {
  const t = r.t + 1000;
  return { ...r, s: applyMove(r.s, m, t), t };
}

/** The player's action in an action step: a refusal text, or the run after it. */
export function act(r: Run, a: Action): Run | string {
  const st = stepOf(r);
  if (!st.allow || r.queue.length) return 'Pokračuj tlačidlom Ďalej.';
  const ok = st.allow(a, r.s);
  return ok === true ? move(r, { by: ME, action: a }) : ok;
}

export const isDone = (r: Run) => stepOf(r).done?.(r.s) ?? true;

/** Finishes the current step for the player. */
export function finishStep(r: Run): Run {
  let run = flush(r, true);
  const st = stepOf(run);
  for (let k = 0; st.auto && !st.done!(run.s) && k < 10; k++) run = move(run, { by: ME, action: st.auto(run.s) });
  return run;
}

/** Jumps to a step: everything before it is played by the suggested moves. */
export function jump(now: number, until: (st: Step) => boolean): Run {
  let r = startRun(now);
  while (!until(stepOf(r)) && r.i < STEPS.length - 1) r = next(finishStep(r));
  return flush(r, true);
}

/** Rest of the game without the player: everybody plays by the heuristic. */
export function playToEnd(s: GameState, now: number): GameState {
  const bot = new StrategyBot(STYLES.builder!, () => 0.5);
  let t = now;
  for (let k = 0; k < 2000 && s.phase !== 'ended'; k++) {
    t += 1000;
    const mine = bot.act(s, ME);
    const m: Move = mine ? does(ME, mine) : rivalMove(s) ?? { clock: true };
    s = applyMove(s, m, t);
  }
  return s;
}

/** Free years: nobody has anything to decide, the game waits for the clock (that is, for the player's click). */
export const waitsForClock = (s: GameState): boolean =>
  s.phase === 'government' &&
  ((s.gov!.step === 'briefing' && !s.gov!.pendingRemovals.length) || s.gov!.step === 'result' || (s.gov!.step === 'caucus' && !s.gov!.agenda.length));

/** Advice during the free years. */
export function hint(s: GameState): { title: string; body: string[] } {
  const p = pl(s, ME);
  if (s.phase === 'ended') {
    const place = s.players.filter((x) => x.points > p.points).length + 1;
    const src = pointSources(s);
    return {
      title: place === 1 ? 'Koniec hry: vyhrávaš!' : `Koniec hry: ${place}. miesto`,
      body: [
        `Tvoja strana má ${bodov(p.points)}: za poslancov ${src.seats}, za vlastné sľuby ${src.own}, za hlasovanie ${src.votes}, za opozíciu ${src.opposition}.`,
        'Tri rady na záver: každý volič je bod aj poslanec na 4 roky. Veľké sľuby začni pripravovať hneď v 1. roku. Hlasuj ÁNO, iba keď ti to prinesie body alebo protislužbu.',
      ],
    };
  }
  const g = s.gov!;
  switch (g.step) {
    case 'committees': {
      if (g.ready.includes(ME)) return { title: 'Výbory', body: ['Čaká sa na ostatné strany.'] };
      const ask = g.requests.find((q) => g.promises[q.cardId]!.owner === ME);
      if (ask)
        return {
          title: 'Ponuka pomoci',
          body: [`${first(s, ask.from)} chce prísť na tvoj sľub ${cardName(ask.cardId)}. Prijmi, ak bude sľub vďaka tomu skôr hotový: tvoje body za vlastných poslancov ostanú.`],
        };
      // One own poslanec a year, so only promises that can still be finished are worth it.
      const left = YEARS - g.year + 1;
      const reachable = Object.values(g.promises).filter((pr) => pr.owner === ME && !pr.done && value(pr.cardId) - total(pr.staff) <= left);
      return {
        title: `Rok ${g.year}: výbory`,
        body: [
          reachable.length
            ? `Do konca hry ešte stihneš: ${reachable.map((pr) => cardName(pr.cardId)).join(', ')}.`
            : 'Vlastné sľuby už bez pomoci nestihneš, skús pomôcť sľubom vo svojom smere.',
          p.role === 'opposition'
            ? 'Voľných poslancov daj na kartu opozície, Antikampaň ti dá bod za každého.'
            : 'Mysli aj na hlasy: sľub podporí partner alebo strana s rovnakou farbou.',
          'Keď skončíš, klikni na Hotovo.',
        ],
      };
    }
    case 'briefing':
      return g.pendingRemovals.includes(ME)
        ? { title: 'Kritika', body: ['Vyber poslanca, ktorého odstrániš. Najviac zabolí na hotovom sľube.'] }
        : { title: 'Tlačový brífing', body: ['Pozri si, čo hrala opozícia a ktoré sľuby zasiahla.'] };
    case 'caucus':
      if (!g.agenda.length) return { title: 'Poslanecké grémium', body: ['Tento rok nie je pripravený žiadny sľub, hlasovať sa nebude.'] };
      return { title: 'Poslanecké grémium', body: [p.premier ? 'Poradie hlasovania určuješ ty. Svoje sľuby daj dopredu.' : 'Poradie hlasovania určuje premiér.'] };
    case 'voting': {
      if (ME in g.votes) return { title: 'Hlasovanie', body: ['Čaká sa na ostatné hlasy.'] };
      const v = voteText(s);
      return { title: v.title, body: [...v.body, v.task] };
    }
    default:
      return { title: 'Výsledok hlasovania', body: resultText(s) };
  }
}
