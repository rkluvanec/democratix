// Democratix rules engine. Pure: apply()/tick() return a new state.

import { CARD_BY_ID, deckCards, type CardDef, type Effect } from './cards';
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
  COALITION_ROUNDS,
  DEFAULT_TIMERS,
  FIGURES_PER_PLAYER,
  HAND_SIZE,
  TOTAL_VOTERS,
  YEARS,
  type GameState,
  type OppCard,
  type PlayerState,
  type PromiseState,
  type Timers,
} from './state';

export class GameError extends Error {}
const fail = (msg: string): never => {
  throw new GameError(msg);
};

export type Action =
  | { type: 'chooseExtra'; orientation: OrientationId }
  | { type: 'play'; cardId: string; cells?: number[] }
  | { type: 'discard'; cardId: string }
  | { type: 'autoVoter'; cell: number }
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

const card = (id: string): CardDef => CARD_BY_ID[id] ?? fail(`Neznáma karta ${id}`);
const player = (s: GameState, id: string): PlayerState =>
  s.players.find((p) => p.id === id) ?? fail('Neznámy hráč');
const active = (s: GameState) => s.players.filter((p) => !p.eliminated);
const totalSeats = (s: GameState) => s.players.reduce((a, p) => a + p.seats, 0);
const majority = (s: GameState) => Math.floor(totalSeats(s) / 2) + 1;
const boardCount = (s: GameState) => s.board.filter((c) => c !== null).length;
const log = (s: GameState, now: number, msg: string) => {
  s.log.push({ at: now, msg });
  if (s.log.length > 300) s.log.splice(0, s.log.length - 300);
};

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
  opts: { seed?: number; now?: number; timers?: Partial<Timers> } = {},
): GameState {
  if (players.length < 3 || players.length > 5) fail('Hrá 3 až 5 hráčov');
  const now = opts.now ?? 0;
  const s: GameState = {
    phase: 'setup',
    rng: opts.seed ?? Math.floor(Math.random() * 2 ** 31),
    timers: { ...DEFAULT_TIMERS, ...opts.timers },
    players: [],
    board: Array(CELL_COUNT).fill(null),
    deadline: null,
    campaign: null,
    coalition: null,
    gov: null,
    winners: [],
    seq: 0,
    log: [],
  };
  const draws = drawOrientations(s, players.length);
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
    };
    log(s, now, `${p.name}: ${ORIENTATIONS[d.econ].name} + ${ORIENTATIONS[d.social].name} (${comboName(combo)})`);
    return p;
  });
  for (const p of s.players) {
    if (p.extraOptions.length === 1) chooseExtra(s, p, p.extraOptions[0]!, now);
  }
  maybeStartCampaign(s, now);
  if (s.phase === 'setup') s.deadline = now + s.timers.setupChoice;
  return s;
}

function chooseExtra(s: GameState, p: PlayerState, o: OrientationId, now: number) {
  if (!p.extraOptions.includes(o)) fail('Túto orientáciu si nemôžeš vybrať');
  p.extra = o;
  p.extraOptions = [];
  log(s, now, `${p.name} si berie tretí balíček: ${ORIENTATIONS[o].name}`);
}

function maybeStartCampaign(s: GameState, now: number) {
  if (s.players.some((p) => p.extraOptions.length > 0)) return;
  for (const p of s.players) buildDeck(s, p);
  s.phase = 'campaign';
  s.campaign = { current: randInt(s, s.players.length), dir: 1, pendingAutoVoter: false };
  log(s, now, `Predvolebná kampaň začína. Prvý na ťahu: ${s.players[s.campaign.current]!.name}`);
  startTurn(s, now);
}

// ---------------------------------------------------------------------------
// Campaign
// ---------------------------------------------------------------------------

const currentPlayer = (s: GameState) => s.players[s.campaign!.current]!;
const freeCells = (s: GameState, p: PlayerState) => spectrum(p.combo).filter((c) => s.board[c] === null);
const convinceCells = (s: GameState, p: PlayerState) =>
  spectrum(p.combo).filter((c) => s.board[c] !== null && s.board[c] !== p.id);

/** How many targets an effect must take right now (0 = no-op). */
function effectCount(s: GameState, p: PlayerState, e: Effect): number {
  const left = TOTAL_VOTERS - boardCount(s);
  switch (e.op) {
    case 'gainVoters':
      return Math.min(e.n, freeCells(s, p).length, p.supply, left);
    case 'convince':
      return Math.min(e.n, convinceCells(s, p).length, p.supply);
  }
}

export function canPlay(s: GameState, p: PlayerState, cardId: string): boolean {
  const c = card(cardId);
  if (c.kind === 'promise') return true;
  return c.effects.some((e) => effectCount(s, p, e) > 0);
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

function applyEffects(s: GameState, p: PlayerState, c: CardDef, cells: number[], now: number) {
  let cursor = 0;
  for (const e of c.effects) {
    if (boardCount(s) >= TOTAL_VOTERS && e.op === 'gainVoters') break;
    const need = effectCount(s, p, e);
    const chosen = cells.slice(cursor, cursor + need);
    cursor += need;
    if (chosen.length !== need) fail(`Vyber ${need} políčok`);
    if (new Set(chosen).size !== chosen.length) fail('Políčka sa opakujú');
    const allowed = new Set(e.op === 'gainVoters' ? freeCells(s, p) : convinceCells(s, p));
    for (const cell of chosen) {
      if (!allowed.has(cell)) fail('Na toto políčko nemôžeš položiť voliča');
      const prev = s.board[cell];
      placeVoter(s, p, cell);
      allowed.delete(cell);
      if (prev) log(s, now, `${p.name} presvedčil voliča hráča ${player(s, prev).name}`);
      if (boardCount(s) >= TOTAL_VOTERS) return;
    }
  }
  if (cursor !== cells.length) fail('Príliš veľa vybraných políčok');
}

function startTurn(s: GameState, now: number) {
  const cs = s.campaign!;
  // Skip players that have nothing to do; end campaign on deadlock.
  for (let guard = 0; guard <= s.players.length; guard++) {
    const p = currentPlayer(s);
    const autoVoter = allPromisesPlayed(s) && freeCells(s, p).length > 0 && p.supply > 0;
    if (p.hand.length > 0 || autoVoter) {
      cs.pendingAutoVoter = p.hand.length === 0 && autoVoter;
      s.deadline = now + s.timers.campaignTurn;
      return;
    }
    cs.current = (cs.current + cs.dir + s.players.length) % s.players.length;
  }
  log(s, now, 'Nikto už nemôže získať voliča.');
  startElections(s, now);
}

function endTurn(s: GameState, now: number) {
  const cs = s.campaign!;
  const p = currentPlayer(s);
  if (!cs.pendingAutoVoter && allPromisesPlayed(s) && freeCells(s, p).length > 0 && p.supply > 0) {
    cs.pendingAutoVoter = true;
    return; // same player places automatic voter
  }
  cs.pendingAutoVoter = false;
  cs.current = (cs.current + cs.dir + s.players.length) % s.players.length;
  startTurn(s, now);
}

function checkCampaignEnd(s: GameState, now: number): boolean {
  if (boardCount(s) >= TOTAL_VOTERS) {
    startElections(s, now);
    return true;
  }
  return false;
}

function campaignAction(s: GameState, p: PlayerState, a: Action, now: number) {
  const cs = s.campaign!;
  if (currentPlayer(s).id !== p.id) fail('Nie si na ťahu');
  if (a.type === 'autoVoter') {
    if (!cs.pendingAutoVoter) fail('Teraz nedostávaš voliča');
    if (!freeCells(s, p).includes(a.cell)) fail('Na toto políčko nemôžeš položiť voliča');
    placeVoter(s, p, a.cell);
    log(s, now, `${p.name} získava voliča`);
    cs.pendingAutoVoter = false;
    if (checkCampaignEnd(s, now)) return;
    endTurnAfterAuto(s, now);
    return;
  }
  if (cs.pendingAutoVoter) fail('Najskôr polož voliča');
  if (a.type === 'play') {
    const i = p.hand.indexOf(a.cardId);
    if (i < 0) fail('Kartu nemáš v ruke');
    if (!canPlay(s, p, a.cardId)) fail('Túto kartu teraz nemôžeš zahrať');
    const c = card(a.cardId);
    applyEffects(s, p, c, a.cells ?? [], now);
    p.hand.splice(i, 1);
    if (c.kind === 'promise') p.promises.push(c.id);
    else p.discard.push(c.id);
    log(s, now, `${p.name} hrá ${c.name}`);
    if (checkCampaignEnd(s, now)) return;
    drawCards(s, p, 1);
    endTurn(s, now);
    return;
  }
  if (a.type === 'discard') {
    const i = p.hand.indexOf(a.cardId);
    if (i < 0) fail('Kartu nemáš v ruke');
    if (p.hand.some((id) => canPlay(s, p, id))) fail('Musíš zahrať kartu, odhodiť môžeš iba ak nemáš čo zahrať');
    p.hand.splice(i, 1);
    p.discard.push(a.cardId);
    log(s, now, `${p.name} odhadzuje kartu`);
    drawCards(s, p, 1);
    endTurn(s, now);
    return;
  }
  fail('Neplatná akcia v kampani');
}

function endTurnAfterAuto(s: GameState, now: number) {
  const cs = s.campaign!;
  cs.pendingAutoVoter = false;
  cs.current = (cs.current + cs.dir + s.players.length) % s.players.length;
  startTurn(s, now);
}

function campaignTimeout(s: GameState, now: number) {
  const cs = s.campaign!;
  const p = currentPlayer(s);
  if (cs.pendingAutoVoter) {
    campaignAction(s, p, { type: 'autoVoter', cell: pick(s, freeCells(s, p)) }, now);
    return;
  }
  // Timeout: discard a random card (penalty), then continue.
  const id = pick(s, p.hand);
  p.hand.splice(p.hand.indexOf(id), 1);
  p.discard.push(id);
  log(s, now, `${p.name} nestihol ťah, karta odhodená`);
  drawCards(s, p, 1);
  endTurn(s, now);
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
      log(s, now, `${p.name} nezískal žiadneho poslanca a hra pre neho končí`);
    } else log(s, now, `${p.name}: ${p.seats} poslancov`);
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
  log(s, now, `Vzniká koalícia: ${members.map((m) => player(s, m).name).join(', ')}. Premiér: ${player(s, premier).name}`);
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
      log(s, now, `${p.name} nenavrhuje koalíciu`);
      nextProposer(s, now);
      return;
    }
    const members = [...new Set(a.members)];
    if (!members.includes(p.id)) fail('Navrhovateľ musí byť v koalícii');
    for (const m of members) if (player(s, m).eliminated) fail('Hráč bez poslancov nemôže byť v koalícii');
    if (!members.includes(a.premier)) fail('Premiér musí byť z koalície');
    const seats = members.reduce((acc, m) => acc + player(s, m).seats, 0);
    if (seats < majority(s)) fail(`Koalícia potrebuje aspoň ${majority(s)} poslancov`);
    cs.proposal = { by: p.id, members, premier: a.premier, votes: { [p.id]: true } };
    log(s, now, `${p.name} navrhuje koalíciu ${members.map((m) => player(s, m).name).join(' + ')}, premiér ${player(s, a.premier).name}`);
    if (members.length === 1) return formCoalition(s, members, a.premier, now);
    s.deadline = now + s.timers.coalitionVote;
    return;
  }
  if (a.type === 'voteProposal') {
    const pr = cs.proposal ?? fail('Nie je o čom hlasovať');
    if (!pr.members.includes(p.id) || p.id === pr.by) fail('O tomto návrhu nehlasuješ');
    if (p.id in pr.votes) fail('Už si hlasoval');
    pr.votes[p.id] = a.accept;
    if (!a.accept) {
      log(s, now, `${p.name} odmieta návrh`);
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

function startYear(s: GameState, now: number) {
  const g = s.gov!;
  g.year++;
  g.step = 'committees';
  g.opp = {};
  g.requests = [];
  g.ready = [];
  g.revealed = null;
  g.pendingRemovals = [];
  g.agenda = [];
  g.voteIdx = 0;
  g.votes = {};
  for (const pr of Object.values(g.promises)) pr.yearStart = { ...pr.staff };
  s.deadline = now + s.timers.committees;
  log(s, now, `Rok ${g.year}: parlamentné výbory`);
}

function canAddStaff(s: GameState, pid: string, pr: PromiseState) {
  const g = s.gov!;
  if (pr.done) fail('Sľub je už splnený');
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
      const pr = g.promises[a.cardId] ?? fail('Neznámy sľub');
      canAddStaff(s, p.id, pr);
      if (pr.owner === p.id) pr.staff[p.id] = (pr.staff[p.id] ?? 0) + 1;
      else g.requests.push({ id: `r${++s.seq}`, from: p.id, cardId: pr.cardId });
      break;
    }
    case 'unplace': {
      const pr = g.promises[a.cardId] ?? fail('Neznámy sľub');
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
        log(s, now, `${player(s, req.from).name} pomáha so sľubom ${card(pr.cardId).name}`);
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
  for (const [pid, o] of K) {
    const pts = A.length === 0 && K.length >= 2 ? o.count : 0;
    award(s, pid, pts, now, 'Konštruktívna kritika');
  }
  for (const [pid, o] of A) {
    const pts = sumK + (A.length === 1 ? o.count : 0);
    award(s, pid, pts, now, 'Antikampaň');
  }
  g.pendingRemovals = K.map(([pid]) => pid).filter((pid) => removableTargets(s, pid).length > 0);
  log(s, now, `Rok ${g.year}: tlačový brífing`);
  if (g.pendingRemovals.length === 0) startCaucus(s, now);
  else s.deadline = now + s.timers.briefing;
}

function removableTargets(s: GameState, pid: string) {
  const out: { cardId: string; target: string }[] = [];
  for (const pr of Object.values(s.gov!.promises)) {
    if (pr.done) continue;
    for (const [t, n] of Object.entries(pr.staff)) if (t !== pid && n > 0) out.push({ cardId: pr.cardId, target: t });
  }
  return out;
}

function award(s: GameState, pid: string, pts: number, now: number, why: string) {
  if (pts === 0) return;
  const p = player(s, pid);
  p.points += pts;
  log(s, now, `${p.name} ${pts > 0 ? 'získava' : 'stráca'} ${Math.abs(pts)} b. (${why})`);
}

function briefingAction(s: GameState, p: PlayerState, a: Action, now: number) {
  const g = s.gov!;
  if (!g.pendingRemovals.includes(p.id)) fail('Teraz neodstraňuješ poslanca');
  if (a.type === 'criticize') {
    if (!removableTargets(s, p.id).some((t) => t.cardId === a.cardId && t.target === a.target))
      fail('Tohto poslanca nemôžeš odstrániť');
    g.promises[a.cardId]!.staff[a.target]!--;
    log(s, now, `${p.name} odstraňuje poslanca hráča ${player(s, a.target).name} zo sľubu ${card(a.cardId).name}`);
  } else if (a.type !== 'skipCriticize') fail('Neplatná akcia na brífingu');
  g.pendingRemovals = g.pendingRemovals.filter((id) => id !== p.id);
  if (g.pendingRemovals.length === 0) startCaucus(s, now);
}

function startCaucus(s: GameState, now: number) {
  const g = s.gov!;
  g.step = 'caucus';
  g.pendingRemovals = [];
  g.agenda = Object.values(g.promises)
    .filter((pr) => !pr.done && staffTotal(pr) >= value(pr.cardId))
    .map((pr) => pr.cardId);
  log(s, now, `Rok ${g.year}: poslanecké grémium (${g.agenda.length} sľubov na hlasovanie)`);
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
  log(s, now, `Rok ${g.year}: parlament hlasuje`);
}

function votingAction(s: GameState, p: PlayerState, a: Action, now: number) {
  const g = s.gov!;
  if (a.type !== 'vote') return fail('Neplatná akcia pri hlasovaní');
  if (p.id in g.votes) fail('Už si hlasoval');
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
  log(s, now, `${c.name}: ${passed ? 'SCHVÁLENÝ' : 'neschválený'} (${yesSeats} za)`);
  if (passed) {
    pr.done = true;
    award(s, pr.owner, v * (pr.staff[pr.owner] ?? 0), now, `splnený sľub ${c.name}`);
    const dir = ORIENTATIONS[c.deck].dir;
    for (const p of active(s)) {
      if (p.id === pr.owner || !g.votes[p.id]) continue;
      if (p.goal.gain.includes(dir)) award(s, p.id, v, now, `hlas za ${c.name}`);
      else if (p.goal.lose.includes(dir)) award(s, p.id, -v, now, `hlas za ${c.name}`);
    }
  }
  pr.staff = {};
  pr.yearStart = {};
  g.voteIdx++;
  g.votes = {};
  if (g.voteIdx >= g.agenda.length) endYear(s, now);
  else s.deadline = now + s.timers.vote;
}

function endYear(s: GameState, now: number) {
  const g = s.gov!;
  if (g.year >= YEARS) {
    s.phase = 'ended';
    s.deadline = null;
    const best = Math.max(...s.players.map((p) => p.points));
    s.winners = s.players.filter((p) => p.points === best).map((p) => p.id);
    log(s, now, `Koniec hry. Víťaz: ${s.winners.map((w) => player(s, w).name).join(', ')}`);
    return;
  }
  startYear(s, now);
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function apply(state: GameState, playerId: string, a: Action, now: number): GameState {
  const s: GameState = structuredClone(state);
  const p = player(s, playerId);
  if (p.eliminated) fail('Už nehráš');
  switch (s.phase) {
    case 'setup':
      if (a.type !== 'chooseExtra') return fail('Neplatná akcia');
      chooseExtra(s, p, a.orientation, now);
      maybeStartCampaign(s, now);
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
  const s: GameState = structuredClone(state);
  for (let guard = 0; guard < 50 && s.deadline !== null && now >= s.deadline; guard++) {
    const at = s.deadline;
    switch (s.phase) {
      case 'setup':
        for (const p of s.players) if (p.extraOptions.length) chooseExtra(s, p, pick(s, p.extraOptions), at);
        maybeStartCampaign(s, at);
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
        else resolveVote(s, at);
        break;
      }
      case 'ended':
        s.deadline = null;
    }
  }
  return s;
}
