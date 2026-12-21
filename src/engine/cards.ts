// Card definitions. Each printed card gets an internal effect description here.
// PLACEHOLDER deck below until the real cards arrive.

import type { OrientationId } from './orientations';
import { ORIENTATIONS } from './orientations';

export type Effect =
  /** Place N own voters on free cells of own spectrum. */
  | { op: 'gainVoters'; n: number }
  /** Replace N other players' voters on cells inside own spectrum. */
  | { op: 'convince'; n: number };

export interface CardDef {
  id: string;
  deck: OrientationId;
  kind: 'promise' | 'activity';
  name: string;
  /** Promise value (1–3), printed top-left. */
  value?: number;
  /** Printed rule text (shown to player). */
  text: string;
  effects: Effect[];
  /** Image path under /public/cards. */
  image?: string;
}

function placeholderDeck(o: OrientationId): CardDef[] {
  const n = ORIENTATIONS[o].name;
  const cards: CardDef[] = [];
  for (let i = 1; i <= 3; i++) {
    cards.push({
      id: `${o}-sl-${i}`,
      deck: o,
      kind: 'promise',
      name: `${n} sľub ${i}`,
      value: i,
      text: i === 3 ? 'Polož túto kartu pred seba. Získaj 2 voličov.' : 'Polož túto kartu pred seba. Získaj 1 voliča.',
      effects: [{ op: 'gainVoters', n: i === 3 ? 2 : 1 }],
    });
  }
  for (let i = 1; i <= 3; i++) {
    cards.push({
      id: `${o}-ak-${i}`,
      deck: o,
      kind: 'activity',
      name: `${n} aktivita ${i}`,
      text: 'Presvedč 1 voliča.',
      effects: [{ op: 'convince', n: 1 }],
    });
  }
  return cards;
}

export const CARDS: CardDef[] = (Object.keys(ORIENTATIONS) as OrientationId[]).flatMap(placeholderDeck);

export const CARD_BY_ID: Record<string, CardDef> = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export function deckCards(o: OrientationId, cards: CardDef[] = CARDS): string[] {
  return cards.filter((c) => c.deck === o).map((c) => c.id);
}
