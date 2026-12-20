export interface BaseWordPair {
  hasloGraczy: string;
  hasloImpostora: string;
}

export interface CategoryDefinition {
  id: string;
  nazwa: string;
  hasla: BaseWordPair[];
}

export interface WordPair extends BaseWordPair {
  id: string;
  categoryId: string;
  categoryName: string;
}

export type SpecialRoleId =
  | 'jester'
  | 'survivor'
  | 'paranoid'
  | 'sheriff'
  | 'minion';

export type PlayerRole =
  | 'CITIZEN'
  | 'IMPOSTOR'
  | 'JESTER'
  | 'SURVIVOR'
  | 'PARANOID'
  | 'SHERIFF'
  | 'MINION';

export type RoundWinner = 'CITIZENS' | 'IMPOSTORS' | 'JESTER';

export interface SpecialRoleSetting {
  enabled: boolean;
  chance: number; // 0 to 100
}

export type SpecialRolesConfig = Record<SpecialRoleId, SpecialRoleSetting>;

export type RoleMode = 'classic' | 'recommended' | 'custom';

export interface AssignedPlayer {
  index: number;
  name: string;
  role: PlayerRole;
  word: string;
}

export interface ImpostorGuessDeclaration {
  playerIndex: number;
  playerName: string;
}

export interface VoteEntry {
  voterIndex: number;
  targetIndex: number | null; // null = skip vote
}

export interface RoundState {
  roundNumber: number;
  discussionCycle: number;
  players: AssignedPlayer[];
  impostorIndices: number[];
  impostorsKnowEachOther: boolean;
  showCategory: boolean;
  discussionDurationSeconds: number;
  timerExtensionUsed: boolean;
  revealRoleAfterVote: boolean;
  jesterIndex: number | null;
  survivorIndex: number | null;
  paranoidIndex: number | null;
  sheriffIndex: number | null;
  minionIndex: number | null;
  eliminatedIndices: number[];
  sheriffShotUsed: boolean;
  survivorSurvived: boolean | null;
  minionWon: boolean | null;
  wordPair: WordPair;
  currentPlayerIndex: number;
  winner: RoundWinner | null;
  autoWinner: RoundWinner | null;
  endReason: string | null;
}

export type ScreenState =
  | 'TITLE'
  | 'RULES'
  | 'SETUP'
  | 'PASS_PHONE'
  | 'ROUND_PROMPT'
  | 'DISCUSSION'
  | 'VOTING'
  | 'SUMMARY';
