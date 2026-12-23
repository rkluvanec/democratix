import { CARDS } from '@/engine/cards';
import { FACES_EN } from '../faces.en';
import type { Dict } from '../text';
import { CARDS_EN } from './cards';
import { GAME_EN } from './game';
import { TUTORIAL_EN } from './tutorial';

const CARD_NAMES: Dict = Object.fromEntries(CARDS.map((c) => [c.name, FACES_EN.titles[c.id]!.replaceAll('|', ' ')]));

/** English by the Slovak text. */
export const EN: Dict = { ...CARD_NAMES, ...CARDS_EN, ...GAME_EN, ...TUTORIAL_EN };
