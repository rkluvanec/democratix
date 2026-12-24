// The tutorial: a model game against three easy rivals that runs only in the browser.
// The engine and the heuristic bots are the real ones; decks and the rivals' first moves are scripted,
// so that every rule, option and goal comes up. The campaign is explained on its own; what happens after the
// elections (scoring of promises, coalition, opposition cards) comes only once they are over. Pure functions: the UI and the tests drive the same steps.

import { CARD_BY_ID } from '@/engine/cards';
import { apply, createGame, idle, tick, type Action } from '@/engine/engine';
import { ORIENTATIONS, spectrum, type Dir } from '@/engine/orientations';
import { nextRandom } from '@/engine/rng';
import { YEARS, type GameState, type PlayerState } from '@/engine/state';
import { STYLES, StrategyBot, goalDelta, ownerGain } from '@/engine/strategy';
import { list, msg, sk, type Msg, type Text } from '@/i18n/text';

export const ME = 'me';
const LUCIA = 'b';
const STEFAN = 'c';
const NINA = 'd';
const RIVALS = [LUCIA, STEFAN, NINA];
/** Whose promise (nominative) and whose MP (accusative); of the rivals' promises also the genitive. */
const OF: Record<string, [string, string]> = {
  [ME]: ['tvoj', 'tvojho'],
  [LUCIA]: ['Luciin', 'Luciinho'],
  [STEFAN]: ['Štefanov', 'Štefanovho'],
  [NINA]: ['Ninin', 'Nininho'],
};

export const CHAPTERS = ['Strany', 'Kampaň', 'Voľby a body', 'Koalícia', 'Vláda: koalícia', 'Vláda: opozícia', 'Dohraj hru'] as const;

export type Figure =
  | { type: 'goal'; mark?: 'seats' | 'own' | 'gain' | 'lose' | 'spectrum' }
  | { type: 'opposition' }
  | { type: 'activities' }
  | { type: 'outcomes' };

/** Something that happens without the player: a rival's action, the clock running out, or a change made by the scenario. */
export type Move = { by: string; action: Action } | { clock: true } | { set: (s: GameState) => void };
type RivalMove = { by: string; action: Action };
type MoveOf = Move | ((s: GameState) => Move | null);

export interface Step {
  id: string;
  chapter: number;
  title: (s: GameState) => Text;
  body: (s: GameState) => Text[];
  /** What the player should do now (action steps). */
  task?: (s: GameState) => Text;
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
  /** The rival whose turn the step shows; every rival's move has its own step, so the player sets the pace. */
  who?: string;
  /** The rival plays a card, which stays on the table while the text explains it. */
  spot?: boolean;
  /** The rival's moves appear one after another (with `who`, each with a line that explains it). */
  slow?: boolean;
  /** Text shown until the first of these moves happens. */
  wait?: string;
  /** Show the game's decision dialogs also while reading. */
  dialogs?: boolean;
  /** The step is skipped unless this holds. */
  when?: (s: GameState) => boolean;
  enter?: MoveOf[];
  leave?: MoveOf[];
  /** Action step: what is allowed (true or the reason why not), when it is finished, and a suggested move. */
  allow?: (a: Action, s: GameState) => true | Text;
  done?: (s: GameState) => boolean;
  auto?: (s: GameState) => Action;
  /** Only this card can be played. */
  card?: string;
  choices?: { label: string; pick: Choice }[];
}
export type Choice = 'coalition' | 'opposition' | 'end';

// ---------------------------------------------------------------------------
// The model game
// ---------------------------------------------------------------------------

export const PLAYERS = [
  { id: ME, name: 'Tvoja strana', econ: 'individualisti', social: 'humanisti' },
  { id: LUCIA, name: 'Lucia Malinová', econ: 'kapitalisti', social: 'umierneni' },
  { id: STEFAN, name: 'Štefan Hofman', econ: 'centristi', social: 'teokrati' },
  { id: NINA, name: 'Nina Corvinová', econ: 'kolektivisti', social: 'futuristi' },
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
const first = (s: GameState, id: string) => msg(id === ME ? 'ty' : pl(s, id).name.split(' ')[0]!);
const cardName = (id: string) => msg(CARD_BY_ID[id]!.name);
const value = (id: string) => CARD_BY_ID[id]!.value ?? 1;
const total = (staff: Record<string, number>) => Object.values(staff).reduce((a, b) => a + b, 0);
const bodov = (n: number) => msg('{n} {n|bod|body|bodov}', { n });
const poslanci = (n: number) => msg('{n} {n|poslanec|poslanci|poslancov}', { n });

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
  const text = msg('Predvolebná kampaň začína. Na ťahu: {who}', { who: s.players[0]!.name });
  Object.assign(s.log[s.log.length - 1]!, { msg: sk(text), text });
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
const does = (by: string, action: Action): RivalMove => ({ by, action });

// ---------------------------------------------------------------------------
// Rivals
// ---------------------------------------------------------------------------

/** Next move of the rivals. In the guided years they never offer help on their own (that would open an unexplained dialog). */
function rivalMove(s: GameState, style = STYLES.builder!, rand = () => 0.5, help = false, ids = RIVALS): RivalMove | null {
  for (const id of ids) {
    const a = new StrategyBot(style, rand).act(s, id);
    if (!a) continue;
    if (!help && a.type === 'place' && s.gov!.promises[a.cardId]!.owner === ME) return does(id, { type: 'ready', ready: true });
    return does(id, a);
  }
  return null;
}
/** Everything these rivals want to do now. */
const all = (ids = RIVALS): MoveOf[] => Array.from({ length: 24 }, () => (s: GameState) => rivalMove(s, undefined, undefined, false, ids));

/** Free play at the end: easy bots with their own mistakes. */
export function easyMove(s: GameState): RivalMove | null {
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
// What the rivals do, in words
// ---------------------------------------------------------------------------

/** Moves that change nothing on the table: they happen along with the next visible one. */
const quiet = (m: Move) => 'by' in m && (m.action.type === 'ready' || m.action.type === 'vote');

/** End of a sentence about a new poslanec: how far the promise is. */
function staffed(s: GameState, cardId: string): Msg {
  const n = total(s.gov!.promises[cardId]!.staff);
  return msg(n >= value(cardId) ? '({n} z {value}, pripravený)' : '({n} z {value})', { n, value: value(cardId) });
}
/** "Luciin", "Luciinho"… (see OF) */
const of = (id: string, form: 0 | 1) => msg(OF[id]![form]);

const offerText = (owner: string, cardId: string) => msg('ponúka poslanca na {whose} sľub {card}.', { whose: of(owner, 0), card: cardName(cardId) });
/** Has this rival already offered help this year? */
const offered = (s: GameState, by: string) =>
  [...s.gov!.requests, ...(s.gov!.rejected ?? [])].some((r) => r.from === by) ||
  Object.values(s.gov!.promises).some((pr) => pr.owner !== by && (pr.staff[by] ?? 0) > (pr.yearStart[by] ?? 0));

/** A rival's move and the reason or consequence, without the subject; null = nothing to say. */
function explain(s: GameState, by: string, a: Action, after: GameState): Text | null {
  const g = s.gov;
  if (!g) return null;
  switch (a.type) {
    case 'place': {
      const { owner } = g.promises[a.cardId]!;
      const name = cardName(a.cardId);
      if (owner === by) return msg('pridáva poslanca na sľub {card} {state}.', { card: name, state: staffed(after, a.cardId) });
      const partner = pl(s, by).role === 'coalition' && pl(s, owner).role === 'coalition';
      const why = goalDelta(pl(s, by), a.cardId) > 0 ? 'Keď prejde, získa body aj táto strana.' : partner ? 'Pomáha tak partnerovi.' : offered(s, by) ? '' : 'Za pomoc môže čakať protislužbu.';
      return why ? msg('{a} {b}', { a: offerText(owner, a.cardId), b: msg(why) }) : offerText(owner, a.cardId);
    }
    case 'unplace':
      return msg('berie späť poslanca zo sľubu {card}.', { card: cardName(a.cardId) });
    case 'respond': {
      const { from, cardId } = g.requests.find((r) => r.id === a.requestId)!;
      const who = { whose: of(from, 1), card: cardName(cardId) };
      if (a.accept) return msg('prijíma {whose} poslanca na sľub {card} {state}.', { ...who, state: staffed(after, cardId) });
      return msg(
        g.year < YEARS
          ? 'odmieta {whose} poslanca na sľube {card}. Znova sa dá ponúknuť až o rok.'
          : 'odmieta {whose} poslanca na sľube {card}.',
        who,
      );
    }
    case 'setOpposition':
      return a.count
        ? msg('kladie {n} {n|poslanca|poslancov} na kartu opozície. Ktorá to je, sa ukáže až na brífingu.', { n: a.count })
        : 'berie späť poslancov z karty opozície.';
    case 'criticize': {
      const { owner } = g.promises[a.cardId]!;
      const { blocked } = after.gov!.briefing!.removals.at(-1)!;
      const removed =
        owner === a.target
          ? msg('odstraňuje {whose} poslanca zo sľubu {card}.', { whose: of(a.target, 1), card: cardName(a.cardId) })
          : owner === ME
            ? msg('odstraňuje {whose} poslanca z tvojho sľubu {card}.', { whose: of(a.target, 1), card: cardName(a.cardId) })
            : msg(owner === STEFAN ? 'odstraňuje {whose} poslanca zo {owner} sľubu {card}.' : 'odstraňuje {whose} poslanca z {owner} sľubu {card}.', {
                whose: of(a.target, 1),
                owner: of(owner, 1),
                card: cardName(a.cardId),
              });
      return blocked ? msg('{a} {b}', { a: removed, b: msg('Bol pripravený, ale tento rok sa o ňom hlasovať nebude.') }) : removed;
    }
    case 'skipCriticize':
      return 'nikoho neodstraňuje.';
    case 'order':
      return orderText(a.cardIds);
    default:
      return null;
  }
}

const orderText = (ids: string[]) =>
  ids.length === 1
    ? msg('dáva na hlasovanie jediný pripravený sľub: {card}.', { card: cardName(ids[0]!) })
    : msg('určuje poradie: {cards}.', { cards: list(ids.map((id, i) => msg('{i}. {card}', { i: i + 1, card: cardName(id) }))) });

/** A sentence of its own in the turn of `who`; other parties are named. */
const sentence = (s: GameState, who: string | undefined, by: string, t: Text): Msg => {
  const what = typeof t === 'string' ? msg(t) : t;
  return by === who ? { ...what, up: true } : msg('{who} {what}', { who: first(s, by), what });
};

/** Why a rival adds nobody this year. */
function idleText(s: GameState, by: string): Text {
  const left = YEARS - s.gov!.year + 1;
  const open = Object.values(s.gov!.promises).filter((pr) => pr.owner === by && !pr.done && total(pr.staff) < value(pr.cardId));
  const inTime = open.filter((pr) => Math.min(seats(s, by), (pr.staff[by] ?? 0) + left) + total(pr.staff) - (pr.staff[by] ?? 0) >= value(pr.cardId));
  const bot = new StrategyBot(STYLES.builder!);
  const why = !open.length
    ? 'vlastné sľuby sú už splnené alebo pripravené'
    : !idle(s, by)
      ? 'všetci poslanci tejto strany už pracujú'
      : !inTime.length
        ? 'zvyšné vlastné sľuby sa už do konca hry nedajú stihnúť'
        : !inTime.some((pr) => bot.wouldPass(s, pr))
          ? 'zvyšné vlastné sľuby by teraz v parlamente nezískali väčšinu'
          : '';
  return why ? msg('Tento rok nikoho nepridáva: {why}.', { why: msg(why) }) : 'Tento rok nikoho nepridáva.';
}

/** A rival's opposition card at the briefing: what it brought and why. */
function oppText(s: GameState, by: string): Text {
  const g = s.gov!;
  const cards = Object.values(g.revealed!);
  const other = cards.filter((o) => o.card === 'antikampan').length;
  const critics = cards.length - other;
  const pts = g.briefing!.points[by] ?? 0;
  if (g.revealed![by]!.card === 'kritika')
    return pts
      ? msg('hrá Kritiku: +{n} b. Kritici sa zhodli, každý má bod za svojho poslanca na karte.', { n: pts })
      : other
        ? 'hrá Kritiku bez bodov: body z nej berie Antikampaň.'
        : 'hrá Kritiku bez bodov: osamotená Kritika ich neprináša.';
  if (other > 1)
    return pts
      ? msg('hrá Antikampaň: +{n} b. Nie je jediná, ráta sa jej preto iba Kritika.', { n: pts })
      : 'hrá Antikampaň bez bodov: Antikampane sa navzájom zrušili.';
  return msg(
    critics
      ? 'hrá Antikampaň: +{n} b. Má bod za každého poslanca na všetkých kartách opozície.'
      : 'hrá Antikampaň: +{n} b. Má bod za každého poslanca na svojej karte.',
    { n: pts },
  );
}

/** How a rival voted on the last promise and why. */
function ballotText(s: GameState, by: string): Text {
  const lv = s.gov!.lastVote!;
  const delta = goalDelta(pl(s, by), lv.cardId);
  const partner = pl(s, by).role === 'coalition' && pl(s, lv.owner).role === 'coalition';
  const why = lv.votes[by]
    ? lv.owner === by
      ? 'je to vlastný sľub'
      : delta > 0
        ? 'má tento smer v cieli'
        : partner
          ? 'podporuje partnera z koalície'
          : 'podporuje jeho majiteľa'
    : delta < 0
      ? 'sľub je proti cieľu tejto strany'
      : delta === 0
        ? 'tejto strane sľub body nedáva'
        : 'majiteľ sľubu by získal viac';
  const pts = lv.points?.[by] ?? 0;
  const said = msg(lv.votes[by] ? '{who} hlasuje ÁNO: {why}' : '{who} hlasuje NIE: {why}', { who: first(s, by), why: msg(why) });
  return pts ? msg(pts > 0 ? '{said} (+{n} b.).' : '{said} (−{n} b.).', { said, n: Math.abs(pts) }) : msg('{said}.', { said });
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

export function voteText(s: GameState): { title: Text; body: Text[]; task: Text; yes: boolean } {
  const { cardId, pr, v, delta, dir } = onVote(s);
  const title = msg('Hlasovanie: {card}', { card: cardName(cardId) });
  const owner = first(s, pr.owner);
  if (pr.owner === ME)
    return {
      title,
      body: [msg('Tvoj vlastný sľub. Ak prejde, získaš {gain} b.: hodnota {value} × {mps}.', { gain: ownerGain(pr), value: v, mps: poslanci(pr.staff[ME] ?? 0) })],
      task: 'Hlasuj ÁNO.',
      yes: true,
    };
  if (delta > 0)
    return {
      title,
      body: [msg('{dir} sľub je v tvojom cieli. Ak hlasuješ ÁNO a sľub prejde, získaš {value} b. {who} získa {gain} b.', { dir: msg(dir), value: v, who: owner, gain: ownerGain(pr) })],
      task: 'Hlasuj ÁNO.',
      yes: true,
    };
  if (delta < 0)
    return {
      title,
      body: [msg('{dir} sľub je proti tvojmu cieľu. Hlas ÁNO ťa pri schválení stojí {value} b. Hlas NIE ťa nestojí nič, ani keď sľub prejde.', { dir: msg(dir), value: v })],
      task: 'Hlasuj NIE.',
      yes: false,
    };
  const partner = pl(s, ME).role === 'coalition' && pl(s, pr.owner).role === 'coalition';
  return {
    title,
    body: [
      msg('Sivý sľub ti body nedá ani nevezme. Tvoje ÁNO pomôže iba majiteľovi ({who}).', { who: owner }),
      partner ? 'Partnerovi z koalície sa oplatí pomôcť, vráti ti to pri tvojich sľuboch.' : 'Za taký hlas si v online hre vypýtaj v chate protislužbu, ešte pred hlasovaním.',
    ],
    task: 'Hlasuj podľa seba.',
    yes: partner,
  };
}

export function resultText(s: GameState): Text[] {
  const lv = s.gov!.lastVote!;
  const mine = lv.points?.[ME] ?? 0;
  const out: Text[] = [];
  if (mine > 0)
    out.push(msg(lv.owner === ME ? 'Získavaš {points} za vlastný splnený sľub.' : 'Získavaš {points}: tvoje ÁNO za sľub v tvojom smere.', { points: bodov(mine) }));
  else if (mine < 0) out.push(msg('Strácaš {points}: tvoje ÁNO za sľub proti tvojmu cieľu.', { points: bodov(-mine) }));
  else out.push(lv.passed ? 'Sľub prešiel, tvoje body sa nemenia.' : 'Sľub neprešiel, tvoje body sa nemenia.');
  return [...out, ...RIVALS.filter((id) => id in lv.votes).map((id) => ballotText(s, id))];
}

/** Where the player's points came from (read from the game log). */
export function pointSources(s: GameState) {
  const src = { seats: seats(s, ME), own: 0, votes: 0, opposition: 0 };
  const [gain, lose] = ['{who} získava {n} b. ({why})', '{who} stráca {n} b. ({why})'];
  for (const { text } of s.log) {
    if (!text?.p || (text.k !== gain && text.k !== lose) || text.p.who !== pl(s, ME).name) continue;
    const n = (text.k === lose ? -1 : 1) * Number(text.p.n);
    const why = (text.p.why as Msg).k;
    src[why === 'splnený sľub {card}' ? 'own' : why === 'hlas za {card}' ? 'votes' : 'opposition'] += n;
  }
  return src;
}

// ---------------------------------------------------------------------------
// Steps
// ---------------------------------------------------------------------------

type Opts = Partial<Omit<Step, 'id' | 'chapter' | 'title' | 'body' | 'task'>>;
type Says = Text | ((s: GameState) => Text);
type SaysAll = Text[] | ((s: GameState) => Text[]);
const text = (t: Says) => (typeof t === 'function' ? t : () => t);

const read = (chapter: number, id: string, title: Says, body: SaysAll, o: Opts = {}): Step => ({
  id,
  chapter,
  title: text(title),
  body: typeof body === 'function' ? body : () => body,
  ...o,
});
type Doing = Opts & Required<Pick<Step, 'allow' | 'done' | 'auto'>>;
const doIt = (chapter: number, id: string, title: Says, body: SaysAll, task: Says, o: Doing): Step => ({
  ...read(chapter, id, title, body, { dialogs: true, ...o }),
  task: text(task),
});

/** The player must play this card, sometimes against a given rival; the cells are always a free choice. */
function playCard(cardId: string, auto: (s: GameState) => { cells?: number[]; target?: string }, target?: string): Doing {
  return {
    card: cardId,
    target: `.hand [data-card="${cardId}"]`,
    allow: (a) => {
      if (a.type !== 'play' || a.cardId !== cardId) return msg('V ukážke teraz zahraj kartu {card}.', { card: cardName(cardId) });
      if (target && a.target !== target) return msg('V ukážke vyber hráča {who}.', { who: msg(PLAYERS.find((p) => p.id === target)!.name) });
      return true;
    },
    done: (s) => !s.campaign || s.campaign.current !== 0,
    auto: (s) => ({ type: 'play', cardId, ...auto(s) }),
  };
}

const overlap = (s: GameState) => freeOf(s, ME).filter((c) => spec(s, NINA).includes(c));
/** In the first round: did Nina take one of the player's two voters? */
const lostVoter = (s: GameState) => s.board.filter((id) => id === ME).length < 2;
const rivalsInMine = (s: GameState) => spec(s, ME).filter((c) => s.board[c] !== null && s.board[c] !== ME);
const inYear = (s: GameState, y: number, step: string) => s.phase === 'government' && s.gov!.year === y && s.gov!.step === step;
const slot = (id: string) => `[data-slot="${id}"]`;

/** Government step in which a rival acts: their row is highlighted and every move gets its line. */
const rowOf = (id: string) => ({ who: id, slow: true, target: `.gov-row[data-player="${id}"]` });

const VOTES = 6;
/** Votes of one year: as many rounds as there are promises on the agenda. */
function votes(chapter: number, year: number, extra: (i: number) => { vote?: Text[]; result?: Text[] }): Step[] {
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
    'Klikni na sľub a potom na 2 voľné políčka. Vyber si ktorékoľvek zo svojho spektra, všetky sú vyznačené.',
    'Na spoločných políčkach ti súperi môžu voličov neskôr zobrať. Ako sa to robí, uvidíš o chvíľu.',
  ], msg('Zahraj {card} a umiestni 2 voličov.', { card: cardName(TAX) }), playCard(TAX, (s) => ({ cells: overlap(s).slice(0, 2) }))),
  read(1, 't1-after', 'Prví voliči', [
    'Na plániku máš 2 voličov, sľub leží pri tvojej strane a z balíčka ti pribudla nová karta.',
    'Teraz idú súperi. Hrá sa po poradí v zozname strán.',
  ], { target: '.board' }),
  read(1, 'b1', 'Lucia hrá sľub', [
    'Kartu, ktorú zahrá súper, vždy uvidíš zväčšenú. Lucia vykladá veľký sľub a získava 2 voličov.',
    'Umiestňuje ich na pravú stranu plánika, kde sa vaše spektrá prekrývajú.',
  ], { who: LUCIA, spot: true, enter: [play(LUCIA, INSURANCE, (s) => ({ cells: spots(s, LUCIA, 2, [cell(4, 4), cell(3, 4), cell(2, 4), cell(3, 3)]) }))] }),
  read(1, 'c1', 'Štefan hrá sľub', [
    'Aj Štefan začína sľubom s hodnotou 3 a získava 2 voličov. Na začiatku kampane je to najrýchlejšia cesta k voličom.',
    'Všetky ťahy si môžeš znova prečítať v časti Priebeh hry.',
  ], {
    who: STEFAN,
    spot: true,
    enter: [play(STEFAN, 'centristi-6', (s) => ({ cells: spots(s, STEFAN, 2, [cell(1, 4), cell(1, 3), cell(2, 3), cell(0, 4)]) }))],
  }),
  // The player's first voters may stand anywhere; when Nina cannot reach them, Lucia's voter in the corner is taken instead.
  read(1, 'd1', (s) => (lostVoter(s) ? 'Nina ti berie voliča' : 'Nina berie voliča Lucii'), (s) =>
    lostVoter(s)
      ? [
          'Toto je aktivita: Nina presviedča tvojho voliča a jeho figúrku nahrádza svojou.',
          'Môže to urobiť iba na políčku zo svojho spektra. Voliči tam, kam súperi nedosiahnu, sú v bezpečí.',
        ]
      : [
          'Toto je aktivita: Nina presviedča Luciinho voliča a jeho figúrku nahrádza svojou.',
          'Môže to urobiť iba na políčku zo svojho spektra. Na tvojich voličov nedosiahne, preto sú pred ňou v bezpečí.',
        ], {
    who: NINA,
    spot: true,
    enter: [
      play(NINA, 'kolektivisti-1', (s) => {
        const reach = (id: string) => spec(s, NINA).filter((c) => s.board[c] === id);
        return { cells: [...reach(ME), ...reach(LUCIA)].slice(0, 1) };
      }),
    ],
  }),
  doIt(1, 't2', 'Teraz presviedčaš ty', [
    'Presviedčať vieš aj ty. Oplatí sa brať silnejšiemu súperovi a na políčkach, z ktorých ti voliča ťažko vezmú späť.',
    'Počet voličov na plániku sa presviedčaním nemení.',
  ], msg('Zahraj {card} a vyber 2 cudzích voličov.', { card: cardName('individualisti-2') }), playCard('individualisti-2', (s) => ({ cells: rivalsInMine(s).slice(0, 2) }))),
  read(1, 'b2', 'Lucia hrá malý sľub', [
    'Sľub s hodnotou 1 nedáva žiadneho voliča. Načo je dobrý, uvidíš po voľbách.',
    'Lucia tak odkladá veľký sľub na neskôr a na plániku sa teraz nič nemení.',
  ], { who: LUCIA, spot: true, enter: [play(LUCIA, 'kapitalisti-8')] }),
  read(1, 'c2', 'Štefan ťa obmedzuje', [
    'Niektoré aktivity brzdia súperov. V najbližšom ťahu nesmieš hrať sľub.',
    'Obmedzenie platí iba na jeden ťah a vidíš ho aj pri svojej strane.',
  ], { who: STEFAN, spot: true, enter: [play(STEFAN, 'centristi-4', () => ({ target: ME }))] }),
  read(1, 'd2', 'Nina hrá sľub', [
    'Nina získava ďalších 2 voličov. Dáva ich na ľavú stranu plánika, mimo tvojho spektra, takže jej ich nevieš zobrať.',
    'Na ťahu si zasa ty, ale bez sľubov.',
  ], {
    who: NINA,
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
  read(1, 'b3', 'Lucia hrá ďalší veľký sľub', [
    'Lucia získava 2 voličov. Dáva ich hore, kam tvoje spektrum nesiaha, takže jej ich nevieš zobrať.',
  ], { who: LUCIA, spot: true, enter: [play(LUCIA, 'umierneni-6', (s) => ({ cells: spots(s, LUCIA, 2, [cell(0, 2), cell(0, 3), cell(1, 2)]) }))] }),
  read(1, 'c3', 'Štefan hrá malý sľub', [
    'Sľub s hodnotou 1 voliča nedáva. Veľký sľub si Štefan necháva na ďalší ťah.',
  ], { who: STEFAN, spot: true, enter: [play(STEFAN, 'centristi-8')] }),
  read(1, 'd3', 'Nina vracia úder', [
    'Nina pre tvoju kartu nesmie hrať sľub, a tak hrá aktivitu. Obmedzuje ňou teba: v najbližšom ťahu smieš hrať iba sľub.',
    'Tebe to teraz neprekáža, sľub v ruke máš. Horšie by bolo, keby ti ostali samé aktivity.',
  ], { who: NINA, spot: true, enter: [play(NINA, 'kolektivisti-4', () => ({ target: ME }))] }),
  doIt(1, 't4', 'Stredný sľub', [
    'Sľub s hodnotou 2 ti dá 1 voliča. Vyber mu políčko, kam dosiahne čo najmenej súperov.',
    'V online hre máš na ťah 60 sekúnd. Kto nestihne, príde o náhodnú kartu z ruky.',
  ], msg('Zahraj {card} a umiestni 1 voliča.', { card: cardName(DOCTOR) }), playCard(DOCTOR, (s) => ({ cells: freeOf(s, ME).slice(-1) }))),
  read(1, 'b4', 'Lucia hrá stredný sľub', [
    'Sľub s hodnotou 2 dáva 1 voliča. Na plániku ich je už 12, kampaň sa blíži ku koncu.',
  ], { who: LUCIA, spot: true, enter: [play(LUCIA, 'umierneni-7', (s) => ({ cells: spots(s, LUCIA, 1, [cell(0, 3), cell(1, 2), cell(0, 4)]) }))] }),
  read(1, 'c4', 'Štefan hrá veľký sľub', [
    'Štefan získava 2 voličov a na plániku ich je 14. Pätnásty kampaň okamžite ukončí.',
    'Kto by mal vtedy získať dvoch voličov, položí už iba jedného.',
  ], { who: STEFAN, spot: true, enter: [play(STEFAN, 'teokrati-6', (s) => ({ cells: spots(s, STEFAN, 2, [cell(0, 0), cell(0, 1), cell(1, 1), cell(2, 0)]) }))] }),
  read(1, 'd4', 'Nina hrá malý sľub', [
    'Nina voliča nezískava, posledné miesto na plániku tak ostáva tebe.',
    'Keby sa všetky sľuby minuli skôr, než je plánik plný, každá strana by na konci svojho ťahu dostala jedného voliča zadarmo.',
  ], { who: NINA, spot: true, enter: [play(NINA, 'kolektivisti-8')] }),
  doIt(1, 't5', 'Posledný ťah kampane', [
    'Tentoraz môžeš kampaň ukončiť ty. Sľub s hodnotou 3 by ti dal 2 voličov, na plánik sa však zmestí už iba jeden.',
  ], msg('Zahraj {card} a umiestni posledného voliča.', { card: cardName(CHURCH) }), playCard(CHURCH, (s) => ({ cells: freeOf(s, ME).slice(0, 1) }))),

  // ------------------------------------------------------- 2 voľby a body
  read(2, 'election', 'Výsledky volieb', (s) => [
    msg('Voliči sa zmenili na poslancov. Tvoja strana ich má {n}, a teda má aj {points}.', { n: seats(s, ME), points: bodov(seats(s, ME)) }),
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
    msg('Partnera hľadaj medzi stranami s rovnakou farbou, ich sľuby prinášajú body aj tebe. S Luciou máš spoločnú pravicu a spolu máte {mps}.', { mps: poslanci(seats(s, ME) + seats(s, LUCIA)) }),
    'Premiér určuje poradie hlasovania o sľuboch. Nechaj túto výhodu svojej strane.',
  ], 'Zaškrtni Luciu, premiéra nechaj pri svojej strane a klikni na Navrhnúť.', {
    allow: (a) =>
      a.type === 'propose' && a.premier === ME && a.members.length === 2 && a.members.includes(LUCIA)
        ? true
        : 'V ukážke navrhni koalíciu s Luciou a premiérom z tvojej strany.',
    done: (s) => !!s.coalition?.proposal,
    auto: () => ({ type: 'propose', members: [ME, LUCIA], premier: ME }),
  }),
  read(3, 'formed', (s) => (s.phase === 'government' ? 'Koalícia vznikla' : 'Lucia zvažuje návrh'), [
    'Lucia súhlasí: spolu máte väčšinu a pravicové sľuby prinášajú body obom stranám. Štefan a Nina sú v opozícii.',
    'Keď návrh dostaneš ty, odpovieš kartou ÁNO alebo NIE. V online hre sa vopred dohodnite v chate, komu čo podporíte.',
  ], {
    target: '.players | .gov-rows',
    phone: 'names',
    slow: true,
    wait: 'Koalícia vznikne, až keď súhlasí každý navrhnutý partner.',
    enter: [does(LUCIA, { type: 'voteProposal', accept: true })],
  }),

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
  ], msg('Klikni na + pri sľube {card}.', { card: cardName(DOCTOR) }), {
    target: slot(DOCTOR),
    allow: (a) => (a.type === 'place' && a.cardId === DOCTOR ? true : msg('V ukážke pridaj poslanca na sľub {card}.', { card: cardName(DOCTOR) })),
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
    slow: true,
    wait: 'Sleduj, čo urobí Lucia so svojimi poslancami.',
    enter: [does(LUCIA, { type: 'place', cardId: DOCTOR })],
    allow: (a) => (a.type === 'respond' && a.accept ? true : 'V ukážke Luciinu pomoc prijmi.'),
    done: (s) => !s.gov!.requests.length,
    auto: (s) => ({ type: 'respond', requestId: s.gov!.requests[0]!.id, accept: true }),
  }),
  doIt(4, 'help-out', 'Pomôž aj ty', [
    'Rovnako môžeš pomôcť ty. Keď sľub v tvojom smere prejde rýchlejšie, skôr za svoje ÁNO získaš body.',
    'Figúrka je polopriehľadná, kým majiteľ nesúhlasí.',
  ], msg('Klikni na + pri Luciinom sľube {card}.', { card: cardName(INSURANCE) }), {
    target: slot(INSURANCE),
    allow: (a) => (a.type === 'place' && a.cardId === INSURANCE ? true : msg('V ukážke pridaj poslanca na sľub {card}.', { card: cardName(INSURANCE) })),
    done: (s) => s.gov!.requests.some((r) => r.from === ME),
    auto: () => ({ type: 'place', cardId: INSURANCE }),
  }),
  read(4, 'b-place', 'Lucia rozdeľuje poslancov', [
    'Malý sľub je hotový hneď, veľký treba začať včas.',
  ], {
    ...rowOf(LUCIA),
    enter: [
      (s) => does(LUCIA, { type: 'respond', requestId: s.gov!.requests[0]!.id, accept: true }),
      does(LUCIA, { type: 'place', cardId: 'kapitalisti-8' }),
      does(LUCIA, { type: 'place', cardId: 'umierneni-7' }),
      (s) => (idle(s, LUCIA) ? does(LUCIA, { type: 'place', cardId: INSURANCE }) : null),
      does(LUCIA, { type: 'ready', ready: true }),
    ],
  }),
  read(4, 'c-place', 'Štefan rozdeľuje poslancov', [
    'Karta opozície leží lícom dolu. Vidíš iba počet poslancov, nie to, či ide o Kritiku alebo Antikampaň.',
  ], {
    ...rowOf(STEFAN),
    enter: [
      does(STEFAN, { type: 'place', cardId: 'centristi-8' }),
      (s) => does(STEFAN, { type: 'setOpposition', card: 'kritika', count: seats(s, STEFAN) - 1 }),
      does(STEFAN, { type: 'ready', ready: true }),
    ],
  }),
  read(4, 'd-place', 'Nina rozdeľuje poslancov', [
    'Nina volí rovnako ako Štefan. Viac poslancov na karte opozície môže priniesť viac bodov, na sľuboch však budú chýbať.',
  ], {
    ...rowOf(NINA),
    enter: [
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
    'Každý kritik navyše odstráni 1 cudzieho poslanca zo sľubu. Pozri sa, koho si vyberú.',
  ], { target: '.briefing-stage' }),
  read(4, 'c-critic', 'Štefan odstraňuje poslanca', [
    'Je to tvoj sľub s hodnotou 3, za ktorý môžeš mať až 9 bodov. Kritika sa oplatí najviac práve tam.',
    'Ešte ho stihneš: poslanca naň môžeš pridať v 2., 3. aj 4. roku.',
  ], { ...rowOf(STEFAN), target: '.briefing-stage', wait: 'Kritik vyberá, koho poslanca odstráni.', enter: [does(STEFAN, { type: 'criticize', cardId: TAX, target: ME })] }),
  read(4, 'd-critic', 'Nina odstraňuje poslanca', [
    'Nina tak spomaľuje pravicový sľub, ktorý je proti cieľu jej strany.',
    'Odstránení poslanci sa vracajú, o rok ich môžeš použiť znova. O sľube, ktorému poslanec chýba, sa tento rok nehlasuje.',
  ], { ...rowOf(NINA), target: '.briefing-stage', wait: 'Kritik vyberá, koho poslanca odstráni.', enter: [does(NINA, { type: 'criticize', cardId: INSURANCE, target: ME })] }),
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
  ], { figure: { type: 'opposition' } }),
  read(5, 'b-place2', 'Lucia rozdeľuje poslancov', ['Na sľub sa dá pridať 1 poslanec za rok, veľké sľuby preto rastú postupne.'], {
    ...rowOf(LUCIA),
    enter: all([LUCIA]),
  }),
  read(5, 'c-place2', 'Štefan rozdeľuje poslancov', ['Štefan je teraz v koalícii, kartu opozície preto nemá.'], { ...rowOf(STEFAN), enter: all([STEFAN]) }),
  read(5, 'd-place2', 'Nina rozdeľuje poslancov', ['Rozdelené majú všetci súperi, čaká sa už iba na tvoju stranu.'], {
    ...rowOf(NINA),
    enter: [...all([NINA]), ...all()],
  }),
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
      pts ? msg('Antikampaň ti priniesla {points}.', { points: bodov(pts) }) : 'Osamotená Kritika body neprináša.',
      hit
        ? msg(hit.blocked ? 'Sľub {card} tento rok na hlasovanie nejde.' : 'Zo sľubu {card} odišiel jeden poslanec, súper ho musí o rok pridať znova.', { card: cardName(hit.cardId) })
        : 'Rozloženie sľubov sa nemení, hlasovať sa bude o všetkých hotových.',
    ];
  }, { target: '.briefing-stage', when: (s) => inYear(s, 2, 'briefing'), leave: [{ clock: true }] }),
  read(5, 'opp-caucus', 'Poradie určuje niekto iný', (s) => [
    msg('Premiérom je teraz Lucia, a tak o poradí hlasovania nerozhoduješ. Lucia {what}', { what: orderText(s.gov!.agenda) }),
    'O hlasoch sa dá vyjednávať až do začiatku hlasovania.',
  ], {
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
  /** Explanations of the rival's moves in the current step. */
  lines: Text[];
  /** The clock of the model game; every move has its own time. */
  t: number;
  /** Earlier steps, for going back. */
  past: { s: GameState; i: number; lines: Text[] }[];
  /** State when the current step was ready for the player. */
  start: GameState;
  /** Free years: a rival's turn that the player is watching. */
  turn: Turn | null;
  /** Free years: the last year whose opposition cards were explained. */
  told: number;
}

export function startRun(now: number): Run {
  const s = newTutorialGame(now);
  return { s, i: 0, queue: [], lines: [], t: now, past: [], start: s, turn: null, told: 0 };
}

export const stepOf = (r: Run): Step => STEPS[r.i]!;

/** Adds the explanation of a move to the turn of `who`; the answer to an offer joins the line about the offer. */
function addLine(lines: Text[], s: GameState, who: string | undefined, m: Move, after: GameState): Text[] {
  if (!('by' in m)) return lines;
  const { by, action: a } = m;
  if (a.type === 'respond' && by !== who) {
    const { cardId } = s.gov!.requests.find((r) => r.id === a.requestId)!;
    const offer = sentence(s, by, by, offerText(by, cardId));
    const i = lines.findIndex((l) => sk(l).startsWith(sk(offer)));
    const answer = a.accept
      ? msg('{who} ho prijíma {state}.', { who: first(s, by), state: staffed(after, cardId) })
      : msg('{who} ho odmieta.', { who: first(s, by) });
    if (i >= 0) return lines.map((l, k) => (k === i ? msg('{a} {b}', { a: typeof l === 'string' ? msg(l) : l, b: answer }) : l));
  }
  const t = explain(s, by, a, after);
  return t ? [...lines, sentence(s, who, by, t)] : lines;
}

/** Plays the next visible move of the queue (or all of them); when none is left, the step is ready for the player. */
export function flush(r: Run, whole = false): Run {
  let { s, t, queue, lines } = r;
  const { who } = stepOf(r);
  let shown = false;
  while (queue.length) {
    const m = typeof queue[0] === 'function' ? queue[0](s) : queue[0]!;
    if (m && shown && !whole && !quiet(m)) break;
    queue = queue.slice(1);
    if (!m) continue;
    t += 1000;
    const after = applyMove(s, m, t);
    if (who) lines = addLine(lines, s, who, m, after);
    shown ||= !quiet(m);
    s = after;
  }
  return { ...r, s, t, queue, lines, start: s };
}

/** Text of the current step: while a rival is on turn only what already happened, then also the explanation. */
export function textOf(r: Run): { title: Text; lines: Text[]; body: Text[] } {
  const st = stepOf(r);
  const title = st.title(r.s);
  if (!r.queue.length) return { title, lines: st.who && st.slow && !r.lines.length ? [idleText(r.s, st.who)] : r.lines, body: st.body(r.s) };
  if (st.spot && st.who) return { title: msg('Na ťahu: {who}', { who: first(r.s, st.who) }), lines: [], body: ['Sleduj, akú kartu zahrá.'] };
  return { title, lines: r.lines, body: r.lines.length ? [] : [st.wait ?? 'Sleduj zvýraznený riadok.'] };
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
  return { ...r, s, t, i, queue: STEPS[i]!.enter ?? [], lines: [], past: [...r.past, { s: r.start, i: r.i, lines: r.lines }], start: s };
}

export function back(r: Run): Run {
  const prev = r.past.at(-1);
  return prev ? { ...r, ...prev, queue: [], past: r.past.slice(0, -1), start: prev.s, turn: null, told: 0 } : r;
}

/** Applies a move to the run, one second later. */
export function move(r: Run, m: Move): Run {
  const t = r.t + 1000;
  return { ...r, s: applyMove(r.s, m, t), t };
}

/** The player's action in an action step: a refusal text, or the run after it. */
export function act(r: Run, a: Action): Run | Text {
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

// ---------------------------------------------------------------------------
// Free years: rivals' turns
// ---------------------------------------------------------------------------

/** What a rival (or the opposition at the briefing) does, move by move; it stays until the player has read it. */
export interface Turn {
  by: string | null;
  title: Text;
  lines: Text[];
  over: boolean;
  /** Part of the table it is about. */
  target: string;
}

/** These moves end the phase or the turn, so they wait until the player has read the explanation. */
const held = (a: Action) => a.type === 'ready' || a.type === 'order';

/** Has this rival already done something visible this year? */
const worked = (s: GameState, id: string) =>
  !!s.gov!.opp[id]?.count ||
  s.gov!.requests.some((r) => r.from === id) ||
  !!s.gov!.rejected?.some((r) => r.from === id) ||
  Object.values(s.gov!.promises).some((pr) => (pr.staff[id] ?? 0) > (pr.yearStart[id] ?? 0));

/** Opens the turn of the next rival who has something to do. Votes are secret until everybody votes, so they are cast without a word. */
export function openTurn(run: Run): Run {
  let r = run;
  while (!r.turn && r.s.phase === 'government') {
    const { s } = r;
    const g = s.gov!;
    const inThisYear = (what: Text) => msg('Rok {year}: {what}', { year: g.year, what: typeof what === 'string' ? msg(what) : what });
    if (g.step === 'briefing' && r.told !== g.year) {
      r = { ...r, told: g.year };
      const cards = RIVALS.filter((id) => g.revealed?.[id]);
      if (cards.length)
        return { ...r, turn: { by: null, title: inThisYear('tlačový brífing'), lines: cards.map((id) => sentence(s, undefined, id, oppText(s, id))), over: true, target: '.briefing-stage' } };
    }
    const m = easyMove(s);
    if (!m) return r;
    const { by, action: a } = m;
    if (a.type === 'vote' || (a.type === 'ready' && worked(s, by))) {
      r = move(r, m);
      continue;
    }
    const name = first(s, by);
    const [title, target] =
      a.type === 'order'
        ? [msg('Poradie určuje {who}', { who: name }), '.strip']
        : g.step === 'briefing'
          ? [msg('{who} vyberá poslanca', { who: name }), '.briefing-stage']
          : [msg(g.ready.includes(by) ? '{who} odpovedá na ponuku' : '{who} rozdeľuje poslancov', { who: name }), `.gov-row[data-player="${by}"]`];
    return { ...r, turn: { by, title: inThisYear(title), lines: [], over: false, target } };
  }
  return r;
}

/** The next move of the open turn; the turn is over when the rival has nothing visible left to do. */
export function watchTurn(r: Run): Run {
  const { turn } = r;
  if (!turn || turn.over) return r;
  /** Also the others' answers to what this rival has offered. */
  const mine = (s: GameState) => {
    const m = easyMove(s);
    const a = m?.action;
    if (!m || !a || a.type === 'vote') return null;
    return m.by === turn.by || (a.type === 'respond' && s.gov!.requests.some((r) => r.id === a.requestId && r.from === turn.by)) ? m : null;
  };
  const m = mine(r.s);
  if (!m || held(m.action)) {
    const lines = m?.action.type === 'order' ? addLine(turn.lines, r.s, turn.by!, m, r.s) : turn.lines.length ? turn.lines : [idleText(r.s, turn.by!)];
    return { ...r, turn: { ...turn, lines, over: true } };
  }
  const n = move(r, m);
  const more = mine(n.s);
  return { ...n, turn: { ...turn, lines: addLine(turn.lines, r.s, turn.by!, m, n.s), over: !more || held(more.action) } };
}

/** "Ďalej" during a turn: first shows the rest of it, then what waited for the player happens and the next rival may go on. */
export function passTurn(run: Run): Run {
  let r = run;
  if (r.turn && !r.turn.over) {
    while (!r.turn!.over) r = watchTurn(r);
    return r;
  }
  const by = r.turn?.by;
  const wasBriefing = r.s.gov?.step === 'briefing';
  r = { ...r, turn: null };
  const m = easyMove(r.s);
  if (m && m.by === by && held(m.action)) r = move(r, m);
  r = openTurn(r);
  // The briefing has just been explained, nobody needs to look at it once more.
  return wasBriefing && !r.turn && r.s.gov?.step === 'briefing' && waitsForClock(r.s) ? openTurn(move(r, { clock: true })) : r;
}

/** The player picks how to play the last two years. */
export function choose(r: Run, pick: Choice): Run {
  const n = move(r, { set: (s) => setRoles(s, pick === 'opposition' ? 'opposition' : 'coalition') });
  const kept = { ...n, past: [...r.past, { s: r.start, i: r.i, lines: r.lines }] };
  return pick === 'end' ? { ...kept, s: playToEnd(n.s, n.t) } : openTurn(kept);
}

/** Free years: nobody has anything to decide, the game waits for the clock (that is, for the player's click). */
export const waitsForClock = (s: GameState): boolean =>
  s.phase === 'government' &&
  ((s.gov!.step === 'briefing' && !s.gov!.pendingRemovals.length) || s.gov!.step === 'result' || (s.gov!.step === 'caucus' && !s.gov!.agenda.length));

/** Advice during the free years. */
export function hint(s: GameState): { title: Text; body: Text[] } {
  const p = pl(s, ME);
  if (s.phase === 'ended') {
    const place = s.players.filter((x) => x.points > p.points).length + 1;
    const src = pointSources(s);
    return {
      title: place === 1 ? 'Koniec hry: vyhrávaš!' : msg('Koniec hry: {n}. miesto', { n: place }),
      body: [
        msg('Tvoja strana má {points}: za poslancov {seats}, za vlastné sľuby {own}, za hlasovanie {votes}, za opozíciu {opposition}.', { points: bodov(p.points), ...src }),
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
          body: [
            msg('{who} chce prísť na tvoj sľub {card}. Prijmi, ak bude sľub vďaka tomu skôr hotový: tvoje body za vlastných poslancov ostanú.', {
              who: first(s, ask.from),
              card: cardName(ask.cardId),
            }),
          ],
        };
      // One own poslanec a year, so only promises that can still be finished are worth it.
      const left = YEARS - g.year + 1;
      const reachable = Object.values(g.promises).filter((pr) => pr.owner === ME && !pr.done && value(pr.cardId) - total(pr.staff) <= left);
      return {
        title: msg('Rok {year}: výbory', { year: g.year }),
        body: [
          reachable.length
            ? msg('Do konca hry ešte stihneš: {cards}.', { cards: list(reachable.map((pr) => cardName(pr.cardId))) })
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
