// Democratix rules engine. Pure: apply()/tick() return a new state.

import { CARD_BY_ID, TARGET_RULE, deckCards, type CardDef, type Effect, type EffectOp } from './cards';
import {
  CELL_COUNT,
  ECON_IDS,
  ORIENTATIONS,
  SOCIAL_IDS,
  comboKey,
  comboName,
  defaultGoal,
  isFullCenter,
  spectrum,
  type Combo,
  type OrientationId,
} from './orientations';
import { pick, randInt, shuffle } from './rng';
import {
  BRIEFING_REVEAL_MS,
  VOTE_REVEAL_MS,
  COALITION_ROUNDS,
  DEFAULT_TIMERS,
  FIGURES_PER_PLAYER,
  HAND_SIZE,
  TOTAL_VOTERS,
  YEARS,
  type GameState,
  type GovState,
  type LastPlay,
  type OppCard,
  type PlayerState,
  type PromiseState,
  type Timers,
} from './state';
import { list, msg, sk, type Msg, type Text } from '@/i18n/text';

/** A move against the rules; `text` is the reason, translated on the player's side. */
export class GameError extends Error {
  constructor(public text: Text) {
    super(sk(text));
  }
}
const fail = (text: Text): never => {
  throw new GameError(text);
};

export type Action =
  | { type: 'chooseExtra'; orientation: OrientationId }
  | ({ type: 'play'; cardId: string } & PlayParams)
  | { type: 'discard'; cardId: string }
  | { type: 'autoVoter'; cell: number }
  | { type: 'reorder'; order: string[] }
  | { type: 'pickFromDeck'; cardId: string }
  | { type: 'removeOwn'; cells: number[] }
  | { type: 'propose'; members: string[]; premier: string }
  | { type: 'skipProposal' }
  | { type: 'voteProposal'; accept: boolean }
  | { type: 'place'; cardId: string }
  | { type: 'unplace'; cardId: string }
  | { type: 'respond'; requestId: string; accept: boolean }
  | { type: 'setOpposition'; card: OppCard | null; count: number }
  | { type: 'ready'; ready: boolean }
  | { type: 'criticize'; cardId: string; target: string }
  | { type: 'skipCriticize' }
  | { type: 'order'; cardIds: string[] }
  | { type: 'vote'; yes: boolean };

export interface NewPlayer {
  id: string;
  name: string;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const card = (id: string): CardDef => (Object.hasOwn(CARD_BY_ID, id) ? CARD_BY_ID[id]! : fail('Neznáma karta'));
/** Own-property lookup: ids come from clients ("__proto__", "constructor" must not resolve). */
const own = <T>(rec: Record<string, T>, key: string): T | undefined => (Object.hasOwn(rec, key) ? rec[key] : undefined);

// ---------------------------------------------------------------------------
// Action validation: actions come from the network, so check their shape first.
// ---------------------------------------------------------------------------

const isStr = (x: unknown): x is string => typeof x === 'string' && x.length > 0 && x.length <= 64;
const isCell = (x: unknown): x is number => Number.isInteger(x) && (x as number) >= 0 && (x as number) < CELL_COUNT;
const strList = (x: unknown, max: number) => Array.isArray(x) && x.length <= max && x.every(isStr);
const cellList = (x: unknown) => Array.isArray(x) && x.length <= CELL_COUNT && x.every(isCell) && new Set(x).size === x.length;

function validParams(x: Record<string, unknown>, depth: number): boolean {
  if (x.cells !== undefined && !cellList(x.cells)) return false;
  if (x.target !== undefined && !isStr(x.target)) return false;
  if (x.pick !== undefined && !isStr(x.pick)) return false;
  if (x.sub !== undefined) {
    if (depth > 0 || !x.sub || typeof x.sub !== 'object' || Array.isArray(x.sub)) return false;
    return validParams(x.sub as Record<string, unknown>, depth + 1);
  }
  return true;
}

/** Throws GameError unless `a` is a well-formed action. */
export function checkAction(a: unknown): Action {
  if (!a || typeof a !== 'object' || Array.isArray(a)) return fail('Neplatná akcia');
  const x = a as Record<string, unknown>;
  const bool = (k: string) => typeof x[k] === 'boolean';
  const ok = (() => {
    switch (x.type) {
      case 'chooseExtra':
        return isStr(x.orientation);
      case 'play':
        return isStr(x.cardId) && validParams(x, 0);
      case 'discard':
      case 'pickFromDeck':
      case 'place':
      case 'unplace':
        return isStr(x.cardId);
      case 'autoVoter':
        return isCell(x.cell);
      case 'reorder':
        return strList(x.order, 10);
      case 'removeOwn':
        return cellList(x.cells);
      case 'propose':
        return strList(x.members, 5) && isStr(x.premier);
      case 'skipProposal':
      case 'skipCriticize':
        return true;
      case 'voteProposal':
      case 'respond':
        return bool('accept') && (x.type === 'voteProposal' || isStr(x.requestId));
      case 'setOpposition':
        return (x.card === null || x.card === 'kritika' || x.card === 'antikampan') && Number.isInteger(x.count) && (x.count as number) >= 0 && (x.count as number) <= TOTAL_VOTERS;
      case 'ready':
        return bool('ready');
      case 'criticize':
        return isStr(x.cardId) && isStr(x.target);
      case 'order':
        return strList(x.cardIds, 40);
      case 'vote':
        return bool('yes');
      default:
        return false;
    }
  })();
  return ok ? (a as Action) : fail('Neplatná akcia');
}
const player = (s: GameState, id: string): PlayerState =>
  s.players.find((p) => p.id === id) ?? fail('Neznámy hráč');
const active = (s: GameState) => s.players.filter((p) => !p.eliminated);
const totalSeats = (s: GameState) => s.players.reduce((a, p) => a + p.seats, 0);
const majority = (s: GameState) => Math.floor(totalSeats(s) / 2) + 1;
const boardCount = (s: GameState) => s.board.filter((c) => c !== null).length;
const log = (s: GameState, now: number, text: Text) => {
  s.log.push(typeof text === 'string' ? { at: now, msg: text } : { at: now, msg: sk(text), text });
  if (s.log.length > 300) s.log.splice(0, s.log.length - 300);
};

/** A copy to change. The log is long and its entries never change, so the copies share them. */
const clone = ({ log, ...rest }: GameState): GameState => ({ ...structuredClone(rest), log: [...log] });

function drawCards(s: GameState, p: PlayerState, n: number) {
  for (let i = 0; i < n && p.deck.length > 0; i++) p.hand.push(p.deck.shift()!);
}

function buildDeck(s: GameState, p: PlayerState) {
  const ids = [p.econ, p.social, ...(p.extra ? [p.extra] : [])].flatMap((o) => deckCards(o));
  p.deck = shuffle(s, ids);
  p.hand = [];
  drawCards(s, p, HAND_SIZE);
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------

/** Draw orientations: unique colour combos, never Centristi + Umiernení. */
function drawOrientations(s: GameState, n: number): { econ: OrientationId; social: OrientationId }[] {
  const pool = (ids: OrientationId[]) => ids.filter((id) => n > 3 || ORIENTATIONS[id].base);
  for (let attempt = 0; attempt < 1000; attempt++) {
    const econ = shuffle(s, pool(ECON_IDS));
    const social = shuffle(s, pool(SOCIAL_IDS));
    const used = new Set<string>();
    const out: { econ: OrientationId; social: OrientationId }[] = [];
    for (let i = 0; i < n; i++) {
      const e = econ[i]!;
      const idx = social.findIndex((so) => {
        const c = comboOf(e, so);
        return !isFullCenter(c) && !used.has(comboKey(c));
      });
      if (idx < 0) break;
      const so = social.splice(idx, 1)[0]!;
      used.add(comboKey(comboOf(e, so)));
      out.push({ econ: e, social: so });
    }
    if (out.length === n) return out;
  }
  return fail('Nepodarilo sa vyžrebovať orientácie');
}

const comboOf = (econ: OrientationId, social: OrientationId): Combo => ({
  econ: ORIENTATIONS[econ].dir as Combo['econ'],
  social: ORIENTATIONS[social].dir as Combo['social'],
});

/** 3-player: third orientation = the non-base card of a non-centre direction. */
function extraOptionsFor(econ: OrientationId, social: OrientationId): OrientationId[] {
  const out: OrientationId[] = [];
  for (const o of [econ, social]) {
    const dir = ORIENTATIONS[o].dir;
    const alt = Object.values(ORIENTATIONS).find((x) => x.dir === dir && !x.base);
    if (alt) out.push(alt.id);
  }
  return out;
}

export function createGame(
  players: NewPlayer[],
  opts: {
    seed?: number;
    now?: number;
    timers?: Partial<Timers>;
    /** Fixed parties instead of a random draw (the tutorial's model game). */
    draws?: { econ: OrientationId; social: OrientationId }[];
  } = {},
): GameState {
  if (players.length < 3 || players.length > 5) fail('Hrá 3 až 5 hráčov');
  const now = opts.now ?? 0;
  const timers = { ...DEFAULT_TIMERS, ...opts.timers };
  const s: GameState = {
    phase: 'setup',
    rng: opts.seed ?? Math.floor(Math.random() * 2 ** 31),
    timers,
    players: [],
    board: Array(CELL_COUNT).fill(null),
    deadline: now + timers.setupChoice,
    setup: { ready: [], at: now },
    campaign: null,
    coalition: null,
    gov: null,
    winners: [],
    seq: 0,
    log: [],
  };
  const draws = opts.draws ?? drawOrientations(s, players.length);
  s.players = players.map((np, i) => {
    const d = draws[i]!;
    const combo = comboOf(d.econ, d.social);
    const p: PlayerState = {
      id: np.id,
      name: np.name,
      econ: d.econ,
      social: d.social,
      extra: null,
      extraOptions: players.length === 3 ? extraOptionsFor(d.econ, d.social) : [],
      combo,
      goal: defaultGoal(combo),
      deck: [],
      hand: [],
      discard: [],
      promises: [],
      supply: FIGURES_PER_PLAYER,
      seats: 0,
      points: 0,
      eliminated: false,
      role: null,
      premier: false,
      restrict: { noPromise: false, onlyPromise: false, noDraw: false },
      lastActivity: null,
    };
    log(s, now, msg('{who}: {econ} + {social} ({party})', { who: p.name, econ: msg(ORIENTATIONS[d.econ].name), social: msg(ORIENTATIONS[d.social].name), party: msg(comboName(combo)) }));
    return p;
  });
  for (const p of s.players) {
    if (p.extraOptions.length === 1) chooseExtra(s, p, p.extraOptions[0]!, now);
  }
  return s;
}

/** Everybody saw the parties (and has a third deck in a 3-player game): the campaign may start. */
function setupAction(s: GameState, p: PlayerState, a: Action, now: number) {
  const st = (s.setup ??= { ready: [], at: now });
  if (a.type === 'chooseExtra') chooseExtra(s, p, a.orientation, now);
  else if (a.type === 'ready') {
    if (a.ready && p.extraOptions.length) fail('Najprv si vyber tretiu orientáciu');
    st.ready = st.ready.filter((id) => id !== p.id);
    if (a.ready) st.ready.push(p.id);
  } else fail('Neplatná akcia');
  if (s.players.every((x) => st.ready.includes(x.id))) startCampaign(s, now);
}

function chooseExtra(s: GameState, p: PlayerState, o: OrientationId, now: number) {
  if (!p.extraOptions.includes(o)) fail('Túto orientáciu si nemôžeš vybrať');
  p.extra = o;
  p.extraOptions = [];
  log(s, now, msg('{who} si berie tretí balíček: {deck}', { who: p.name, deck: msg(ORIENTATIONS[o].name) }));
}

function startCampaign(s: GameState, now: number) {
  s.setup = null;
  for (const p of s.players) buildDeck(s, p);
  s.phase = 'campaign';
  s.campaign = { current: randInt(s, s.players.length), dir: 1, pending: null, nextOverride: null, drawn: false };
  log(s, now, msg('Predvolebná kampaň začína. Na ťahu: {who}', { who: s.players[s.campaign.current]!.name }));
  startTurn(s, now);
}

// ---------------------------------------------------------------------------
// Campaign
// ---------------------------------------------------------------------------

const currentPlayer = (s: GameState) => s.players[s.campaign!.current]!;
const freeCells = (s: GameState, p: PlayerState) => spectrum(p.combo).filter((c) => s.board[c] === null);
const convinceCells = (s: GameState, p: PlayerState) =>
  spectrum(p.combo).filter((c) => s.board[c] !== null && s.board[c] !== p.id);
const voterCount = (s: GameState, pid: string) => s.board.filter((c) => c === pid).length;

/** How many cells an effect must take right now (0 = no-op). */
function effectCount(s: GameState, p: PlayerState, e: Effect): number {
  const left = TOTAL_VOTERS - boardCount(s);
  switch (e.op) {
    case 'gainVoters':
      return Math.min(e.n, freeCells(s, p).length, p.supply, left);
    case 'convince':
      return Math.min(e.n, convinceCells(s, p).length, p.supply);
    case 'removeVoter':
      return boardCount(s) > 0 ? 1 : 0;
    default:
      return 0;
  }
}

export function targetsFor(s: GameState, p: PlayerState, op: EffectOp): PlayerState[] {
  const rule = TARGET_RULE[op];
  if (!rule) return [];
  const mine = voterCount(s, p.id);
  return s.players.filter(
    (x) => !x.eliminated && (rule === 'any' || x.id !== p.id) && (rule !== 'richer' || voterCount(s, x.id) > mine),
  );
}

/** Players whose last activity can be repeated by p. */
export function repeatTargets(s: GameState, p: PlayerState): PlayerState[] {
  return s.players.filter(
    (x) => x.lastActivity !== null && card(x.lastActivity).effects.every((e) => e.op !== 'repeatLast') &&
      card(x.lastActivity).effects.some((e) => effectUseful(s, p, e)),
  );
}

/** Whether an effect can do anything right now. */
function effectUseful(s: GameState, p: PlayerState, e: Effect): boolean {
  switch (e.op) {
    case 'gainVoters':
    case 'convince':
    case 'removeVoter':
      return effectCount(s, p, e) > 0;
    case 'takeFromDiscard':
      return p.discard.length > 0;
    case 'draw':
    case 'peekReorder':
    case 'tutor':
      return p.deck.length > 0;
    case 'discardFromHand':
      return s.players.some((x) => !x.eliminated && x.hand.length > 0);
    case 'forceRemove':
      return targetsFor(s, p, 'forceRemove').length > 0;
    case 'repeatLast':
      return repeatTargets(s, p).length > 0;
    default:
      return true;
  }
}

export function canPlay(s: GameState, p: PlayerState, cardId: string): boolean {
  const c = card(cardId);
  if (c.kind === 'promise') return !p.restrict.noPromise;
  if (p.restrict.onlyPromise) return false;
  return c.effects.some((e) => effectUseful(s, p, e));
}

function allPromisesPlayed(s: GameState): boolean {
  return active(s).every((p) => [...p.hand, ...p.deck].every((id) => card(id).kind !== 'promise'));
}

function placeVoter(s: GameState, p: PlayerState, cell: number) {
  const prev = s.board[cell];
  if (prev) player(s, prev).supply++;
  s.board[cell] = p.id;
  p.supply--;
}

function removeVoterAt(s: GameState, cell: number) {
  const prev = s.board[cell];
  if (!prev) fail('Na políčku nie je volič');
  player(s, prev!).supply++;
  s.board[cell] = null;
}

function pickTarget(s: GameState, p: PlayerState, op: EffectOp, target: string | undefined): PlayerState {
  const t = targetsFor(s, p, op).find((x) => x.id === target);
  return t ?? fail('Vyber platného hráča');
}

function placeCells(s: GameState, p: PlayerState, e: Effect, cells: number[], now: number) {
  const need = effectCount(s, p, e);
  if (cells.length !== need) fail(msg('Vyber {n} {n|políčko|políčka|políčok}', { n: need }));
  if (new Set(cells).size !== cells.length) fail('Políčka sa opakujú');
  const allowed = new Set(
    e.op === 'gainVoters' ? freeCells(s, p) : e.op === 'convince' ? convinceCells(s, p) : s.board.flatMap((c, i) => (c ? [i] : [])),
  );
  for (const cell of cells) if (!allowed.has(cell)) fail('Toto políčko nemôžeš vybrať');
  for (const cell of cells) {
    const prev = s.board[cell];
    if (e.op === 'removeVoter') {
      removeVoterAt(s, cell);
      log(s, now, msg('{who} odstraňuje voliča hráča {whose}', { who: p.name, whose: player(s, prev!).name }));
      continue;
    }
    placeVoter(s, p, cell);
    if (prev) log(s, now, msg('{who} presviedča voliča hráča {whose}', { who: p.name, whose: player(s, prev).name }));
    if (boardCount(s) >= TOTAL_VOTERS) return;
  }
}

export interface PlayParams {
  cells?: number[];
  target?: string;
  pick?: string;
  sub?: PlayParams;
}

/** Applies a card's effects; returns the effective activity card id (for repeats). */
function applyEffects(s: GameState, p: PlayerState, c: CardDef, prm: PlayParams, now: number, depth = 0): string {
  const cs = s.campaign!;
  let effective = c.id;
  for (const e of c.effects) {
    if (boardCount(s) >= TOTAL_VOTERS) break;
    switch (e.op) {
      case 'gainVoters':
      case 'convince':
      case 'removeVoter':
        placeCells(s, p, e, prm.cells ?? [], now);
        break;
      case 'takeFromDiscard': {
        const i = p.discard.indexOf(prm.pick ?? '');
        if (i < 0) fail('Vyber kartu z odhadzovacieho balíčka');
        p.hand.push(p.discard.splice(i, 1)[0]!);
        break;
      }
      case 'blockPromise':
      case 'onlyPromise':
      case 'noDraw': {
        const t = pickTarget(s, p, e.op, prm.target);
        const key = e.op === 'blockPromise' ? 'noPromise' : e.op;
        t.restrict[key] = true;
        const what = {
          blockPromise: '{who} na svojom ťahu nemôže zahrať sľub',
          onlyPromise: '{who} na svojom ťahu môže zahrať iba sľub',
          noDraw: '{who} na svojom ťahu nebude ťahať kartu',
        }[e.op];
        log(s, now, msg(what, { who: t.name }));
        break;
      }
      case 'reverse':
        cs.dir = cs.dir === 1 ? -1 : 1;
        log(s, now, 'Poradie hry sa otáča');
        break;
      case 'chooseNext': {
        const t = pickTarget(s, p, e.op, prm.target);
        cs.nextOverride = t.id;
        log(s, now, msg('Na ťahu bude {who}', { who: t.name }));
        break;
      }
      case 'draw':
        drawCards(s, p, e.n);
        break;
      case 'peekReorder':
        cs.pending = { type: 'reorder', player: p.id, cards: p.deck.slice(0, e.n) };
        break;
      case 'tutor':
        cs.pending = { type: 'tutor', player: p.id };
        break;
      case 'repeatLast': {
        if (depth > 0) break;
        const t = repeatTargets(s, p).find((x) => x.id === prm.target) ?? fail('Vyber hráča, ktorého aktivitu zopakuješ');
        const rep = card(t.lastActivity!);
        log(s, now, msg('{who} opakuje aktivitu {card}', { who: p.name, card: msg(rep.name) }));
        effective = applyEffects(s, p, rep, prm.sub ?? {}, now, depth + 1);
        break;
      }
      case 'forceRemove': {
        const t = pickTarget(s, p, e.op, prm.target);
        const count = Math.min(e.n, voterCount(s, t.id));
        cs.pending = { type: 'removeOwn', player: t.id, count };
        log(s, now, msg('{who} musí odstrániť {n} {n|voliča|voličov}', { who: t.name, n: count }));
        break;
      }
      case 'discardFromHand': {
        const t = pickTarget(s, p, e.op, prm.target);
        if (t.hand.length) {
          const id = t.hand.splice(randInt(s, t.hand.length), 1)[0]!;
          t.discard.push(id);
          log(s, now, msg('{who} odhadzuje kartu {card}', { who: t.name, card: msg(card(id).name) }));
        }
        break;
      }
    }
  }
  return effective;
}

function startTurn(s: GameState, now: number) {
  const cs = s.campaign!;
  cs.drawn = false;
  cs.pending = null;
  // A player with an empty hand only draws (rules: draw at the end of the turn).
  // Skip players that have nothing to do; end the campaign when nobody can do anything.
  for (let idleTurns = 0; idleTurns <= s.players.length; ) {
    const p = currentPlayer(s);
    let progressed = false;
    if (!p.eliminated) {
      if (p.hand.length > 0) {
        s.deadline = now + s.timers.campaignTurn;
        return;
      }
      if (p.deck.length > 0 && !p.restrict.noDraw) {
        drawCards(s, p, 1);
        log(s, now, msg('{who} nemá kartu v ruke, iba si ťahá', { who: p.name }));
        progressed = true;
      }
      if (allPromisesPlayed(s) && freeCells(s, p).length > 0 && p.supply > 0) {
        cs.drawn = true;
        cs.pending = { type: 'autoVoter', player: p.id };
        s.deadline = now + s.timers.campaignTurn;
        return;
      }
    }
    idleTurns = progressed ? 0 : idleTurns + 1;
    p.restrict = { noPromise: false, onlyPromise: false, noDraw: false };
    const override = cs.nextOverride ? s.players.findIndex((x) => x.id === cs.nextOverride) : -1;
    cs.nextOverride = null;
    cs.current = override >= 0 ? override : (cs.current + cs.dir + s.players.length) % s.players.length;
  }
  log(s, now, 'Nikto už nemôže získať voliča.');
  startElections(s, now);
}

/** End of the current player's turn: draw, automatic voter, next player. */
function finishTurn(s: GameState, now: number) {
  const cs = s.campaign!;
  const p = currentPlayer(s);
  if (!cs.drawn) {
    cs.drawn = true;
    if (!p.restrict.noDraw) drawCards(s, p, 1);
  }
  if (allPromisesPlayed(s) && freeCells(s, p).length > 0 && p.supply > 0) {
    cs.pending = { type: 'autoVoter', player: p.id };
    s.deadline = now + s.timers.campaignTurn;
    return;
  }
  advance(s, now);
}

function advance(s: GameState, now: number) {
  const cs = s.campaign!;
  currentPlayer(s).restrict = { noPromise: false, onlyPromise: false, noDraw: false };
  cs.pending = null;
  const override = cs.nextOverride ? s.players.findIndex((x) => x.id === cs.nextOverride) : -1;
  cs.nextOverride = null;
  cs.current = override >= 0 ? override : (cs.current + cs.dir + s.players.length) % s.players.length;
  startTurn(s, now);
}

function checkCampaignEnd(s: GameState, now: number): boolean {
  if (boardCount(s) >= TOTAL_VOTERS) {
    startElections(s, now);
    return true;
  }
  return false;
}

function recordPlay(s: GameState, play: LastPlay) {
  const cs = s.campaign!;
  cs.plays = [...(cs.plays ?? []), play].slice(-8);
}

function campaignAction(s: GameState, p: PlayerState, a: Action, now: number) {
  const cs = s.campaign!;
  const pend = cs.pending;
  if (pend) {
    if (pend.player !== p.id) fail('Teraz nie si na rade');
    switch (pend.type) {
      case 'autoVoter': {
        if (a.type !== 'autoVoter') return fail('Polož svojho voliča');
        if (!freeCells(s, p).includes(a.cell)) fail('Na toto políčko nemôžeš položiť voliča');
        placeVoter(s, p, a.cell);
        log(s, now, msg('{who} získava voliča', { who: p.name }));
        if (checkCampaignEnd(s, now)) return;
        return advance(s, now);
      }
      case 'reorder': {
        if (a.type !== 'reorder') return fail('Zoraď vrchné karty balíčka');
        const ok = a.order.length === pend.cards.length && pend.cards.every((c) => a.order.includes(c));
        if (!ok) fail('Neplatné poradie');
        p.deck.splice(0, pend.cards.length, ...a.order);
        cs.pending = null;
        return finishTurn(s, now);
      }
      case 'tutor': {
        if (a.type !== 'pickFromDeck') return fail('Vyber kartu z balíčka');
        const i = p.deck.indexOf(a.cardId);
        if (i < 0) fail('Táto karta nie je v balíčku');
        p.hand.push(p.deck.splice(i, 1)[0]!);
        p.deck = shuffle(s, p.deck);
        cs.pending = null;
        return finishTurn(s, now);
      }
      case 'removeOwn': {
        if (a.type !== 'removeOwn') return fail('Vyber voličov, ktorých odstrániš');
        const cells = [...new Set(a.cells)];
        if (cells.length !== pend.count || cells.some((c) => s.board[c] !== p.id)) fail(msg('Vyber {n} {n|svojho voliča|svojich voličov}', { n: pend.count }));
        for (const c of cells) removeVoterAt(s, c);
        const removed = msg('{who} odstraňuje {n} {n|voliča|voličov}', { who: p.name, n: cells.length });
        log(s, now, removed);
        const lp = cs.plays?.at(-1);
        if (lp) {
          lp.cells.push(...cells);
          lp.result.push(removed);
        }
        cs.pending = null;
        return finishTurn(s, now);
      }
    }
  }
  if (currentPlayer(s).id !== p.id) fail('Nie si na ťahu');
  if (a.type === 'play') {
    const i = p.hand.indexOf(a.cardId);
    if (i < 0) fail('Kartu nemáš v ruke');
    if (!canPlay(s, p, a.cardId)) fail('Túto kartu teraz nemôžeš zahrať');
    const c = card(a.cardId);
    p.hand.splice(i, 1);
    log(s, now, msg(c.kind === 'promise' ? '{who} hrá sľub {card}' : '{who} hrá aktivitu {card}', { who: p.name, card: msg(c.name) }));
    const mark = s.log[s.log.length - 1]!;
    const before = s.board.slice();
    const effective = applyEffects(s, p, c, a, now);
    if (c.kind === 'promise') p.promises.push(c.id);
    else {
      p.discard.push(c.id);
      p.lastActivity = effective;
    }
    const repeated = effective !== c.id ? effective : undefined;
    const changed = s.board.flatMap((o, k) => (o !== before[k] ? [k] : []));
    const gained = changed.filter((k) => s.board[k] === p.id && before[k] === null).length;
    const result: Text[] = s.log.slice(s.log.lastIndexOf(mark) + 1).map((l) => l.text ?? l.msg);
    if (gained) result.unshift(msg('{who} získava {n} {n|voliča|voličov}', { who: p.name, n: gained }));
    recordPlay(s, {
      id: ++s.seq,
      player: p.id,
      cardId: c.id,
      kind: 'play',
      target: (repeated ? a.sub?.target : a.target) ?? undefined,
      repeated,
      cells: changed,
      result,
      at: now,
    });
    if (checkCampaignEnd(s, now)) return;
    if (cs.pending) {
      s.deadline = now + s.timers.campaignTurn;
      return;
    }
    return finishTurn(s, now);
  }
  if (a.type === 'discard') {
    const i = p.hand.indexOf(a.cardId);
    if (i < 0) fail('Kartu nemáš v ruke');
    if (p.hand.some((id) => canPlay(s, p, id))) fail('Musíš zahrať kartu, odhodiť môžeš iba ak nemáš čo zahrať');
    p.hand.splice(i, 1);
    p.discard.push(a.cardId);
    log(s, now, msg('{who} odhadzuje kartu', { who: p.name }));
    recordPlay(s, { id: ++s.seq, player: p.id, cardId: null, kind: 'discard', cells: [], result: [], at: now });
    return finishTurn(s, now);
  }
  fail('Neplatná akcia v kampani');
}

function campaignTimeout(s: GameState, now: number) {
  const cs = s.campaign!;
  const pend = cs.pending;
  if (pend) {
    const p = player(s, pend.player);
    switch (pend.type) {
      case 'autoVoter':
        return campaignAction(s, p, { type: 'autoVoter', cell: pick(s, freeCells(s, p)) }, now);
      case 'reorder':
        return campaignAction(s, p, { type: 'reorder', order: pend.cards }, now);
      case 'tutor':
        return campaignAction(s, p, { type: 'pickFromDeck', cardId: pick(s, p.deck) }, now);
      case 'removeOwn': {
        const own = shuffle(s, s.board.flatMap((c, i) => (c === p.id ? [i] : [])));
        return campaignAction(s, p, { type: 'removeOwn', cells: own.slice(0, pend.count) }, now);
      }
    }
  }
  // Timeout: discard a random card (penalty), then finish the turn.
  const p = currentPlayer(s);
  const id = pick(s, p.hand);
  p.hand.splice(p.hand.indexOf(id), 1);
  p.discard.push(id);
  log(s, now, msg('{who}: čas na ťah vypršal, karta odhodená', { who: p.name }));
  recordPlay(s, { id: ++s.seq, player: p.id, cardId: null, kind: 'timeout', cells: [], result: [], at: now });
  finishTurn(s, now);
}

// ---------------------------------------------------------------------------
// Elections & coalition
// ---------------------------------------------------------------------------

export function ranking(s: GameState): PlayerState[] {
  return active(s)
    .slice()
    .sort(
      (a, b) =>
        b.seats - a.seats || a.promises.length - b.promises.length || s.players.indexOf(a) - s.players.indexOf(b),
    );
}

function startElections(s: GameState, now: number) {
  for (const p of s.players) {
    p.seats = s.board.filter((c) => c === p.id).length;
    p.points += p.seats;
    if (p.seats === 0) {
      p.eliminated = true;
      log(s, now, msg('{who} nezískava žiadneho poslanca a vypadáva z hry', { who: p.name }));
    } else log(s, now, msg('{who}: {n} {n|poslanec|poslanci|poslancov}', { who: p.name, n: p.seats }));
    p.hand = [];
    p.deck = [];
    p.discard = [];
  }
  s.campaign = null;
  s.phase = 'coalition';
  s.coalition = { order: ranking(s).map((p) => p.id), round: 1, idx: 0, proposal: null };
  s.deadline = now + s.timers.coalitionPropose;
}

function nextProposer(s: GameState, now: number) {
  const cs = s.coalition!;
  cs.proposal = null;
  cs.idx++;
  if (cs.idx >= cs.order.length) {
    cs.idx = 0;
    cs.round++;
  }
  if (cs.round > COALITION_ROUNDS) {
    // Fallback: add strongest parties until the tightest majority.
    const members: string[] = [];
    let seats = 0;
    for (const id of cs.order) {
      if (seats >= majority(s)) break;
      members.push(id);
      seats += player(s, id).seats;
    }
    log(s, now, 'Koalícia nevznikla dohodou, tvoria ju najsilnejšie strany');
    formCoalition(s, members, members[0]!, now);
    return;
  }
  s.deadline = now + s.timers.coalitionPropose;
}

function formCoalition(s: GameState, members: string[], premier: string, now: number) {
  for (const p of active(s)) {
    p.role = members.includes(p.id) ? 'coalition' : 'opposition';
    p.premier = p.id === premier;
  }
  log(s, now, msg('Vzniká koalícia: {parties}. Premiér: {premier}', { parties: list(members.map((m) => player(s, m).name)), premier: player(s, premier).name }));
  s.coalition = null;
  s.phase = 'government';
  const promises: Record<string, PromiseState> = {};
  for (const p of active(s))
    for (const id of p.promises) promises[id] = { cardId: id, owner: p.id, staff: {}, yearStart: {}, done: false };
  s.gov = {
    year: 0,
    step: 'committees',
    promises,
    opp: {},
    requests: [],
    ready: [],
    revealed: null,
    pendingRemovals: [],
    agenda: [],
    voteIdx: 0,
    votes: {},
  };
  startYear(s, now);
}

function coalitionAction(s: GameState, p: PlayerState, a: Action, now: number) {
  const cs = s.coalition!;
  const proposer = cs.order[cs.idx]!;
  if (a.type === 'propose' || a.type === 'skipProposal') {
    if (p.id !== proposer) fail('Teraz nenavrhuješ koalíciu');
    if (cs.proposal) fail('Návrh už bol podaný');
    if (a.type === 'skipProposal') {
      log(s, now, msg('{who} nenavrhuje koalíciu', { who: p.name }));
      nextProposer(s, now);
      return;
    }
    const members = [...new Set(a.members)];
    if (!members.includes(p.id)) fail('Navrhovateľ musí byť v koalícii');
    for (const m of members) if (player(s, m).eliminated) fail('Hráč bez poslancov nemôže byť v koalícii');
    if (!members.includes(a.premier)) fail('Premiér musí byť z koalície');
    const seats = members.reduce((acc, m) => acc + player(s, m).seats, 0);
    if (seats < majority(s)) fail(msg('Koalícia potrebuje aspoň {n} {n|poslanca|poslancov}', { n: majority(s) }));
    cs.proposal = { by: p.id, members, premier: a.premier, votes: { [p.id]: true } };
    log(
      s,
      now,
      msg('{who} navrhuje koalíciu {parties}, premiér {premier}', {
        who: p.name,
        parties: list(members.map((m) => player(s, m).name), ' + '),
        premier: player(s, a.premier).name,
      }),
    );
    if (members.length === 1) return formCoalition(s, members, a.premier, now);
    s.deadline = now + s.timers.coalitionVote;
    return;
  }
  if (a.type === 'voteProposal') {
    const pr = cs.proposal ?? fail('Nie je o čom hlasovať');
    if (!pr.members.includes(p.id) || p.id === pr.by) fail('O tomto návrhu nehlasuješ');
    if (p.id in pr.votes) fail('Tvoj hlas už je zaznamenaný');
    pr.votes[p.id] = a.accept;
    if (!a.accept) {
      log(s, now, msg('{who} odmieta návrh', { who: p.name }));
      nextProposer(s, now);
      return;
    }
    if (pr.members.every((m) => pr.votes[m])) formCoalition(s, pr.members, pr.premier, now);
    return;
  }
  fail('Neplatná akcia pri skladaní koalície');
}

function coalitionTimeout(s: GameState, now: number) {
  log(s, now, s.coalition!.proposal ? 'Návrh nebol včas odsúhlasený' : 'Čas na návrh vypršal');
  nextProposer(s, now);
}

// ---------------------------------------------------------------------------
// Government
// ---------------------------------------------------------------------------

const staffTotal = (pr: PromiseState) => Object.values(pr.staff).reduce((a, b) => a + b, 0);
const value = (cardId: string) => card(cardId).value ?? 1;

/** Poslanci of a player placed on promises, opposition card or pending requests. */
function placed(s: GameState, pid: string): number {
  const g = s.gov!;
  let n = 0;
  for (const pr of Object.values(g.promises)) n += pr.staff[pid] ?? 0;
  n += g.opp[pid]?.count ?? 0;
  n += g.requests.filter((r) => r.from === pid).length;
  return n;
}
export const idle = (s: GameState, pid: string) => player(s, pid).seats - placed(s, pid);

/** The owner already refused this player's help on this promise this year. */
export const wasRejected = (g: Pick<GovState, 'rejected'>, pid: string, cardId: string) =>
  (g.rejected ?? []).some((r) => r.from === pid && r.cardId === cardId);

function startYear(s: GameState, now: number) {
  const g = s.gov!;
  g.year++;
  g.step = 'committees';
  g.opp = {};
  g.requests = [];
  g.rejected = [];
  g.ready = [];
  g.revealed = null;
  g.pendingRemovals = [];
  g.agenda = [];
  g.voteIdx = 0;
  g.votes = {};
  for (const pr of Object.values(g.promises)) pr.yearStart = { ...pr.staff };
  s.deadline = now + s.timers.committees;
  log(s, now, msg('Rok {year}: parlamentné výbory', { year: g.year }));
}

function canAddStaff(s: GameState, pid: string, pr: PromiseState) {
  const g = s.gov!;
  if (pr.done) fail('Sľub je už splnený');
  if (pr.owner !== pid && wasRejected(g, pid, pr.cardId)) fail('Tvoja pomoc s týmto sľubom je tento rok odmietnutá');
  if (idle(s, pid) <= 0) fail('Nemáš voľného poslanca');
  const pending = g.requests.filter((r) => r.cardId === pr.cardId);
  if ((pr.staff[pid] ?? 0) + pending.filter((r) => r.from === pid).length >= (pr.yearStart[pid] ?? 0) + 1)
    fail('Na jeden sľub môžeš pridať iba 1 poslanca za rok');
  if (staffTotal(pr) + pending.length >= value(pr.cardId)) fail('Sľub je už plne obsadený');
}

function committeesAction(s: GameState, p: PlayerState, a: Action, now: number) {
  const g = s.gov!;
  switch (a.type) {
    case 'place': {
      const pr = own(g.promises, a.cardId) ?? fail('Neznámy sľub');
      canAddStaff(s, p.id, pr);
      if (pr.owner === p.id) pr.staff[p.id] = (pr.staff[p.id] ?? 0) + 1;
      else g.requests.push({ id: `r${++s.seq}`, from: p.id, cardId: pr.cardId });
      break;
    }
    case 'unplace': {
      const pr = own(g.promises, a.cardId) ?? fail('Neznámy sľub');
      const req = g.requests.findIndex((r) => r.cardId === a.cardId && r.from === p.id);
      if (req >= 0) g.requests.splice(req, 1);
      else if ((pr.staff[p.id] ?? 0) > 0) pr.staff[p.id]!--;
      else fail('Na tomto sľube nemáš poslanca');
      break;
    }
    case 'respond': {
      const i = g.requests.findIndex((r) => r.id === a.requestId);
      const req = g.requests[i] ?? fail('Žiadosť neexistuje');
      const pr = g.promises[req.cardId]!;
      if (pr.owner !== p.id) fail('Toto nie je tvoj sľub');
      g.requests.splice(i, 1);
      if (a.accept) {
        canAddStaff(s, req.from, pr);
        pr.staff[req.from] = (pr.staff[req.from] ?? 0) + 1;
        log(s, now, msg('{who} pomáha so sľubom {card}', { who: player(s, req.from).name, card: msg(card(pr.cardId).name) }));
      } else {
        (g.rejected ??= []).push({ from: req.from, cardId: req.cardId });
        log(
          s,
          now,
          msg('{who} odmieta pomoc hráča {whose} so sľubom {card}', { who: p.name, whose: player(s, req.from).name, card: msg(card(pr.cardId).name) }),
        );
      }
      break;
    }
    case 'setOpposition': {
      if (p.role !== 'opposition') fail('Opozičné aktivity hrá iba opozícia');
      const cur = g.opp[p.id]?.count ?? 0;
      if (a.count < 0 || a.count > idle(s, p.id) + cur) fail('Nemáš toľko voľných poslancov');
      g.opp[p.id] = a.card && a.count > 0 ? { card: a.card, count: a.count } : undefined;
      break;
    }
    case 'ready': {
      g.ready = g.ready.filter((id) => id !== p.id);
      if (a.ready) g.ready.push(p.id);
      if (active(s).every((x) => g.ready.includes(x.id))) startBriefing(s, now);
      break;
    }
    default:
      fail('Neplatná akcia vo výboroch');
  }
}

function startBriefing(s: GameState, now: number) {
  const g = s.gov!;
  g.step = 'briefing';
  g.requests = [];
  g.ready = [];
  const revealed: Record<string, { card: OppCard; count: number }> = {};
  for (const [pid, o] of Object.entries(g.opp)) if (o && o.count > 0) revealed[pid] = o;
  g.revealed = revealed;
  g.opp = {};
  const K = Object.entries(revealed).filter(([, o]) => o.card === 'kritika');
  const A = Object.entries(revealed).filter(([, o]) => o.card === 'antikampan');
  const sumK = K.reduce((acc, [, o]) => acc + o.count, 0);
  const points: Record<string, number> = {};
  log(s, now, msg('Rok {year}: tlačový brífing', { year: g.year }));
  for (const [pid, o] of K) {
    const pts = A.length === 0 && K.length >= 2 ? o.count : 0;
    points[pid] = pts;
    award(s, pid, pts, now, msg('Konštruktívna kritika'));
  }
  for (const [pid, o] of A) {
    const pts = sumK + (A.length === 1 ? o.count : 0);
    points[pid] = pts;
    award(s, pid, pts, now, msg('Antikampaň'));
  }
  g.briefing = { year: g.year, points, removals: [] };
  g.pendingRemovals = K.map(([pid]) => pid).filter((pid) => removableTargets(s, pid).length > 0);
  // Nothing revealed: nothing to show, go straight to the caucus.
  if (!K.length && !A.length) return startCaucus(s, now);
  // Critics choose first; then everybody gets a moment to see the result.
  s.deadline = now + (g.pendingRemovals.length ? s.timers.briefing : BRIEFING_REVEAL_MS);
}

function removableTargets(s: GameState, pid: string) {
  const out: { cardId: string; target: string }[] = [];
  for (const pr of Object.values(s.gov!.promises)) {
    if (pr.done) continue;
    for (const [t, n] of Object.entries(pr.staff)) if (t !== pid && n > 0) out.push({ cardId: pr.cardId, target: t });
  }
  return out;
}

function award(s: GameState, pid: string, pts: number, now: number, why: Msg) {
  if (pts === 0) return;
  const p = player(s, pid);
  p.points += pts;
  log(s, now, msg(pts > 0 ? '{who} získava {n} b. ({why})' : '{who} stráca {n} b. ({why})', { who: p.name, n: Math.abs(pts), why }));
}

function briefingAction(s: GameState, p: PlayerState, a: Action, now: number) {
  const g = s.gov!;
  if (!g.pendingRemovals.includes(p.id)) fail('Teraz neodstraňuješ poslanca');
  if (a.type === 'criticize') {
    if (!removableTargets(s, p.id).some((t) => t.cardId === a.cardId && t.target === a.target))
      fail('Tohto poslanca nemôžeš odstrániť');
    const pr = g.promises[a.cardId]!;
    const ready = staffTotal(pr) >= value(pr.cardId);
    pr.staff[a.target]!--;
    const blocked = ready && staffTotal(pr) < value(pr.cardId);
    (g.briefing ??= { year: g.year, points: {}, removals: [] }).removals.push({ by: p.id, target: a.target, cardId: a.cardId, blocked });
    log(
      s,
      now,
      msg(
        blocked
          ? '{who} odstraňuje poslanca hráča {whose} zo sľubu {card} – sľub nepôjde na hlasovanie'
          : '{who} odstraňuje poslanca hráča {whose} zo sľubu {card}',
        { who: p.name, whose: player(s, a.target).name, card: msg(card(a.cardId).name) },
      ),
    );
  } else if (a.type !== 'skipCriticize') fail('Neplatná akcia na brífingu');
  g.pendingRemovals = g.pendingRemovals.filter((id) => id !== p.id);
  if (g.pendingRemovals.length === 0) s.deadline = now + BRIEFING_REVEAL_MS;
}

function startCaucus(s: GameState, now: number) {
  const g = s.gov!;
  g.step = 'caucus';
  g.pendingRemovals = [];
  g.agenda = Object.values(g.promises)
    .filter((pr) => !pr.done && staffTotal(pr) >= value(pr.cardId))
    .map((pr) => pr.cardId);
  log(s, now, msg('Rok {year}: poslanecké grémium ({n} {n|sľub|sľuby|sľubov} na hlasovanie)', { year: g.year, n: g.agenda.length }));
  if (g.agenda.length === 0) return endYear(s, now);
  s.deadline = now + s.timers.caucus;
}

function caucusAction(s: GameState, p: PlayerState, a: Action, now: number) {
  const g = s.gov!;
  if (a.type !== 'order') return fail('Neplatná akcia v grémiu');
  if (!p.premier) fail('Poradie určuje premiér');
  const ids = a.cardIds;
  if (ids.length !== g.agenda.length || new Set(ids).size !== ids.length || !ids.every((id) => g.agenda.includes(id)))
    fail('Poradie musí obsahovať všetky pripravené sľuby');
  g.agenda = ids.slice();
  startVoting(s, now);
}

function startVoting(s: GameState, now: number) {
  const g = s.gov!;
  g.step = 'voting';
  g.voteIdx = 0;
  g.votes = {};
  s.deadline = now + s.timers.vote;
  log(s, now, msg('Rok {year}: parlament hlasuje', { year: g.year }));
}

function votingAction(s: GameState, p: PlayerState, a: Action, now: number) {
  const g = s.gov!;
  if (a.type !== 'vote') return fail('Neplatná akcia pri hlasovaní');
  if (g.step !== 'voting') fail('Hlasovanie o tomto sľube sa už skončilo');
  if (p.id in g.votes) fail('Tvoj hlas už je zaznamenaný');
  g.votes[p.id] = a.yes;
  if (active(s).every((x) => x.id in g.votes)) resolveVote(s, now);
}

function resolveVote(s: GameState, now: number) {
  const g = s.gov!;
  const cardId = g.agenda[g.voteIdx]!;
  const pr = g.promises[cardId]!;
  const c = card(cardId);
  const v = value(cardId);
  const yesSeats = active(s).reduce((acc, p) => acc + (g.votes[p.id] ? p.seats : 0), 0);
  const passed = yesSeats >= majority(s);
  log(s, now, msg(passed ? '{card}: SCHVÁLENÝ ({n} za)' : '{card}: neschválený ({n} za)', { card: msg(c.name), n: yesSeats }));
  const ownStaff = pr.staff[pr.owner] ?? 0;
  const points: Record<string, number> = {};
  const give = (pid: string, pts: number, why: Msg) => {
    if (pts) points[pid] = pts;
    award(s, pid, pts, now, why);
  };
  g.lastVote = { cardId, owner: pr.owner, passed, yesSeats, votes: { ...g.votes }, need: majority(s), points, ownStaff };
  if (passed) {
    pr.done = true;
    give(pr.owner, v * ownStaff, msg('splnený sľub {card}', { card: msg(c.name) }));
    const dir = ORIENTATIONS[c.deck].dir;
    for (const p of active(s)) {
      if (p.id === pr.owner || !g.votes[p.id]) continue;
      if (p.goal.gain.includes(dir)) give(p.id, v, msg('hlas za {card}', { card: msg(c.name) }));
      else if (p.goal.lose.includes(dir)) give(p.id, -v, msg('hlas za {card}', { card: msg(c.name) }));
    }
  }
  pr.staff = {};
  pr.yearStart = {};
  // Everybody gets a moment to see who voted how and what it brought.
  g.step = 'result';
  s.deadline = now + VOTE_REVEAL_MS;
}

/** After the result was shown: next promise on the agenda, or the end of the year. */
function afterResult(s: GameState, now: number) {
  const g = s.gov!;
  g.voteIdx++;
  g.votes = {};
  if (g.voteIdx >= g.agenda.length) return endYear(s, now);
  g.step = 'voting';
  s.deadline = now + s.timers.vote;
}

function endYear(s: GameState, now: number) {
  const g = s.gov!;
  if (g.year >= YEARS) {
    s.phase = 'ended';
    s.deadline = null;
    const best = Math.max(...s.players.map((p) => p.points));
    s.winners = s.players.filter((p) => p.points === best).map((p) => p.id);
    log(s, now, msg('Koniec hry. {n|Vyhráva|Vyhrávajú}: {parties}', { n: s.winners.length, parties: list(s.winners.map((w) => player(s, w).name)) }));
    return;
  }
  startYear(s, now);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function apply(state: GameState, playerId: string, action: Action, now: number): GameState {
  const a = checkAction(action);
  const s = clone(state);
  const p = player(s, playerId);
  if (p.eliminated) fail('Už nehráš');
  switch (s.phase) {
    case 'setup':
      setupAction(s, p, a, now);
      break;
    case 'campaign':
      campaignAction(s, p, a, now);
      break;
    case 'coalition':
      coalitionAction(s, p, a, now);
      break;
    case 'government': {
      const step = s.gov!.step;
      if (step === 'committees') committeesAction(s, p, a, now);
      else if (step === 'briefing') briefingAction(s, p, a, now);
      else if (step === 'caucus') caucusAction(s, p, a, now);
      else votingAction(s, p, a, now);
      break;
    }
    case 'ended':
      fail('Hra skončila');
  }
  return s;
}

/** Resolve expired deadline (call periodically or before each read). */
export function tick(state: GameState, now: number): GameState {
  if (state.deadline === null || now < state.deadline) return state;
  const s = clone(state);
  for (let guard = 0; guard < 50 && s.deadline !== null && now >= s.deadline; guard++) {
    const at = s.deadline;
    switch (s.phase) {
      case 'setup':
        for (const p of s.players) if (p.extraOptions.length) chooseExtra(s, p, pick(s, p.extraOptions), at);
        startCampaign(s, at);
        break;
      case 'campaign':
        campaignTimeout(s, at);
        break;
      case 'coalition':
        coalitionTimeout(s, at);
        break;
      case 'government': {
        const g = s.gov!;
        if (g.step === 'committees') startBriefing(s, at);
        else if (g.step === 'briefing') startCaucus(s, at);
        else if (g.step === 'caucus') startVoting(s, at);
        else if (g.step === 'voting') resolveVote(s, at);
        else afterResult(s, at);
        break;
      }
      case 'ended':
        s.deadline = null;
    }
  }
  return s;
}
