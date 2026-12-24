import { FACES_DE } from '../faces.de';
import type { Dict } from '../text';
import { cardNames } from '../titles';
import { CARDS_DE } from './cards';
import { GAME_DE } from './game';
import { TUTORIAL_DE } from './tutorial';

/** German by the Slovak text. */
export const DE: Dict = { ...cardNames(FACES_DE), ...CARDS_DE, ...GAME_DE, ...TUTORIAL_DE };
