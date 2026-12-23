'use client';

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { Action } from '@/engine/engine';
import type { LastPlay } from '@/engine/state';

export type Act = (a: Action) => Promise<void>;

/** Set while the tutorial guides the game: it decides what can be clicked and what is shown. */
export interface Guide {
  /** The coach, shown in place of the chat on a computer. */
  panel: React.ReactNode;
  /** Draw of parties: how much is face up. */
  reveal: 0 | 1 | 2 | 3;
  /** The player may act now; otherwise the table is only for looking at. */
  acting: boolean;
  /** Show the game's decision dialogs. */
  dialogs: boolean;
  /** Only this card can be played, only to these cells. */
  card?: string;
  cells?: number[];
  /** Rival's play kept on the table. */
  spot: LastPlay | null;
}
export const GuideContext = createContext<Guide | null>(null);

/** Seconds left on the current deadline (shared with dialogs). */
export const SecsContext = createContext<number | null>(null);

export function useCountdown(deadline: number | null, offset: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  if (deadline === null) return null;
  return Math.max(0, Math.ceil((deadline - (now + offset)) / 1000));
}

export function Timer({ small }: { small?: boolean }) {
  const secs = useContext(SecsContext);
  if (secs === null) return null;
  return (
    <span className={`timer${secs <= 10 ? ' low' : ''}`} style={small ? { fontSize: 18, minWidth: 0 } : undefined}>
      {secs}s
    </span>
  );
}

const NB = '\u00a0';
/**
 * Slovak typography for wrapped text: a one-letter word (v, k, s, z, a, i, o, u) never ends a line,
 * and a number stays on the line of the word next to it ("11 kariet", "ťaháš 1", "6 b.").
 */
export function tie(text: string): string {
  return text
    .replace(/(^|[\s(])([aikosuvzAIKOSUVZ])\s+/g, `$1$2${NB}`)
    .replace(/(\d)\s+(?=\S)/g, `$1${NB}`)
    .replace(/([^\s.!?])\s+(?=\d+[.,:;!?)…]*(\s|$))/g, `$1${NB}`);
}

/** Phones and narrow windows held upright get their own layout: board, hand and players on one screen, the rest in drawers. */
const PHONE_QUERY = '(orientation: portrait) and (max-width: 900px)';
export const PhoneContext = createContext(false);

export function usePhone() {
  return useSyncExternalStore(
    (cb) => {
      const m = window.matchMedia(PHONE_QUERY);
      m.addEventListener('change', cb);
      return () => m.removeEventListener('change', cb);
    },
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
}
