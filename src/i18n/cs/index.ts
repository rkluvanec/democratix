import { FACES_CS } from '../faces.cs';
import type { Dict } from '../text';
import { cardNames } from '../titles';
import { CARDS_CS } from './cards';
import { GAME_CS } from './game';
import { TUTORIAL_CS } from './tutorial';

/** Czech by the Slovak text. */
export const CS: Dict = { ...cardNames(FACES_CS), ...CARDS_CS, ...GAME_CS, ...TUTORIAL_CS };
