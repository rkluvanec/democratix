// Per-player view: hides hidden information (hands, decks, face-down cards, votes).

import type { GameState, OppCard, PlayerState } from './state';

export type PublicPlayer = Omit<PlayerState, 'deck' | 'hand' | 'discard'> & {
  deckCount: number;
  handCount: number;
  discardCount: number;
  hand?: string[];
};

export interface PlayerView extends Omit<GameState, 'players' | 'rng' | 'gov'> {
  me: string | null;
  players: PublicPlayer[];
  gov:
    | (Omit<NonNullable<GameState['gov']>, 'opp' | 'votes'> & {
        /** Face-down: everybody sees count, only owner sees card. */
        opp: Record<string, { card: OppCard | null; count: number }>;
        /** Who already voted (value hidden until resolved). */
        voted: string[];
      })
    | null;
}

export function viewFor(s: GameState, me: string | null): PlayerView {
  const { rng: _rng, gov, players, ...rest } = s;
  return {
    ...rest,
    me,
    players: players.map(({ deck, hand, discard, ...p }) => ({
      ...p,
      deckCount: deck.length,
      handCount: hand.length,
      discardCount: discard.length,
      ...(p.id === me ? { hand: hand.slice() } : {}),
    })),
    gov: gov
      ? (() => {
          const { opp, votes, ...g } = gov;
          return {
            ...g,
            opp: Object.fromEntries(
              Object.entries(opp)
                .filter(([, o]) => o)
                .map(([pid, o]) => [pid, { card: pid === me ? o!.card : null, count: o!.count }]),
            ),
            voted: Object.keys(votes),
          };
        })()
      : null,
  };
}
