// Card definitions: every printed card with its internal effect.
// Images: /cards/<deck>/<n>.webp (n = 0 orientation card, 1..8 playing cards).

import type { OrientationId } from './orientations';
import { ORIENTATIONS } from './orientations';

export type Effect =
  /** Place N own voters on free cells of own spectrum. */
  | { op: 'gainVoters'; n: number }
  /** Replace N other players' voters on cells inside own spectrum. */
  | { op: 'convince'; n: number }
  /** Take any card from own discard pile back to hand. */
  | { op: 'takeFromDiscard' }
  /** Chosen player cannot play a promise on their (next) turn. */
  | { op: 'blockPromise' }
  /** Chosen player may only play a promise on their (next) turn. */
  | { op: 'onlyPromise' }
  /** Chosen player does not draw at the end of their (next) turn. */
  | { op: 'noDraw' }
  /** Reverse turn order. */
  | { op: 'reverse' }
  /** Choose another player; their turn is next. */
  | { op: 'chooseNext' }
  /** Draw N cards. */
  | { op: 'draw'; n: number }
  /** Look at top N cards of own deck and reorder them. */
  | { op: 'peekReorder'; n: number }
  /** Search own deck for any card, take it, shuffle deck. */
  | { op: 'tutor' }
  /** Choose a player; repeat the last activity they played (not a promise). */
  | { op: 'repeatLast' }
  /** Choose a player with more voters than you; they must remove N of their voters. */
  | { op: 'forceRemove'; n: number }
  /** Remove 1 voter of your choice from the board. */
  | { op: 'removeVoter' }
  /** Choose a player; discard 1 random card from their hand. */
  | { op: 'discardFromHand' };

export type EffectOp = Effect['op'];

/** Effects that need a target player, and whether the player may target themselves. */
export const TARGET_RULE: Partial<Record<EffectOp, 'any' | 'other' | 'richer'>> = {
  blockPromise: 'any',
  onlyPromise: 'any',
  noDraw: 'any',
  chooseNext: 'other',
  repeatLast: 'any',
  forceRemove: 'richer',
  discardFromHand: 'any',
};

export interface CardDef {
  id: string;
  deck: OrientationId;
  kind: 'promise' | 'activity';
  name: string;
  /** Promise value (1–3), printed top-left. */
  value?: number;
  /** Printed rule text. */
  text: string;
  effects: Effect[];
  image: string;
}

type Special = [name: string, text: string, effect: Effect];

const CONVINCE_1 = 'Presvedč 1 voliča.';
const CONVINCE_2 = 'Presvedč 2 voličov.';

const S = {
  discard: ['', 'Vezmi si ľubovoľnú kartu z tvojho odhadzovacieho balíčka späť do ruky.', { op: 'takeFromDiscard' }],
  block: ['', 'Vyber si ľubovoľného hráča. Tento hráč na svojom ťahu nemôže zahrať kartu sľubu.', { op: 'blockPromise' }],
  only: ['', 'Vyber si ľubovoľného hráča. Tento hráč na svojom ťahu môže zahrať iba kartu sľubu.', { op: 'onlyPromise' }],
  reverse: ['', 'Otoč poradie hry. Nasleduje hráč, ktorý bol na ťahu pred tebou.', { op: 'reverse' }],
  next: ['', 'Vyber si iného hráča. Nasleduje ťah tohto hráča.', { op: 'chooseNext' }],
  draw2: ['', 'Potiahni si 2 karty.', { op: 'draw', n: 2 }],
  peek: ['', 'Pozri si 5 vrchných kariet tvojho balíku a ľubovoľne ich zoraď.', { op: 'peekReorder', n: 5 }],
  repeat: ['', 'Vyber si ľubovoľného hráča. Zopakuj poslednú aktivitu, ktorú zahral (okrem sľubu).', { op: 'repeatLast' }],
  noDraw: ['', 'Vyber si ľubovoľného hráča. Tento hráč na konci svojho ťahu nebude ťahať kartu.', { op: 'noDraw' }],
  force: ['', 'Vyber si hráča, ktorý má viac voličov než ty. Musí si odstrániť 2 voličov.', { op: 'forceRemove', n: 2 }],
  tutor: ['', 'Nájdi si v balíčku ľubovoľnú kartu a vezmi si ju do ruky. Zamiešaj svoj balíček.', { op: 'tutor' }],
  hand: ['', 'Vyber si ľubovoľného hráča. Odhoď 1 ľubovoľnú kartu z jeho ruky.', { op: 'discardFromHand' }],
  remove: ['', 'Odstráň 1 voliča z hracieho plániku podľa tvojho výberu.', { op: 'removeVoter' }],
} satisfies Record<string, Special>;

const sp = (name: string, s: Special): Special => [name, s[1], s[2]];

interface DeckSpec {
  convince: [string, string];
  specials: [Special, Special, Special];
  promises: [string, string, string]; // values 3, 2, 1
}

const DECKS: Record<OrientationId, DeckSpec> = {
  socialisti: {
    convince: ['Kampaň na hodoch', 'Guláš zadarmo'],
    specials: [sp('Spomienkový optimizmus', S.discard), sp('Koniec dvojakým metrom', S.block), sp('Stranícky galavečer', S.reverse)],
    promises: ['Trináste dôchodky', 'Nemocnica v každom meste', 'Granty pre športoviská'],
  },
  kolektivisti: {
    convince: ['Oslavy sviatku práce', 'Podpora od odborárov'],
    specials: [sp('Návšteva fabriky', S.draw2), sp('Štrajk zamestnancov', S.only), sp('Dochádzanie za prácou', S.next)],
    promises: ['Bezplatná vlaková doprava', 'Zvýšenie minimálnej mzdy', 'Podpora lokálneho potravinárstva'],
  },
  centristi: {
    convince: ['Diskusia v rádiu', 'Reklama na internete'],
    specials: [sp('Volebný prieskum', S.peek), sp('Kritika na sociálnej sieti', S.block), sp('Voličský preukaz', S.next)],
    promises: ['Odborná konsolidácia rozpočtu', 'Harmonogram výstavby diaľničnej siete', 'Doklady v telefóne'],
  },
  individualisti: {
    convince: ['Primárky', 'Kampaň v mestách'],
    specials: [sp('Stranícky snem', S.draw2), sp('Investigatívny novinár', S.block), sp('Rokovanie o koalícii', S.next)],
    promises: ['Zavedenie rovnej dane', 'Objednanie k lekárovi za príplatok', 'Nižšie odvody pre malých podnikateľov'],
  },
  kapitalisti: {
    convince: ['Spoločensky zodpovedné podnikanie', 'Silné akciové trhy'],
    specials: [sp('Hackathon', S.discard), sp('Súkromné masmédium', S.only), sp('Kartelová dohoda', S.reverse)],
    promises: ['Zrušenie štátnej zdravotnej poisťovne', 'Súkromné väzenské ústavy', 'Zrušenie dane z obchodu s kryptomenami'],
  },
  nacionalisti: {
    convince: ['Návšteva národného parku', 'Folklórne slávnosti'],
    specials: [sp('Olympijská medaila', S.repeat), sp('Každý brat za svojho brata', S.noDraw), sp('Patriotizmus', S.force)],
    promises: ['Zvýšenie ochrany hraníc', 'Podpora národnej kultúry', 'Vnútroštátne rekreačné poukazy'],
  },
  teokrati: {
    convince: ['Náboženská púť', 'Pochod za život'],
    specials: [sp('Požehnanie', S.tutor), sp('Farárov dohovor', S.hand), sp('Nemanželské dieťa', S.remove)],
    promises: ['Sprísnenie potratovej politiky', 'Daňové úľavy pre manželské páry s deťmi', 'Rekonštrukcia kostolov'],
  },
  umierneni: {
    convince: ['Reklamné predmety', 'Reklama na autobusoch'],
    specials: [sp('Nečakaná udalosť', S.peek), sp('Neplánované výdavky', S.noDraw), sp('Nevolič', S.remove)],
    promises: ['Reforma školského systému', 'Podpora mládežníckych spolkov', 'Prístup rodičov k deťom v nemocnici'],
  },
  humanisti: {
    convince: ['Dúhový Pride', 'Viac žien v politike'],
    specials: [sp('Profil na Tik-Toku', S.tutor), sp('Protest študentov', S.noDraw), sp('Cancel culture', S.remove)],
    promises: ['Odluka štátu a cirkvi', 'Registrované partnerstvá', 'Rušenie poľovných revírov'],
  },
  futuristi: {
    convince: ['Príhovor na konferencii', 'Upratovanie v prírode'],
    specials: [sp('Meme', S.repeat), sp('Klimatický štrajk', S.hand), sp('Diskusia s vedcami', S.force)],
    promises: ['Záväzok ku klimatickej neutralite', 'Legalizácia eutanázie', 'Dotácie pre ekologické technológie'],
  },
};

function buildDeck(o: OrientationId): CardDef[] {
  const d = DECKS[o];
  const img = (n: number) => `/cards/${o}/${n}.webp`;
  const act = (n: number, name: string, text: string, effect: Effect): CardDef => ({
    id: `${o}-${n}`,
    deck: o,
    kind: 'activity',
    name,
    text,
    effects: [effect],
    image: img(n),
  });
  const promise = (n: number, name: string, value: number, voters: number): CardDef => ({
    id: `${o}-${n}`,
    deck: o,
    kind: 'promise',
    name,
    value,
    text: voters ? `Polož túto kartu pred seba. Získaj ${voters === 1 ? '1 voliča' : `${voters} voličov`}.` : 'Polož túto kartu pred seba.',
    effects: voters ? [{ op: 'gainVoters', n: voters }] : [],
    image: img(n),
  });
  return [
    act(1, d.convince[0], CONVINCE_1, { op: 'convince', n: 1 }),
    act(2, d.convince[1], CONVINCE_2, { op: 'convince', n: 2 }),
    ...d.specials.map(([name, text, e], i) => act(3 + i, name, text, e)),
    promise(6, d.promises[0], 3, 2),
    promise(7, d.promises[1], 2, 1),
    promise(8, d.promises[2], 1, 0),
  ];
}

export const CARDS: CardDef[] = (Object.keys(ORIENTATIONS) as OrientationId[]).flatMap(buildDeck);

export const CARD_BY_ID: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function deckCards(o: OrientationId): string[] {
  return CARDS.filter((c) => c.deck === o).map((c) => c.id);
}

export const ORIENTATION_IMAGE = (o: OrientationId) => `/cards/${o}/0.webp`;
