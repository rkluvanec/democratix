import { CS } from './cs';
import { DE } from './de';
import { EN } from './en';
import { namesIn } from './people';
import type { Dict, Lang } from './text';

/** Slovak has no dictionary: its texts are the keys. */
export const DICT: Record<Lang, Dict | null> = {
  sk: null,
  cs: { ...CS, ...namesIn('cs') },
  en: { ...EN, ...namesIn('en') },
  de: { ...DE, ...namesIn('de') },
};
