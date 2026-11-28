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

export type PlayerRole = 'CITIZEN' | 'IMPOSTOR' | 'JESTER';

export type RoundWinner = 'CITIZENS' | 'IMPOSTORS' | 'JESTER';

export interface AssignedPlayer {
  index: number;
  name: string;
  role: PlayerRole;
  word: string;
}

export interface RoundState {
  roundNumber: number;
  players: AssignedPlayer[];
  impostorIndices: number[];
  jesterIndex: number | null;
  wordPair: WordPair;
  currentPlayerIndex: number;
  winner: RoundWinner | null;
}

export type ScreenState =
  | 'TITLE'
  | 'RULES'
  | 'SETUP'
  | 'PASS_PHONE'
  | 'DISCUSSION'
  | 'SUMMARY';
