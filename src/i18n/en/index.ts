import { FACES_EN } from '../faces.en';
import type { Dict } from '../text';
import { cardNames } from '../titles';
import { CARDS_EN } from './cards';
import { GAME_EN } from './game';
import { TUTORIAL_EN } from './tutorial';

/** English by the Slovak text. */
export const EN: Dict = { ...cardNames(FACES_EN), ...CARDS_EN, ...GAME_EN, ...TUTORIAL_EN };
