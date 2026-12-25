import type {
  AssignedPlayer,
  CategoryDefinition,
  ImpostorGuessDeclaration,
  PlayerRole,
  RoleMode,
  RoundState,
  RoundWinner,
  SpecialRoleId,
  SpecialRolesConfig,
  VoteEntry,
  WordPair,
} from './types';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const MIN_IMPOSTORS_FOR_MINION = 2;
export const POINTS_IMPOSTOR_WIN = 100;
export const POINTS_CITIZEN_WIN = 50;
export const POINTS_JESTER_WIN = 50;
export const POINTS_SURVIVOR_WIN = 50;
export const POINTS_SHERIFF_WIN = 50;
export const POINTS_PARANOID_WIN = 100;
export const POINTS_MINION_WIN = 100;
export const MIN_DISCUSSION_MINUTES = 1;
export const MAX_DISCUSSION_MINUTES = 30;
export const DEFAULT_DISCUSSION_MINUTES = 3;
export const DISCUSSION_DURATION_PRESETS_MIN = [1, 2, 3, 5, 7] as const;
export const TIMER_EXTEND_SECONDS = 30;

export const SPECIAL_ROLE_ORDER: readonly SpecialRoleId[] = [
  'jester',
  'survivor',
  'paranoid',
  'sheriff',
  'minion',
] as const;

export const DEFAULT_SPECIAL_ROLES_CONFIG: SpecialRolesConfig = {
  jester: { enabled: false, chance: 100 },
  survivor: { enabled: false, chance: 100 },
  paranoid: { enabled: false, chance: 100 },
  sheriff: { enabled: false, chance: 100 },
  minion: { enabled: false, chance: 100 },
};

export const STORAGE_KEYS = {
  selectedCategories: 'impostor_tajne_haslo_categories_v1',
  usedPairIds: 'impostor_tajne_haslo_used_pairs_v1',
  usedCategoryIds: 'impostor_tajne_haslo_used_categories_v1',
  lastPairId: 'impostor_tajne_haslo_last_pair_v1',
  lastCategoryId: 'impostor_tajne_haslo_last_category_v1',
  recentWordKeys: 'impostor_tajne_haslo_recent_words_v1',
  playerNames: 'impostor_tajne_haslo_player_names_v1',
  playerCount: 'impostor_tajne_haslo_player_count_v1',
  impostorCount: 'impostor_tajne_haslo_impostor_count_v1',
  impostorsKnowEachOther: 'impostor_tajne_haslo_impostors_know_v1',
  showCategory: 'impostor_tajne_haslo_show_category_v1',
  discussionMinutes: 'impostor_tajne_haslo_discussion_minutes_v1',
  revealRoleAfterVote: 'impostor_tajne_haslo_reveal_role_after_vote_v1',
  jesterEnabled: 'impostor_tajne_haslo_jester_enabled_v1',
  survivorEnabled: 'impostor_tajne_haslo_survivor_enabled_v1',
  specialRolesConfig: 'impostor_tajne_haslo_special_roles_v2',
  roleMode: 'impostor_tajne_haslo_role_mode_v1',
  hasSavedCustomRoles: 'impostor_tajne_haslo_has_custom_roles_v1',
  playerScores: 'impostor_tajne_haslo_player_scores_v1',
  muted: 'impostor_tajne_haslo_muted_v1',
} as const;

const MAX_RECENT_WORD_KEYS = 40;

export function cryptoRandom(): number {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const buffer = new Uint32Array(1);
    globalThis.crypto.getRandomValues(buffer);
    return buffer[0] / 0x100000000;
  }
  return Math.random();
}

export function normalizeWordKey(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const UINT32_RANGE = 0x100000000; // 2^32

/**
 * Cryptographically uniform integer in [0, max - 1] using rejection sampling
 * to eliminate modulo bias. Falls back to Math.random only if crypto is unavailable.
 */
export function randomInt(max: number): number {
  const safeMax = Math.floor(max);
  if (!Number.isFinite(safeMax) || safeMax <= 1) {
    return 0;
  }
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const limit = UINT32_RANGE - (UINT32_RANGE % safeMax);
    const buffer = new Uint32Array(1);
    let value: number;
    do {
      globalThis.crypto.getRandomValues(buffer);
      value = buffer[0];
    } while (value >= limit);
    return value % safeMax;
  }
  return Math.floor(Math.random() * safeMax);
}

/**
 * Unbiased Fisher-Yates shuffle returning a new array (never mutates input).
 * Uses rejection-sampled crypto randomInt(i + 1) by default.
 */
export function fisherYatesShuffle<T>(
  items: readonly T[],
  rng?: () => number
): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = rng
      ? Math.floor(safeRandomUnit(rng) * (i + 1))
      : randomInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function clampRoleChance(chance: number): number {
  if (!Number.isFinite(chance)) return 100;
  return Math.max(0, Math.min(100, Math.round(chance)));
}

export function canEnableMinion(impostorCount: number): boolean {
  return Math.round(impostorCount) >= MIN_IMPOSTORS_FOR_MINION;
}

/**
 * Checks whether a target player lets the Sheriff survive the shot.
 * Per rules:
 * - IMPOSTOR or PARANOID: valid hit (only target eliminated, Sheriff stays alive, shot used).
 * - JESTER: only Jester eliminated without triggering Jester win (Sheriff stays alive, shot used).
 * - CITIZEN, SURVIVOR, MINION: miss (both target and Sheriff eliminated).
 */
export function isSheriffValidTarget(role: PlayerRole): boolean {
  return role === 'IMPOSTOR' || role === 'PARANOID' || role === 'JESTER';
}

export function isImpostorFactionForScoring(role: PlayerRole): boolean {
  return role === 'IMPOSTOR' || role === 'PARANOID' || role === 'MINION';
}

export function isCitizenFactionForScoring(role: PlayerRole): boolean {
  return role === 'CITIZEN' || role === 'SHERIFF';
}

export function getRoleLabel(role: PlayerRole): string {
  switch (role) {
    case 'IMPOSTOR':
      return 'Impostor';
    case 'PARANOID':
      return 'Paranoik';
    case 'MINION':
      return 'Minion';
    case 'SHERIFF':
      return 'Szeryf';
    case 'JESTER':
      return 'Błazen';
    case 'SURVIVOR':
      return 'Survivor';
    default:
      return 'Obywatel';
  }
}

export function getRoleInstrumentalLabel(role: PlayerRole): string {
  switch (role) {
    case 'IMPOSTOR':
      return 'Impostorem';
    case 'PARANOID':
      return 'Paranoikiem';
    case 'MINION':
      return 'Minionem';
    case 'SHERIFF':
      return 'Szeryfem';
    case 'JESTER':
      return 'Błaznem (Jester)';
    case 'SURVIVOR':
      return 'Survivorem';
    default:
      return 'Obywatelem';
  }
}

export function clampDiscussionMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) return DEFAULT_DISCUSSION_MINUTES;
  return Math.max(
    MIN_DISCUSSION_MINUTES,
    Math.min(MAX_DISCUSSION_MINUTES, Math.round(minutes))
  );
}

export function formatTimerMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function resolveImpostorGuessMiss(params: {
  players: readonly AssignedPlayer[];
  eliminatedIndices: readonly number[];
  guesserIndex: number;
}): {
  nextEliminated: number[];
  winner: RoundWinner | null;
} {
  const { players, eliminatedIndices, guesserIndex } = params;
  const nextSet = new Set(eliminatedIndices);
  nextSet.add(guesserIndex);
  const nextEliminated = Array.from(nextSet).sort((a, b) => a - b);
  const eliminatedSet = new Set(nextEliminated);
  const remainingThreats = players.filter(
    (p) => !eliminatedSet.has(p.index) && isAliveImpostorThreat(p.role)
  );
  return {
    nextEliminated,
    winner: remainingThreats.length === 0 ? 'CITIZENS' : null,
  };
}

export function isAliveImpostorThreat(role: PlayerRole): boolean {
  return role === 'IMPOSTOR' || role === 'PARANOID';
}

export function checkPostEliminationWinner(
  players: readonly AssignedPlayer[],
  eliminatedIndices: readonly number[]
): RoundWinner | null {
  const eliminatedSet = new Set(eliminatedIndices);
  const alivePlayers = players.filter((p) => !eliminatedSet.has(p.index));
  const aliveThreats = alivePlayers.filter((p) =>
    isAliveImpostorThreat(p.role)
  );
  if (aliveThreats.length === 0) {
    return 'CITIZENS';
  }
  const aliveOthers = alivePlayers.length - aliveThreats.length;
  if (aliveThreats.length >= aliveOthers) {
    return 'IMPOSTORS';
  }
  return null;
}

export function tallySecretVotes(votes: readonly VoteEntry[]): {
  counts: Record<number, number>;
  totalValidVotes: number;
  skippedCount: number;
  maxVotes: number;
  leaderIndices: number[];
} {
  const counts: Record<number, number> = {};
  let totalValidVotes = 0;
  let skippedCount = 0;

  for (const vote of votes) {
    if (vote.targetIndex === null) {
      skippedCount += 1;
      continue;
    }
    counts[vote.targetIndex] = (counts[vote.targetIndex] ?? 0) + 1;
    totalValidVotes += 1;
  }

  let maxVotes = 0;
  for (const val of Object.values(counts)) {
    if (val > maxVotes) maxVotes = val;
  }

  const leaderIndices =
    maxVotes > 0
      ? Object.entries(counts)
          .filter(([, count]) => count === maxVotes)
          .map(([idxStr]) => Number(idxStr))
          .sort((a, b) => a - b)
      : [];

  return {
    counts,
    totalValidVotes,
    skippedCount,
    maxVotes,
    leaderIndices,
  };
}

export type VotingResolutionOutcome =
  | {
      kind: 'GUESS_PENDING';
      declarations: ImpostorGuessDeclaration[];
    }
  | {
      kind: 'POST_MISS_RESULT';
      missedGuesserIndices: number[];
      nextEliminated: number[];
      winner: RoundWinner | null;
      votedSameMissed: boolean;
      counts: Record<number, number>;
      skippedCount: number;
    }
  | {
      kind: 'NO_VOTES';
      skippedCount: number;
    }
  | {
      kind: 'CONTINUE_WIN';
      skippedCount: number;
      maxVotes: number;
      counts: Record<number, number>;
    }
  | {
      kind: 'CONTINUE_TIE';
      tiedIndices: number[];
      skippedCount: number;
      maxVotes: number;
      counts: Record<number, number>;
    }
  | {
      kind: 'TIE';
      tiedIndices: number[];
      maxVotes: number;
      counts: Record<number, number>;
      skippedCount: number;
    }
  | {
      kind: 'RUNOFF_TIE';
      tiedIndices: number[];
      maxVotes: number;
      counts: Record<number, number>;
      skippedCount: number;
    }
  | {
      kind: 'JESTER_WIN';
      winner: 'JESTER';
      eliminatedPlayer: AssignedPlayer;
      nextEliminated: number[];
      counts: Record<number, number>;
      skippedCount: number;
    }
  | {
      kind: 'SHERIFF_PROMPT';
      sheriffPlayer: AssignedPlayer;
      counts: Record<number, number>;
      skippedCount: number;
    }
  | {
      kind: 'ELIMINATION';
      eliminatedPlayer: AssignedPlayer;
      nextEliminated: number[];
      winner: RoundWinner | null;
      counts: Record<number, number>;
      skippedCount: number;
    };

export function resolveVotingRound(params: {
  players: readonly AssignedPlayer[];
  eliminatedIndices: readonly number[];
  sheriffShotUsed: boolean;
  votes: readonly VoteEntry[];
  guessDeclarations: readonly ImpostorGuessDeclaration[];
  missedGuesserIndices?: readonly number[];
  isRunoff?: boolean;
}): VotingResolutionOutcome {
  const {
    players,
    eliminatedIndices,
    sheriffShotUsed,
    votes,
    guessDeclarations,
    missedGuesserIndices = [],
    isRunoff = false,
  } = params;

  // 1. Check true Impostor word guess declarations first (Paranoid can NEVER declare a guess)
  const validGuessDeclarations = guessDeclarations.filter(
    (d) => players[d.playerIndex]?.role === 'IMPOSTOR'
  );
  if (validGuessDeclarations.length > 0) {
    return {
      kind: 'GUESS_PENDING',
      declarations: [...validGuessDeclarations],
    };
  }

  // Merge any Impostors who just missed their declared word guess in this round
  const baseElimSet = new Set(eliminatedIndices);
  const missedSet = new Set(missedGuesserIndices);
  for (const idx of missedGuesserIndices) {
    baseElimSet.add(idx);
  }
  const baseEliminated = Array.from(baseElimSet).sort((a, b) => a - b);
  const hasMissed = missedGuesserIndices.length > 0;
  const postMissWinner = hasMissed
    ? checkPostEliminationWinner(players, baseEliminated)
    : null;

  // 2. Standard secret vote resolution ("Gramy dalej" / null is a full-fledged vote option)
  const tally = tallySecretVotes(votes);

  const makePostMissResult = (votedSameMissed: boolean): VotingResolutionOutcome => ({
    kind: 'POST_MISS_RESULT',
    missedGuesserIndices: [...missedGuesserIndices].sort((a, b) => a - b),
    nextEliminated: baseEliminated,
    winner: postMissWinner,
    votedSameMissed,
    counts: tally.counts,
    skippedCount: tally.skippedCount,
  });

  // Edge case: zero votes recorded at all
  if (tally.totalValidVotes === 0 && tally.skippedCount === 0) {
    if (hasMissed) return makePostMissResult(false);
    return { kind: 'NO_VOTES', skippedCount: 0 };
  }

  // "Gramy dalej" strictly beats every player (including unanimous "Gramy dalej")
  if (tally.skippedCount > tally.maxVotes) {
    if (postMissWinner === 'CITIZENS') return makePostMissResult(false);
    return {
      kind: 'CONTINUE_WIN',
      skippedCount: tally.skippedCount,
      maxVotes: tally.maxVotes,
      counts: tally.counts,
    };
  }

  // Tie between "Gramy dalej" and one or more players -> "Gramy dalej" has priority
  if (tally.skippedCount > 0 && tally.skippedCount === tally.maxVotes) {
    if (postMissWinner === 'CITIZENS') return makePostMissResult(false);
    return {
      kind: 'CONTINUE_TIE',
      tiedIndices: tally.leaderIndices,
      skippedCount: tally.skippedCount,
      maxVotes: tally.maxVotes,
      counts: tally.counts,
    };
  }

  if (tally.leaderIndices.length === 0) {
    if (hasMissed) return makePostMissResult(false);
    return { kind: 'NO_VOTES', skippedCount: tally.skippedCount };
  }

  if (tally.leaderIndices.length > 1) {
    // If a missed Impostor was part of the tie, only still-living tied players count for a runoff
    const livingTied = hasMissed
      ? tally.leaderIndices.filter((idx) => !baseElimSet.has(idx))
      : tally.leaderIndices;

    if (postMissWinner === 'CITIZENS') {
      return makePostMissResult(livingTied.length < tally.leaderIndices.length);
    }
    if (hasMissed && livingTied.length < 2) {
      return makePostMissResult(true);
    }
    return {
      kind: isRunoff ? 'RUNOFF_TIE' : 'TIE',
      tiedIndices: livingTied,
      maxVotes: tally.maxVotes,
      counts: tally.counts,
      skippedCount: tally.skippedCount,
    };
  }

  const targetIndex = tally.leaderIndices[0];

  // Voters selected the exact Impostor who already missed and was eliminated
  if (missedSet.has(targetIndex)) {
    return makePostMissResult(true);
  }

  const eliminatedPlayer = players[targetIndex];
  const nextSet = new Set(baseEliminated);
  nextSet.add(targetIndex);
  const nextEliminated = Array.from(nextSet).sort((a, b) => a - b);

  if (eliminatedPlayer.role === 'JESTER') {
    return {
      kind: 'JESTER_WIN',
      winner: 'JESTER',
      eliminatedPlayer,
      nextEliminated,
      counts: tally.counts,
      skippedCount: tally.skippedCount,
    };
  }

  // If the missed Impostor was the last living threat (Impostor/Paranoid), Citizens already won —
  // do NOT trigger Sheriff's shot or eliminate another non-Jester player.
  if (postMissWinner === 'CITIZENS') {
    return makePostMissResult(false);
  }

  if (eliminatedPlayer.role === 'SHERIFF' && !sheriffShotUsed) {
    return {
      kind: 'SHERIFF_PROMPT',
      sheriffPlayer: eliminatedPlayer,
      counts: tally.counts,
      skippedCount: tally.skippedCount,
    };
  }

  const winner = checkPostEliminationWinner(players, nextEliminated);
  return {
    kind: 'ELIMINATION',
    eliminatedPlayer,
    nextEliminated,
    winner,
    counts: tally.counts,
    skippedCount: tally.skippedCount,
  };
}

export function getPointsDeltaForPlayer(
  role: PlayerRole,
  winner: RoundWinner | null,
  survivorSurvived: boolean | null,
  minionWon: boolean | null = null
): number {
  if (!winner) return 0;
  if (role === 'SURVIVOR') {
    return survivorSurvived ? POINTS_SURVIVOR_WIN : 0;
  }
  if (role === 'MINION') {
    if (winner !== 'IMPOSTORS') return 0;
    return (minionWon ?? true) ? POINTS_MINION_WIN : 0;
  }
  if (winner === 'IMPOSTORS' && isImpostorFactionForScoring(role)) {
    return POINTS_IMPOSTOR_WIN;
  }
  if (winner === 'CITIZENS' && isCitizenFactionForScoring(role)) {
    return POINTS_CITIZEN_WIN;
  }
  if (winner === 'JESTER' && role === 'JESTER') {
    return POINTS_JESTER_WIN;
  }
  return 0;
}

export type SheriffShotHitKind = 'IMPOSTOR_TEAM' | 'JESTER' | 'MISS';

export function resolveSheriffShot(
  sheriffIndex: number,
  targetIndex: number,
  players: readonly AssignedPlayer[],
  currentEliminated: readonly number[]
): {
  hit: boolean;
  hitKind: SheriffShotHitKind;
  nextEliminated: number[];
} {
  const target = players[targetIndex];
  if (!target || targetIndex === sheriffIndex) {
    return { hit: false, hitKind: 'MISS', nextEliminated: [...currentEliminated] };
  }
  const hitKind: SheriffShotHitKind =
    target.role === 'IMPOSTOR' || target.role === 'PARANOID'
      ? 'IMPOSTOR_TEAM'
      : target.role === 'JESTER'
      ? 'JESTER'
      : 'MISS';
  const hit = hitKind !== 'MISS';
  const nextSet = new Set(currentEliminated);
  nextSet.add(targetIndex);
  if (!hit) {
    nextSet.add(sheriffIndex);
  }
  return {
    hit,
    hitKind,
    nextEliminated: Array.from(nextSet).sort((a, b) => a - b),
  };
}

export function sanitizeSpecialRolesConfig(raw: unknown): SpecialRolesConfig {
  const result: SpecialRolesConfig = {
    jester: { ...DEFAULT_SPECIAL_ROLES_CONFIG.jester },
    survivor: { ...DEFAULT_SPECIAL_ROLES_CONFIG.survivor },
    paranoid: { ...DEFAULT_SPECIAL_ROLES_CONFIG.paranoid },
    sheriff: { ...DEFAULT_SPECIAL_ROLES_CONFIG.sheriff },
    minion: { ...DEFAULT_SPECIAL_ROLES_CONFIG.minion },
  };
  if (!raw || typeof raw !== 'object') return result;

  const obj = raw as Record<string, unknown>;
  for (const id of SPECIAL_ROLE_ORDER) {
    const entry = obj[id];
    if (entry && typeof entry === 'object') {
      const e = entry as Record<string, unknown>;
      result[id] = {
        enabled: e.enabled === true,
        chance:
          typeof e.chance === 'number' ? clampRoleChance(e.chance) : 100,
      };
    }
  }
  return result;
}

export function sanitizeRoleMode(raw: unknown): RoleMode {
  if (raw === 'classic' || raw === 'recommended' || raw === 'custom') {
    return raw;
  }
  return 'recommended';
}

export function getRecommendedRoleChances(
  playerCount: number,
  impostorCount: number
): Record<SpecialRoleId, number> {
  const safePlayers = Math.round(playerCount);
  const minionAllowed = canEnableMinion(impostorCount);

  if (safePlayers < 4) {
    return {
      paranoid: 0,
      sheriff: 0,
      jester: 0,
      survivor: 0,
      minion: 0,
    };
  }

  if (safePlayers <= 5) {
    return {
      paranoid: 10,
      sheriff: 35,
      jester: 30,
      survivor: 25,
      minion: minionAllowed ? 30 : 0,
    };
  }

  if (safePlayers <= 7) {
    return {
      paranoid: 30,
      sheriff: 60,
      jester: 50,
      survivor: 45,
      minion: minionAllowed ? 30 : 0,
    };
  }

  return {
    paranoid: 50,
    sheriff: 90,
    jester: 70,
    survivor: 65,
    minion: minionAllowed ? 50 : 0,
  };
}

export function buildSpecialRolesConfigFromChances(
  chances: Record<SpecialRoleId, number>
): SpecialRolesConfig {
  return {
    jester: {
      enabled: clampRoleChance(chances.jester) > 0,
      chance: clampRoleChance(chances.jester),
    },
    survivor: {
      enabled: clampRoleChance(chances.survivor) > 0,
      chance: clampRoleChance(chances.survivor),
    },
    paranoid: {
      enabled: clampRoleChance(chances.paranoid) > 0,
      chance: clampRoleChance(chances.paranoid),
    },
    sheriff: {
      enabled: clampRoleChance(chances.sheriff) > 0,
      chance: clampRoleChance(chances.sheriff),
    },
    minion: {
      enabled: clampRoleChance(chances.minion) > 0,
      chance: clampRoleChance(chances.minion),
    },
  };
}

export function resolveSpecialRolesConfigForMode(params: {
  roleMode: RoleMode;
  playerCount: number;
  impostorCount: number;
  customConfig: SpecialRolesConfig;
}): SpecialRolesConfig {
  const { roleMode, playerCount, impostorCount, customConfig } = params;
  if (roleMode === 'classic') {
    return {
      jester: { enabled: false, chance: 0 },
      survivor: { enabled: false, chance: 0 },
      paranoid: { enabled: false, chance: 0 },
      sheriff: { enabled: false, chance: 0 },
      minion: { enabled: false, chance: 0 },
    };
  }
  if (roleMode === 'recommended') {
    return buildSpecialRolesConfigFromChances(
      getRecommendedRoleChances(playerCount, impostorCount)
    );
  }
  return sanitizeSpecialRolesConfig(customConfig);
}

export interface DrawState {
  usedPairIds: readonly string[];
  usedCategoryIds: readonly string[];
  lastPairId?: string | null;
  lastCategoryId?: string | null;
  recentWordKeys?: readonly string[];
}

export interface DrawResult {
  pair: WordPair;
  categoryId: string;
  nextUsedIds: string[];
  nextUsedPairIds: string[];
  nextUsedCategoryIds: string[];
  nextLastPairId: string;
  nextLastCategoryId: string;
  nextRecentWordKeys: string[];
  cycleReset: boolean;
  categoryCycleReset: boolean;
}

export const POOL_EXHAUSTED_ERROR =
  'Wszystkie hasła w wybranych kategoriach zostały już wykorzystane. Kliknij „Resetuj pulę”, aby zagrać ponownie.';

function safeRandomUnit(rng: () => number): number {
  const val = rng();
  if (!Number.isFinite(val)) return 0;
  return Math.min(0.999999999999, Math.max(0, val));
}

function makeWordPairId(categoryId: string, idx: number, citizen: string): string {
  return `${categoryId}_${idx}_${citizen.toLowerCase()}`;
}

function getValidPairsFromCategory(
  category: CategoryDefinition
): Array<{ id: string; idx: number; hasloGraczy: string; hasloImpostora: string }> {
  const valid: Array<{
    id: string;
    idx: number;
    hasloGraczy: string;
    hasloImpostora: string;
  }> = [];
  category.hasla.forEach((pair, idx) => {
    const citizen = pair.hasloGraczy.trim();
    const impostor = pair.hasloImpostora.trim();
    if (!citizen || !impostor) return;
    valid.push({
      id: makeWordPairId(category.id, idx, citizen),
      idx,
      hasloGraczy: citizen,
      hasloImpostora: impostor,
    });
  });
  return valid;
}

function getUnusedPairsFromCategory(
  category: CategoryDefinition,
  usedPairSet: ReadonlySet<string>
): Array<{ id: string; idx: number; hasloGraczy: string; hasloImpostora: string }> {
  return getValidPairsFromCategory(category).filter(
    (entry) => !usedPairSet.has(entry.id)
  );
}

export function getEligibleCategories(
  categories: readonly CategoryDefinition[],
  selectedCategoryIds: readonly string[] | null = null,
  lastCategoryId: string | null = null,
  usedPairIds: readonly string[] = []
): {
  activeCategories: CategoryDefinition[];
  categoriesWithUnused: CategoryDefinition[];
  eligibleCategories: CategoryDefinition[];
} {
  const hasSelection =
    selectedCategoryIds !== null && selectedCategoryIds.length > 0;
  const selectedSet = hasSelection ? new Set(selectedCategoryIds) : null;
  const usedPairSet = new Set(usedPairIds);

  const activeCategories = categories.filter((cat) => {
    if (!cat.nazwa.trim()) return false;
    if (selectedSet && !selectedSet.has(cat.id)) return false;
    return getValidPairsFromCategory(cat).length > 0;
  });

  const categoriesWithUnused = activeCategories.filter(
    (cat) => getUnusedPairsFromCategory(cat, usedPairSet).length > 0
  );

  if (categoriesWithUnused.length <= 1 || !lastCategoryId) {
    return {
      activeCategories,
      categoriesWithUnused,
      eligibleCategories: categoriesWithUnused,
    };
  }

  const containsLast = categoriesWithUnused.some(
    (cat) => cat.id === lastCategoryId
  );
  const eligibleCategories = containsLast
    ? categoriesWithUnused.filter((cat) => cat.id !== lastCategoryId)
    : categoriesWithUnused;

  return {
    activeCategories,
    categoriesWithUnused,
    eligibleCategories,
  };
}

export function pickTwoStageWordPair(params: {
  categories: readonly CategoryDefinition[];
  selectedCategoryIds?: readonly string[] | null;
  usedPairIds?: readonly string[];
  lastCategoryId?: string | null;
  rng?: () => number;
}): {
  pair: WordPair;
  categoryId: string;
  nextLastCategoryId: string;
  nextUsedPairIds: string[];
  eligibleCategoryCount: number;
  categoryWordCount: number;
} {
  const {
    categories,
    selectedCategoryIds = null,
    usedPairIds = [],
    lastCategoryId = null,
    rng = Math.random,
  } = params;

  const { activeCategories, eligibleCategories } = getEligibleCategories(
    categories,
    selectedCategoryIds,
    lastCategoryId,
    usedPairIds
  );

  if (activeCategories.length === 0) {
    throw new Error('Pula haseł jest pusta. Wybierz kategorię z hasłami.');
  }

  if (eligibleCategories.length === 0) {
    throw new Error(POOL_EXHAUSTED_ERROR);
  }

  // Stage 1: choose category uniformly with exact 1/x chance (never flattened, never same back-to-back)
  const x = eligibleCategories.length;
  const chosenCategoryIndex = Math.floor(safeRandomUnit(rng) * x);
  const chosenCategory = eligibleCategories[chosenCategoryIndex];

  // Stage 2: choose unused word uniformly with exact 1/y chance solely from chosen category
  const usedPairSet = new Set(usedPairIds);
  const unusedWordsInCategory = getUnusedPairsFromCategory(
    chosenCategory,
    usedPairSet
  );
  const y = unusedWordsInCategory.length;
  const chosenPairIndex = Math.floor(safeRandomUnit(rng) * y);
  const chosenEntry = unusedWordsInCategory[chosenPairIndex];

  const pair: WordPair = {
    id: chosenEntry.id,
    hasloGraczy: chosenEntry.hasloGraczy,
    hasloImpostora: chosenEntry.hasloImpostora,
    categoryId: chosenCategory.id,
    categoryName: chosenCategory.nazwa.trim(),
  };

  const nextUsedPairIds = usedPairSet.has(pair.id)
    ? [...usedPairIds]
    : [...usedPairIds, pair.id];

  return {
    pair,
    categoryId: chosenCategory.id,
    nextLastCategoryId: chosenCategory.id,
    nextUsedPairIds,
    eligibleCategoryCount: x,
    categoryWordCount: y,
  };
}

export function buildPoolFromCategories(
  categories: readonly CategoryDefinition[],
  selectedCategoryIds: readonly string[] | null = null
): WordPair[] {
  const validSelectedIds =
    selectedCategoryIds && selectedCategoryIds.length > 0
      ? new Set(selectedCategoryIds)
      : null;

  const pool: WordPair[] = [];

  categories.forEach((cat) => {
    const categoryName = cat.nazwa.trim();
    if (!categoryName) return;
    if (validSelectedIds && !validSelectedIds.has(cat.id)) return;

    getValidPairsFromCategory(cat).forEach((entry) => {
      pool.push({
        id: entry.id,
        hasloGraczy: entry.hasloGraczy,
        hasloImpostora: entry.hasloImpostora,
        categoryId: cat.id,
        categoryName,
      });
    });
  });

  return pool;
}

export function sanitizeSelectedCategoryIds(
  categories: readonly CategoryDefinition[],
  rawSelectedIds: readonly string[]
): string[] {
  const nonEmptyCategories = categories.filter(
    (c) => c.nazwa.trim().length > 0 && getValidPairsFromCategory(c).length > 0
  );
  const fallbackIds =
    nonEmptyCategories.length > 0
      ? nonEmptyCategories.map((c) => c.id)
      : categories.map((c) => c.id);
  const validIds = new Set(fallbackIds);
  const seen = new Set<string>();
  const filtered: string[] = [];
  for (const id of rawSelectedIds) {
    if (validIds.has(id) && !seen.has(id)) {
      seen.add(id);
      filtered.push(id);
    }
  }
  if (filtered.length === 0) {
    return fallbackIds;
  }
  return filtered;
}

export function clampPlayerCount(count: number): number {
  if (!Number.isFinite(count)) return MIN_PLAYERS;
  return Math.max(MIN_PLAYERS, Math.min(MAX_PLAYERS, Math.round(count)));
}

export function getMaxImpostors(playerCount: number): number {
  const safePlayers = clampPlayerCount(playerCount);
  return Math.max(1, Math.floor(safePlayers / 2));
}

export function clampImpostorCount(impostorCount: number, playerCount: number): number {
  const maxAllowed = getMaxImpostors(playerCount);
  if (!Number.isFinite(impostorCount)) return 1;
  return Math.max(1, Math.min(maxAllowed, Math.round(impostorCount)));
}

export function resolvePlayerNames(
  count: number,
  rawNames: readonly string[]
): string[] {
  const safeCount = clampPlayerCount(count);
  const resolved: string[] = [];
  for (let i = 0; i < safeCount; i++) {
    const candidate = (rawNames[i] ?? '').trim();
    resolved.push(candidate.length > 0 ? candidate : `Gracz ${i + 1}`);
  }
  return resolved;
}

/**
 * Strict two-stage uniform draw integrated with existing usedPairIds tracking:
 * 1. Builds eligible categories from all active categories with >= 1 unused word,
 *    excluding only lastCategoryId when more than 1 category has unused words.
 *    Never filters by usedCategoryIds and never flattens words across categories.
 *    Draws uniformly with exact 1/x chance.
 * 2. Draws uniformly with exact 1/y chance strictly from that category's unused words
 *    and appends the drawn pair ID to usedPairIds.
 * Throws POOL_EXHAUSTED_ERROR when no unused words remain until manual reset.
 */
export function pickCategoryThenWordPair(
  pool: readonly WordPair[],
  state: DrawState,
  rng: () => number = Math.random
): DrawResult {
  if (pool.length === 0) {
    throw new Error('Pula haseł jest pusta. Wybierz kategorię z hasłami.');
  }

  const usedPairSet = new Set(state.usedPairIds);
  const unusedByCategory = new Map<string, WordPair[]>();
  for (const item of pool) {
    if (usedPairSet.has(item.id)) continue;
    const list = unusedByCategory.get(item.categoryId);
    if (list) {
      list.push(item);
    } else {
      unusedByCategory.set(item.categoryId, [item]);
    }
  }

  const categoriesWithUnusedIds = Array.from(unusedByCategory.keys());
  if (categoriesWithUnusedIds.length === 0) {
    throw new Error(POOL_EXHAUSTED_ERROR);
  }

  const lastCategoryId = state.lastCategoryId ?? null;

  // Stage 1: exact 1/x over categories with unused words (excluding lastCategoryId if > 1)
  const eligibleCategoryIds =
    categoriesWithUnusedIds.length > 1 &&
    lastCategoryId &&
    unusedByCategory.has(lastCategoryId)
      ? categoriesWithUnusedIds.filter((id) => id !== lastCategoryId)
      : categoriesWithUnusedIds;

  const chosenCategoryId =
    eligibleCategoryIds[
      Math.floor(safeRandomUnit(rng) * eligibleCategoryIds.length)
    ];

  // Stage 2: exact 1/y over chosen category's unused pairs only
  const unusedCategoryPairs = unusedByCategory.get(chosenCategoryId)!;
  const pair =
    unusedCategoryPairs[
      Math.floor(safeRandomUnit(rng) * unusedCategoryPairs.length)
    ];

  const nextUsedPairIds = usedPairSet.has(pair.id)
    ? [...state.usedPairIds]
    : [...state.usedPairIds, pair.id];

  const usedCategorySet = new Set(state.usedCategoryIds);
  const nextUsedCategoryIds = usedCategorySet.has(chosenCategoryId)
    ? [...state.usedCategoryIds]
    : [...state.usedCategoryIds, chosenCategoryId];

  const recentWordKeys = state.recentWordKeys ? [...state.recentWordKeys] : [];
  const pickedWordKey = normalizeWordKey(pair.hasloGraczy);
  const nextRecentWordKeys = [
    ...recentWordKeys.filter((k) => k !== pickedWordKey),
    pickedWordKey,
  ].slice(-MAX_RECENT_WORD_KEYS);

  return {
    pair,
    categoryId: chosenCategoryId,
    nextUsedIds: nextUsedPairIds,
    nextUsedPairIds,
    nextUsedCategoryIds,
    nextLastPairId: pair.id,
    nextLastCategoryId: chosenCategoryId,
    nextRecentWordKeys,
    cycleReset: false,
    categoryCycleReset: false,
  };
}

export function pickNextWordPair(
  pool: readonly WordPair[],
  usedIds: readonly string[],
  lastPairId: string | null = null,
  rng: () => number = Math.random
): { pair: WordPair; nextUsedIds: string[]; cycleReset: boolean } {
  const result = pickCategoryThenWordPair(
    pool,
    {
      usedPairIds: usedIds,
      usedCategoryIds: [],
      lastPairId,
      lastCategoryId: null,
      recentWordKeys: [],
    },
    rng
  );
  return {
    pair: result.pair,
    nextUsedIds: result.nextUsedPairIds,
    cycleReset: result.cycleReset,
  };
}

export function pickRandomIndices(
  totalCount: number,
  pickCount: number,
  rng?: () => number
): number[] {
  const indices = Array.from({ length: totalCount }, (_, i) => i);
  return fisherYatesShuffle(indices, rng)
    .slice(0, pickCount)
    .sort((a, b) => a - b);
}

function rollSpecialRoleChance(chance: number, rng: () => number): boolean {
  const safeChance = clampRoleChance(chance);
  if (safeChance <= 0) return false;
  if (safeChance >= 100) return true;
  const roll = Math.min(100, Math.max(0, rng() * 100));
  return roll <= safeChance;
}

export function countValidWordsInCategories(
  categories: readonly CategoryDefinition[],
  selectedCategoryIds: readonly string[] | null = null
): number {
  const { activeCategories } = getEligibleCategories(
    categories,
    selectedCategoryIds,
    null
  );
  let total = 0;
  for (const cat of activeCategories) {
    total += getValidPairsFromCategory(cat).length;
  }
  return total;
}

export function createRound(params: {
  roundNumber: number;
  playerNames: readonly string[];
  impostorCount?: number;
  impostorsKnowEachOther?: boolean;
  showCategory?: boolean;
  discussionDurationSeconds?: number;
  revealRoleAfterVote?: boolean;
  specialRolesConfig?: Partial<SpecialRolesConfig>;
  categories?: readonly CategoryDefinition[];
  selectedCategoryIds?: readonly string[] | null;
  pool?: readonly WordPair[];
  usedPairIds: readonly string[];
  usedCategoryIds?: readonly string[];
  lastPairId?: string | null;
  lastCategoryId?: string | null;
  recentWordKeys?: readonly string[];
  rng?: () => number;
  roleChanceRng?: () => number;
}): {
  round: RoundState;
  nextUsedPairIds: string[];
  nextUsedCategoryIds: string[];
  nextLastPairId: string;
  nextLastCategoryId: string;
  nextRecentWordKeys: string[];
  cycleReset: boolean;
  categoryCycleReset: boolean;
} {
  const {
    roundNumber,
    playerNames,
    impostorCount = 1,
    impostorsKnowEachOther = false,
    showCategory = false,
    discussionDurationSeconds = DEFAULT_DISCUSSION_MINUTES * 60,
    revealRoleAfterVote = true,
    specialRolesConfig,
    categories,
    selectedCategoryIds = null,
    pool = [],
    usedPairIds,
    usedCategoryIds = [],
    lastPairId = null,
    lastCategoryId = null,
    recentWordKeys = [],
    rng,
    roleChanceRng,
  } = params;

  const resolvedNames = resolvePlayerNames(playerNames.length, playerNames);
  const safeImpostorCount = clampImpostorCount(impostorCount, resolvedNames.length);
  const rolesConfig = sanitizeSpecialRolesConfig(specialRolesConfig);
  const wordRng = rng ?? Math.random;
  const effectiveRoleChanceRng = roleChanceRng ?? rng ?? cryptoRandom;

  const draw: DrawResult = categories
    ? (() => {
        const picked = pickTwoStageWordPair({
          categories,
          selectedCategoryIds,
          usedPairIds,
          lastCategoryId,
          rng: wordRng,
        });
        const nextUsedPairIds = picked.nextUsedPairIds;
        const usedCatSet = new Set(usedCategoryIds);
        const nextUsedCategoryIds = usedCatSet.has(picked.categoryId)
          ? [...usedCategoryIds]
          : [...usedCategoryIds, picked.categoryId];
        const pickedWordKey = normalizeWordKey(picked.pair.hasloGraczy);
        const nextRecentWordKeys = [
          ...recentWordKeys.filter((k) => k !== pickedWordKey),
          pickedWordKey,
        ].slice(-MAX_RECENT_WORD_KEYS);
        return {
          pair: picked.pair,
          categoryId: picked.categoryId,
          nextUsedIds: nextUsedPairIds,
          nextUsedPairIds,
          nextUsedCategoryIds,
          nextLastPairId: picked.pair.id,
          nextLastCategoryId: picked.nextLastCategoryId,
          nextRecentWordKeys,
          cycleReset: false,
          categoryCycleReset: false,
        };
      })()
    : pickCategoryThenWordPair(
        pool,
        {
          usedPairIds,
          usedCategoryIds,
          lastPairId,
          lastCategoryId,
          recentWordKeys,
        },
        wordRng
      );
  const { pair } = draw;

  // Fresh copy of all active players shuffled independently with unbiased Fisher-Yates
  // (rejection-sampled crypto.getRandomValues). Zero memory, zero weights, zero cooldowns.
  // Original pass-phone order is preserved via each entry's `index`.
  const shuffledPlayers = fisherYatesShuffle(
    resolvedNames.map((name, index) => ({ index, name })),
    rng
  );

  // First `safeImpostorCount` slots of the shuffled list belong to the Impostor team
  const impostorSlotPlayers = shuffledPlayers.slice(0, safeImpostorCount);
  const remainingPlayers = shuffledPlayers.slice(safeImpostorCount);

  const assignedRoles = new Map<number, PlayerRole>();

  // Both Paranoid and Minion replace chosen Impostor slots (never add an extra Impostor).
  // At 2 Impostors, at most 1 replacement can spawn so at least 1 true IMPOSTOR remains.
  // At 3+ Impostors, both Paranoid and Minion can replace 1 slot each.
  const rolledReplacements: Array<'paranoid' | 'minion'> = [];
  if (
    rolesConfig.paranoid.enabled &&
    rollSpecialRoleChance(rolesConfig.paranoid.chance, effectiveRoleChanceRng)
  ) {
    rolledReplacements.push('paranoid');
  }
  if (
    canEnableMinion(safeImpostorCount) &&
    rolesConfig.minion.enabled &&
    rollSpecialRoleChance(rolesConfig.minion.chance, effectiveRoleChanceRng)
  ) {
    rolledReplacements.push('minion');
  }

  const maxReplacements =
    safeImpostorCount === 1 ? 1 : Math.max(1, safeImpostorCount - 1);
  const chosenReplacements = fisherYatesShuffle(rolledReplacements, rng).slice(
    0,
    maxReplacements
  );

  // Assign replacement roles and remaining true Impostors sequentially to shuffled impostor slots
  let impostorCursor = 0;
  for (const replacementRole of chosenReplacements) {
    if (impostorCursor >= impostorSlotPlayers.length) break;
    const slotPlayer = impostorSlotPlayers[impostorCursor++];
    assignedRoles.set(
      slotPlayer.index,
      replacementRole === 'paranoid' ? 'PARANOID' : 'MINION'
    );
  }
  while (impostorCursor < impostorSlotPlayers.length) {
    const slotPlayer = impostorSlotPlayers[impostorCursor++];
    assignedRoles.set(slotPlayer.index, 'IMPOSTOR');
  }

  // Assign rolled non-Impostor special roles sequentially to the rest of the shuffled list
  const shuffledSpecialOrder = fisherYatesShuffle(
    SPECIAL_ROLE_ORDER.filter((id) => id !== 'minion' && id !== 'paranoid'),
    rng
  );
  let citizenCursor = 0;
  for (const roleId of shuffledSpecialOrder) {
    if (citizenCursor >= remainingPlayers.length) break;

    const setting = rolesConfig[roleId];
    if (!setting?.enabled) continue;
    if (!rollSpecialRoleChance(setting.chance, effectiveRoleChanceRng)) continue;

    const slotPlayer = remainingPlayers[citizenCursor++];
    if (roleId === 'jester') assignedRoles.set(slotPlayer.index, 'JESTER');
    else if (roleId === 'survivor') assignedRoles.set(slotPlayer.index, 'SURVIVOR');
    else if (roleId === 'sheriff') assignedRoles.set(slotPlayer.index, 'SHERIFF');
  }

  // Rebuild players array in original pass-phone order (0, 1, ..., N - 1)
  const players: AssignedPlayer[] = resolvedNames.map((name, index) => {
    const role: PlayerRole = assignedRoles.get(index) ?? 'CITIZEN';
    const word =
      role === 'IMPOSTOR' || role === 'PARANOID'
        ? pair.hasloImpostora
        : role === 'MINION'
        ? ''
        : pair.hasloGraczy;
    return { index, name, role, word };
  });

  const impostorIndices = players
    .filter((p) => p.role === 'IMPOSTOR')
    .map((p) => p.index);
  const paranoidIndex =
    players.find((p) => p.role === 'PARANOID')?.index ?? null;
  const minionIndex = players.find((p) => p.role === 'MINION')?.index ?? null;
  const sheriffIndex = players.find((p) => p.role === 'SHERIFF')?.index ?? null;
  const jesterIndex = players.find((p) => p.role === 'JESTER')?.index ?? null;
  const survivorIndex =
    players.find((p) => p.role === 'SURVIVOR')?.index ?? null;

  return {
    round: {
      roundNumber,
      discussionCycle: 1,
      players,
      impostorIndices,
      impostorsKnowEachOther:
        impostorsKnowEachOther &&
        impostorIndices.length + (minionIndex !== null ? 1 : 0) > 1,
      showCategory,
      discussionDurationSeconds:
        Math.max(60, Math.round(discussionDurationSeconds)),
      timerExtensionUsed: false,
      revealRoleAfterVote,
      jesterIndex,
      survivorIndex,
      paranoidIndex,
      sheriffIndex,
      minionIndex,
      eliminatedIndices: [],
      sheriffShotUsed: false,
      survivorSurvived: null,
      minionWon: null,
      wordPair: pair,
      currentPlayerIndex: 0,
      winner: null,
      autoWinner: null,
      endReason: null,
    },
    nextUsedPairIds: draw.nextUsedPairIds,
    nextUsedCategoryIds: draw.nextUsedCategoryIds,
    nextLastPairId: draw.nextLastPairId,
    nextLastCategoryId: draw.nextLastCategoryId,
    nextRecentWordKeys: draw.nextRecentWordKeys,
    cycleReset: draw.cycleReset,
    categoryCycleReset: draw.categoryCycleReset,
  };
}

export function applyRoundPoints(
  currentScores: readonly number[],
  players: readonly AssignedPlayer[],
  winner: RoundWinner,
  survivorSurvived = false,
  minionWon: boolean | null = null
): number[] {
  const next = Array.from(
    { length: Math.max(currentScores.length, players.length) },
    (_, i) => currentScores[i] ?? 0
  );

  for (const player of players) {
    next[player.index] += getPointsDeltaForPlayer(
      player.role,
      winner,
      survivorSurvived,
      minionWon
    );
  }

  return next;
}
