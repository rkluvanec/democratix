// Per-player view: hides hidden information (hands, decks, face-down cards, votes).

import type { GameState, OppCard, PlayerState } from './state';

export type PublicPlayer = Omit<PlayerState, 'deck' | 'hand' | 'discard'> & {
  deckCount: number;
  handCount: number;
  discardCount: number;
  /** Only for the viewing player. */
  hand?: string[];
  discard?: string[];
  /** Only for the viewing player while picking from their deck. */
  deck?: string[];
};

export interface PlayerView extends Omit<GameState, 'players' | 'rng' | 'gov' | 'campaign'> {
  campaign: GameState['campaign'];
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
  const { rng: _rng, gov, players, campaign, ...rest } = s;
  const pend = campaign?.pending;
  return {
    ...rest,
    me,
    campaign: campaign
      ? {
          ...campaign,
          pending:
            pend && pend.type === 'reorder' && pend.player !== me ? { ...pend, cards: pend.cards.map(() => '?') } : pend ?? null,
        }
      : null,
    players: players.map(({ deck, hand, discard, ...p }) => ({
      ...p,
      deckCount: deck.length,
      handCount: hand.length,
      discardCount: discard.length,
      ...(p.id === me ? { hand: hand.slice(), discard: discard.slice() } : {}),
      ...(p.id === me && pend?.type === 'tutor' && pend.player === me ? { deck: deck.slice().sort() } : {}),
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
