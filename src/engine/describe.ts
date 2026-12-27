// Slovak text descriptions of the game state and of actions, from one player's point of view.
// Used for AI players (LLM prompts). Only public information plus the player's own hand.

import { CARD_BY_ID } from './cards';
import { idle, type Action, type PlayParams } from './engine';
import { ORIENTATIONS, comboName, spectrum, type Dir } from './orientations';
import type { GameState, PlayerState } from './state';
import { DICT } from '@/i18n/dict';
import { render, type Lang } from '@/i18n/text';

export const DIR_NAME: Record<Dir, string> = {
  L: 'ľavica (červená)',
  R: 'pravica (zelená)',
  K: 'konzervatívni (modrá)',
  P: 'progresívni (žltá)',
  CE: 'centristi (sivá)',
  US: 'umiernení (sivá)',
};

const PHASE: Record<string, string> = {
  setup: 'Príprava pred hrou',
  campaign: 'Predvolebná kampaň',
  coalition: 'Voľby a skladanie koalície',
  government: 'Vládne obdobie',
  ended: 'Koniec hry',
};
const STEP: Record<string, string> = {
  committees: 'Parlamentné výbory',
  briefing: 'Tlačový brífing',
  caucus: 'Poslanecké grémium',
  voting: 'Hlasovanie parlamentu',
  result: 'Výsledok hlasovania',
};

/** Board cell name: column A–E (ľavica → pravica), row 1–5 (konzervatívny → progresívny). */
export const cellName = (i: number) => `${'ABCDE'[i % 5]}${Math.floor(i / 5) + 1}`;

const name = (s: GameState, id: string) => s.players.find((p) => p.id === id)?.name ?? '?';
const cardName = (id: string) => `„${CARD_BY_ID[id]?.name ?? id}“`;
const promiseDir = (id: string) => ORIENTATIONS[CARD_BY_ID[id]!.deck].dir;
const voters = (s: GameState, id: string) => s.board.filter((c) => c === id).length;

export function describeCard(id: string): string {
  const c = CARD_BY_ID[id]!;
  if (c.kind === 'promise') return `${cardName(id)} – sľub hodnoty ${c.value}, smer ${DIR_NAME[promiseDir(id)]}. ${c.text}`;
  return `${cardName(id)} – aktivita: ${c.text}`;
}

function describeParams(s: GameState, me: string, cardId: string, prm: PlayParams): string {
  const c = CARD_BY_ID[cardId]!;
  const parts: string[] = [];
  for (const e of c.effects) {
    if (e.op === 'gainVoters' && prm.cells?.length) parts.push(`nových voličov na ${prm.cells.map(cellName).join(', ')}`);
    if (e.op === 'convince' && prm.cells?.length)
      parts.push(`presvedčíš ${prm.cells.map((x) => `voliča hráča ${name(s, s.board[x] ?? '')} na ${cellName(x)}`).join(', ')}`);
    if (e.op === 'removeVoter' && prm.cells?.length)
      parts.push(`odstrániš voliča hráča ${name(s, s.board[prm.cells[0]!] ?? '')} na ${cellName(prm.cells[0]!)}`);
    if (e.op === 'takeFromDiscard' && prm.pick) parts.push(`vezmeš si späť ${cardName(prm.pick)}`);
    if (e.op === 'repeatLast' && prm.target) {
      const t = s.players.find((p) => p.id === prm.target)!;
      parts.push(`zopakuješ aktivitu ${cardName(t.lastActivity!)} hráča ${t.name}${prm.sub ? ` (${describeParams(s, me, t.lastActivity!, prm.sub)})` : ''}`);
    } else if (prm.target) parts.push(`cieľ: ${name(s, prm.target)}`);
  }
  return parts.join('; ');
}

export function describeAction(s: GameState, me: string, a: Action): string {
  switch (a.type) {
    case 'play': {
      const det = describeParams(s, me, a.cardId, a);
      return `Zahraj ${cardName(a.cardId)}${det ? `: ${det}` : ''}`;
    }
    case 'discard':
      return `Odhoď ${cardName(a.cardId)} (nemáš čo zahrať)`;
    case 'propose': {
      const seats = a.members.reduce((acc, m) => acc + (s.players.find((p) => p.id === m)?.seats ?? 0), 0);
      return `Navrhni koalíciu ${a.members.map((m) => (m === me ? 'ty' : name(s, m))).join(' + ')} (${seats} kresiel), premiér ${a.premier === me ? 'ty' : name(s, a.premier)}`;
    }
    case 'skipProposal':
      return 'Nenavrhuj koalíciu (vzdaj sa návrhu, môžeš skončiť v opozícii)';
    case 'voteProposal':
      return a.accept ? 'Súhlas s navrhnutou koalíciou' : 'Odmietni navrhnutú koalíciu';
    case 'vote':
      return a.yes ? 'Hlasuj ÁNO' : 'Hlasuj NIE';
    case 'setOpposition':
      return a.card ? `Opozičná aktivita: ${a.card === 'kritika' ? 'Konštruktívna kritika' : 'Antikampaň'} s ${a.count} poslancami` : 'Žiadna opozičná aktivita';
    case 'place': {
      const pr = s.gov?.promises[a.cardId];
      const owner = pr && pr.owner !== me ? ` hráča ${name(s, pr.owner)}` : '';
      const from = s.gov?.opp[me] && idle(s, me) <= 0 ? ' (stiahneš ho z opozičnej aktivity)' : '';
      return `Pošli poslanca na sľub ${cardName(a.cardId)}${owner}${from}`;
    }
    case 'respond': {
      const req = s.gov?.requests.find((r) => r.id === a.requestId);
      return `${a.accept ? 'Prijmi' : 'Odmietni'} poslanca${req ? ` hráča ${name(s, req.from)} na svoj sľub ${cardName(req.cardId)}` : ' na svoj sľub'}`;
    }
    case 'ready':
      return 'Hotovo s rozmiestnením poslancov';
    case 'criticize':
      return `Odstráň poslanca hráča ${name(s, a.target)} zo sľubu ${cardName(a.cardId)}`;
    case 'skipCriticize':
      return 'Neodstraňuj nikoho';
    default:
      return a.type;
  }
}

function goalText(p: PlayerState): string {
  const gain = p.goal.gain.map((d) => DIR_NAME[d]).join(', ') || 'nič';
  const lose = p.goal.lose.map((d) => DIR_NAME[d]).join(', ') || 'nič';
  return `za hlas ÁNO pre splnený sľub iného hráča získavaš body pri smere: ${gain}; strácaš pri smere: ${lose}`;
}

export function describeState(s: GameState, me: string, opts: { botIds?: string[]; logLines?: number; lang?: Lang } = {}): string {
  const p = s.players.find((x) => x.id === me)!;
  const bots = new Set(opts.botIds ?? []);
  const L: string[] = [];
  const total = s.players.reduce((a, x) => a + x.seats, 0);
  L.push(`Fáza: ${PHASE[s.phase]}${s.phase === 'government' && s.gov ? `, rok ${s.gov.year} zo 4, krok: ${STEP[s.gov.step]}` : ''}.`);
  L.push(`Ty si ${p.name}: strana ${comboName(p.combo)} (${[p.econ, p.social, p.extra].filter(Boolean).map((o) => ORIENTATIONS[o!].name).join(', ')}). Máš ${p.points} bodov.`);
  L.push(`Tvoj cieľ: ${goalText(p)}.`);
  L.push('Hráči:');
  for (const x of s.players) {
    const bits = [
      `${x.name}${x.id === me ? ' (ty)' : ''}${bots.has(x.id) ? ' [bot]' : ''}`,
      comboName(x.combo),
      s.phase === 'campaign' ? `voliči ${voters(s, x.id)}, karty v ruke ${x.hand.length}` : `poslanci ${x.seats}`,
      `body ${x.points}`,
      x.role ? (x.role === 'coalition' ? 'koalícia' : 'opozícia') : '',
      x.premier ? 'premiér' : '',
      x.eliminated ? 'MIMO HRY' : '',
      `sľuby: ${x.promises.map((id) => `${cardName(id)} (hodnota ${CARD_BY_ID[id]!.value}, ${DIR_NAME[promiseDir(id)]})`).join(', ') || 'žiadne'}`,
    ];
    if (s.phase === 'campaign' && (x.restrict.noDraw || x.restrict.noPromise || x.restrict.onlyPromise))
      bits.push(
        [x.restrict.noPromise && 'nesmie zahrať sľub', x.restrict.onlyPromise && 'smie zahrať iba sľub', x.restrict.noDraw && 'nebude ťahať']
          .filter(Boolean)
          .join(', '),
      );
    L.push(`- ${bits.filter(Boolean).join(' · ')}`);
  }
  if (s.phase === 'campaign' && s.campaign) {
    const placed = s.board.filter(Boolean).length;
    L.push(`Na pláne je ${placed} z 15 voličov (kampaň končí 15. voličom). Na ťahu: ${s.players[s.campaign.current]!.name}.`);
    L.push('Hrací plán (riadok 1 = konzervatívny, 5 = progresívny; stĺpec A = ľavica, E = pravica; * = tvoje spektrum, . = voľné):');
    const spec = new Set(spectrum(p.combo));
    const idx = (id: string) => s.players.findIndex((x) => x.id === id) + 1;
    for (let r = 0; r < 5; r++) {
      const row = [0, 1, 2, 3, 4].map((c) => {
        const i = r * 5 + c;
        const o = s.board[i];
        return o ? `${idx(o)}` : spec.has(i) ? '*' : '.';
      });
      L.push(`  ${r + 1}: ${row.join(' ')}`);
    }
    L.push(`  Čísla = hráči: ${s.players.map((x, i) => `${i + 1} ${x.name}`).join(', ')}.`);
    L.push(`Tvoja ruka:\n${p.hand.map((id) => `  - ${describeCard(id)}`).join('\n')}`);
    L.push(`Tvoj balíček: ${p.deck.length} kariet, odhodené: ${p.discard.map(cardName).join(', ') || 'nič'}.`);
  }
  if (s.phase === 'coalition' && s.coalition) {
    L.push(`Väčšina je ${Math.floor(total / 2) + 1} z ${total} kresiel. Kolo rokovaní ${s.coalition.round} z 2, navrhuje ${name(s, s.coalition.order[s.coalition.idx]!)}.`);
    const pr = s.coalition.proposal;
    if (pr) L.push(`Aktuálny návrh: ${pr.members.map((m) => name(s, m)).join(' + ')}, premiér ${name(s, pr.premier)}.`);
  }
  if (s.phase === 'government' && s.gov) {
    const g = s.gov;
    L.push(`Väčšina na schválenie sľubu: ${Math.floor(total / 2) + 1} hlasov (hráč hlasuje všetkými poslancami).`);
    L.push('Sľuby vo vláde:');
    for (const pr of Object.values(g.promises)) {
      const v = CARD_BY_ID[pr.cardId]!.value!;
      const staff = Object.entries(pr.staff)
        .filter(([, n]) => n > 0)
        .map(([id, n]) => `${name(s, id)} ${n}`)
        .join(', ');
      L.push(`- ${cardName(pr.cardId)} hráča ${name(s, pr.owner)}, hodnota ${v}, smer ${DIR_NAME[promiseDir(pr.cardId)]}: ${pr.done ? 'SPLNENÝ' : `poslanci ${staff || 'žiadni'} (treba ${v})`}`);
    }
    if (g.step === 'committees') {
      const opp = g.opp[me];
      const waiting = g.requests.filter((r) => r.from === me).map((r) => `${cardName(r.cardId)} hráča ${name(s, g.promises[r.cardId]!.owner)}`);
      L.push(
        `Tvoji voľní poslanci: ${idle(s, me)}.${opp ? ` Na opozičnej aktivite ${opp.card === 'kritika' ? 'Konštruktívna kritika' : 'Antikampaň'} (ostatní ju zatiaľ nevidia) máš poslancov: ${opp.count}.` : ''}${waiting.length ? ` Na súhlas majiteľa čaká tvoj poslanec na sľube: ${waiting.join(', ')}.` : ''}`,
      );
    }
    if (g.step === 'voting' && g.agenda.length) L.push(`Hlasuje sa o: ${cardName(g.agenda[g.voteIdx]!)}. Poradie: ${g.agenda.map(cardName).join(', ')}.`);
    if (g.revealed) L.push(`Na brífingu odhalené: ${Object.entries(g.revealed).map(([id, o]) => `${name(s, id)} ${o.card === 'kritika' ? 'kritika' : 'antikampaň'} (${o.count})`).join(', ') || 'nič'}.`);
  }
  const n = opts.logLines ?? 12;
  const lang = opts.lang ?? 'sk';
  L.push(`Posledné udalosti:\n${s.log.slice(-n).map((l) => `  - ${render(lang, DICT[lang], l.text ?? l.msg)}`).join('\n')}`);
  return L.join('\n');
}
