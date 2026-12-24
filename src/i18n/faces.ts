// Texts printed on the cards, for the languages whose cards are composed from a picture without text.
// Slovak cards are the original pictures; only a misprint on one of them is composed the same way.

import type { Dir } from '@/engine/orientations';
import { FACES_CS } from './faces.cs';
import { FACES_DE } from './faces.de';
import { FACES_EN } from './faces.en';
import type { Lang } from './text';

type Side = Exclude<Dir, 'CE' | 'US'>;

/** Marks in longer texts: <b> bold, <i> italic, <y> and <r> coloured like on the original cards; `|` starts a new paragraph. */
export interface FaceTexts {
  /** Card id -> title, `|` = new line. */
  titles: Record<string, string>;
  activity: string;
  promise: string;
  opposition: { label: string } & Record<'kritika' | 'antikampan', { title: string; text: string }>;
  yes: string;
  no: string;
  helper: { title: string; text: string[][] };
  board: Record<Side, [string, string]>;
  goal: {
    seats: string;
    own: string;
    /** `{dirs}` = directions of promises, joined by `or`. */
    gain: string;
    lose: string;
    or: string;
    dirs: Record<Dir, string>;
    axes: Record<Side, string>;
  };
  /** Opening and closing quotation mark. */
  quotes: string;
  /** By the party's combination of directions. */
  people: Record<string, { name: string; post: string; quote: string }>;
}

export const FACES: Partial<Record<Lang, FaceTexts>> = { cs: FACES_CS, en: FACES_EN, de: FACES_DE };

/** Slovak cards with a misprint in the picture ("PŔACE"), composed from the right text. */
export const SK_FIXED: Partial<FaceTexts> = { titles: { 'kolektivisti-1': 'Oslavy sviatku|práce' }, activity: 'Aktivita', promise: 'Sľub' };
