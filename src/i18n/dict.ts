import { CS } from './cs';
import { DE } from './de';
import { EN } from './en';
import type { Dict, Lang } from './text';

/** Slovak has no dictionary: its texts are the keys. */
export const DICT: Record<Lang, Dict | null> = { sk: null, cs: CS, en: EN, de: DE };
