import { CARDS } from '@/engine/cards';
import type { OrientationId } from '@/engine/orientations';
import type { FaceTexts } from './faces';
import type { Dict } from './text';

type Eight = [string, string, string, string, string, string, string, string];

/** Card id -> title, from the titles of the cards 1–8 of each deck. */
export const byCard = (decks: Record<OrientationId, Eight>): FaceTexts['titles'] =>
  Object.fromEntries(Object.entries(decks).flatMap(([deck, names]) => names.map((name, i) => [`${deck}-${i + 1}`, name])));

/** Card names for texts by the Slovak name; a word divided on the card ("Olympia-|medaille") is whole again. */
export const cardNames = ({ titles }: FaceTexts): Dict =>
  Object.fromEntries(CARDS.map((c) => [c.name, titles[c.id]!.replace(/-\|(?=\p{Ll})/gu, '').replaceAll('|', ' ')]));
