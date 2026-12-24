import type { Msg, Text } from '@/i18n/text';
import type { Combo, GoalCard, OrientationId } from './orientations';

export const TOTAL_VOTERS = 15;
export const FIGURES_PER_PLAYER = 8;
export const HAND_SIZE = 4;
export const YEARS = 4;
export const COALITION_ROUNDS = 2;
/** How long the revealed press briefing stays on screen before the caucus. */
export const BRIEFING_REVEAL_MS = 10_000;
/** How long the result of a parliament vote (who voted how, who got what) stays up before the game goes on. */
export const VOTE_REVEAL_MS = 8_000;

export interface Timers {
  /** The draw of parties: seeing who is who and (3 players) picking the third deck. */
  setupChoice: number;
  campaignTurn: number;
  coalitionPropose: number;
  coalitionVote: number;
  committees: number;
  briefing: number;
  caucus: number;
  vote: number;
}

export const DEFAULT_TIMERS: Timers = {
  setupChoice: 60_000,
  campaignTurn: 60_000,
  coalitionPropose: 60_000,
  coalitionVote: 30_000,
  committees: 120_000,
  briefing: 30_000,
  caucus: 60_000,
  vote: 10_000,
};

export type Role = 'coalition' | 'opposition';
export type OppCard = 'kritika' | 'antikampan';

export interface PlayerState {
  id: string;
  name: string;
  econ: OrientationId;
  social: OrientationId;
  /** 3-player game: third orientation (and its deck). */
  extra: OrientationId | null;
  /** 3-player game: options the player may still choose from. */
  extraOptions: OrientationId[];
  combo: Combo;
  goal: GoalCard;
  deck: string[];
  hand: string[];
  discard: string[];
  /** Promise cards laid out in front of the player. */
  promises: string[];
  /** Voter figures not on the board. */
  supply: number;
  seats: number;
  points: number;
  eliminated: boolean;
  role: Role | null;
  premier: boolean;
  /** Campaign restrictions applying to this player's next turn. */
  restrict: { noPromise: boolean; onlyPromise: boolean; noDraw: boolean };
  /** Last activity card this player played (effective card for repeats). */
  lastActivity: string | null;
}

export type CampaignPending =
  /** Current player places an automatic voter (after all promises are played). */
  | { type: 'autoVoter'; player: string }
  /** Player reorders the top cards of their deck (hidden from others). */
  | { type: 'reorder'; player: string; cards: string[] }
  /** Player picks any card from their deck (deck shown to them only). */
  | { type: 'tutor'; player: string }
  /** Target must remove `count` of their own voters. */
  | { type: 'removeOwn'; player: string; count: number };

/** The last card played or discarded in the campaign, shown to everybody. */
export interface LastPlay {
  /** Grows with every play (UI uses it to notice a new one). */
  id: number;
  player: string;
  /** Null when the card was discarded face down. */
  cardId: string | null;
  kind: 'play' | 'discard' | 'timeout';
  /** Targeted player, if any. */
  target?: string;
  /** Activity card that was repeated (Opakovanie…). */
  repeated?: string;
  /** Board cells changed by the play and its follow-ups. */
  cells: number[];
  /** What happened (log lines after the play itself). */
  result: Text[];
  /** Time of the play (same as its log lines), to merge plays into the game log. */
  at?: number;
}

export interface CampaignState {
  current: number; // index into players
  dir: 1 | -1;
  pending: CampaignPending | null;
  /** Player chosen to be next (Dochádzanie za prácou etc.). */
  nextOverride: string | null;
  /** Whether the current player already drew at the end of the turn. */
  drawn: boolean;
  /** Last few plays, oldest first (so clients can replay what they missed). */
  plays?: LastPlay[];
}

export interface CoalitionProposal {
  by: string;
  members: string[];
  premier: string;
  votes: Record<string, boolean>;
}

export interface CoalitionState {
  order: string[]; // election ranking
  round: number; // 1..COALITION_ROUNDS
  idx: number; // proposer index in order
  proposal: CoalitionProposal | null;
}

export interface PromiseState {
  cardId: string;
  owner: string;
  staff: Record<string, number>;
  /** Staff snapshot at the start of the year (max +1 per player per year). */
  yearStart: Record<string, number>;
  done: boolean;
}

export interface StaffRequest {
  id: string;
  from: string;
  cardId: string;
}

/** result = the outcome of the vote on agenda[voteIdx] is shown; then the next vote or the next year. */
export type GovStep = 'committees' | 'briefing' | 'caucus' | 'voting' | 'result';

export interface GovState {
  year: number;
  step: GovStep;
  promises: Record<string, PromiseState>;
  opp: Record<string, { card: OppCard; count: number } | undefined>;
  requests: StaffRequest[];
  /** Requests the owner refused this year: the same player may not ask for the same promise again. */
  rejected?: { from: string; cardId: string }[];
  ready: string[];
  /** Briefing: revealed cards and players that may still remove a poslanec. */
  revealed: Record<string, { card: OppCard; count: number }> | null;
  pendingRemovals: string[];
  agenda: string[];
  voteIdx: number;
  votes: Record<string, boolean>;
  /** Result of the last resolved vote (votes are public once revealed). */
  lastVote?: VoteOutcome | null;
  /** Outcome of this year's press briefing (shown while revealed and afterwards). */
  briefing?: BriefingResult | null;
}

export interface VoteOutcome {
  cardId: string;
  owner: string;
  passed: boolean;
  yesSeats: number;
  /** Players missing here did not vote in time (counts as no). */
  votes: Record<string, boolean>;
  /** Seats needed to pass. (The fields below are missing in games saved before they existed.) */
  need?: number;
  /** Points each player got or lost; players without a change are left out. */
  points?: Record<string, number>;
  /** The owner's own poslanci on the promise (owner's points = value × this). */
  ownStaff?: number;
}

export interface BriefingResult {
  year: number;
  /** Points each opposition player got from their card. */
  points: Record<string, number>;
  /** Poslanci removed by critics; blocked = the promise lost its majority for the vote. */
  removals: { by: string; target: string; cardId: string; blocked: boolean }[];
}

/** The draw of parties before the campaign: everybody sees who is who until all players are ready. */
export interface SetupState {
  ready: string[];
  /** When the parties were drawn (clients that come later skip the animation). */
  at: number;
}

export type Phase = 'setup' | 'campaign' | 'coalition' | 'government' | 'ended';

export interface LogEntry {
  at: number;
  /** Slovak wording (all that games saved before the translations have). */
  msg: string;
  /** The same with its values apart, for other languages; missing when `msg` has none. */
  text?: Msg;
}

export interface GameState {
  phase: Phase;
  rng: number;
  timers: Timers;
  players: PlayerState[];
  /** Board cells: owner player id or null. */
  board: (string | null)[];
  deadline: number | null;
  /** Missing in games saved before the draw step existed. */
  setup?: SetupState | null;
  campaign: CampaignState | null;
  coalition: CoalitionState | null;
  gov: GovState | null;
  winners: string[];
  seq: number;
  log: LogEntry[];
}
