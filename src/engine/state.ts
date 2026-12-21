import type { Combo, GoalCard, OrientationId } from './orientations';

export const TOTAL_VOTERS = 15;
export const FIGURES_PER_PLAYER = 8;
export const HAND_SIZE = 4;
export const YEARS = 4;
export const COALITION_ROUNDS = 2;

export interface Timers {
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
  setupChoice: 30_000,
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

export interface CampaignState {
  current: number; // index into players
  dir: 1 | -1;
  pending: CampaignPending | null;
  /** Player chosen to be next (Dochádzanie za prácou etc.). */
  nextOverride: string | null;
  /** Whether the current player already drew at the end of the turn. */
  drawn: boolean;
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

export type GovStep = 'committees' | 'briefing' | 'caucus' | 'voting';

export interface GovState {
  year: number;
  step: GovStep;
  promises: Record<string, PromiseState>;
  opp: Record<string, { card: OppCard; count: number } | undefined>;
  requests: StaffRequest[];
  ready: string[];
  /** Briefing: revealed cards and players that may still remove a poslanec. */
  revealed: Record<string, { card: OppCard; count: number }> | null;
  pendingRemovals: string[];
  agenda: string[];
  voteIdx: number;
  votes: Record<string, boolean>;
}

export type Phase = 'setup' | 'campaign' | 'coalition' | 'government' | 'ended';

export interface LogEntry {
  at: number;
  msg: string;
}

export interface GameState {
  phase: Phase;
  rng: number;
  timers: Timers;
  players: PlayerState[];
  /** Board cells: owner player id or null. */
  board: (string | null)[];
  deadline: number | null;
  campaign: CampaignState | null;
  coalition: CoalitionState | null;
  gov: GovState | null;
  winners: string[];
  seq: number;
  log: LogEntry[];
}
