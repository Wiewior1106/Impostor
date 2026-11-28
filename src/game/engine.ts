import type {
  AssignedPlayer,
  CategoryDefinition,
  RoundState,
  RoundWinner,
  WordPair,
} from './types';

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 12;
export const POINTS_IMPOSTOR_WIN = 100;
export const POINTS_CITIZEN_WIN = 50;
export const POINTS_JESTER_WIN = 50;

export const STORAGE_KEYS = {
  selectedCategories: 'impostor_tajne_haslo_categories_v1',
  playerNames: 'impostor_tajne_haslo_player_names_v1',
  playerCount: 'impostor_tajne_haslo_player_count_v1',
  impostorCount: 'impostor_tajne_haslo_impostor_count_v1',
  jesterEnabled: 'impostor_tajne_haslo_jester_enabled_v1',
  playerScores: 'impostor_tajne_haslo_player_scores_v1',
  muted: 'impostor_tajne_haslo_muted_v1',
} as const;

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

    cat.hasla.forEach((pair, idx) => {
      const citizen = pair.hasloGraczy.trim();
      const impostor = pair.hasloImpostora.trim();
      if (!citizen || !impostor) return;

      pool.push({
        id: `${cat.id}_${idx}_${citizen.toLowerCase()}`,
        hasloGraczy: citizen,
        hasloImpostora: impostor,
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
  const validIds = new Set(categories.map((c) => c.id));
  const filtered = rawSelectedIds.filter((id) => validIds.has(id));
  if (filtered.length === 0) {
    return categories.map((c) => c.id);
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

export function pickNextWordPair(
  pool: readonly WordPair[],
  usedIds: readonly string[],
  lastPairId: string | null = null,
  rng: () => number = Math.random
): { pair: WordPair; nextUsedIds: string[]; cycleReset: boolean } {
  if (pool.length === 0) {
    throw new Error('Pula haseł jest pusta. Wybierz kategorię z hasłami.');
  }

  const usedSet = new Set(usedIds);
  let available = pool.filter((p) => !usedSet.has(p.id));
  let cycleReset = false;
  let baseUsed: string[] = [...usedIds];

  if (available.length === 0) {
    cycleReset = true;
    baseUsed = [];
    available =
      pool.length > 1 && lastPairId
        ? pool.filter((p) => p.id !== lastPairId)
        : [...pool];
  }

  const randVal = Math.min(0.9999999, Math.max(0, rng()));
  const chosenIndex = Math.floor(randVal * available.length);
  const pair = available[chosenIndex];

  return {
    pair,
    nextUsedIds: [...baseUsed, pair.id],
    cycleReset,
  };
}

export function pickRandomIndices(
  totalCount: number,
  pickCount: number,
  rng: () => number = Math.random
): number[] {
  const indices = Array.from({ length: totalCount }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const randVal = Math.min(0.9999999, Math.max(0, rng()));
    const j = Math.floor(randVal * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  return indices.slice(0, pickCount).sort((a, b) => a - b);
}

export function createRound(params: {
  roundNumber: number;
  playerNames: readonly string[];
  impostorCount?: number;
  jesterEnabled?: boolean;
  pool: readonly WordPair[];
  usedPairIds: readonly string[];
  lastPairId?: string | null;
  rng?: () => number;
}): {
  round: RoundState;
  nextUsedPairIds: string[];
  cycleReset: boolean;
} {
  const {
    roundNumber,
    playerNames,
    impostorCount = 1,
    jesterEnabled = false,
    pool,
    usedPairIds,
    lastPairId = null,
    rng = Math.random,
  } = params;

  const resolvedNames = resolvePlayerNames(playerNames.length, playerNames);
  const safeImpostorCount = clampImpostorCount(impostorCount, resolvedNames.length);
  const { pair, nextUsedIds, cycleReset } = pickNextWordPair(
    pool,
    usedPairIds,
    lastPairId,
    rng
  );

  const impostorIndices = pickRandomIndices(
    resolvedNames.length,
    safeImpostorCount,
    rng
  );
  const impostorSet = new Set(impostorIndices);

  let jesterIndex: number | null = null;
  if (jesterEnabled) {
    const candidates = Array.from(
      { length: resolvedNames.length },
      (_, i) => i
    ).filter((i) => !impostorSet.has(i));
    if (candidates.length > 0) {
      const randVal = Math.min(0.9999999, Math.max(0, rng()));
      jesterIndex = candidates[Math.floor(randVal * candidates.length)];
    }
  }

  const players: AssignedPlayer[] = resolvedNames.map((name, index) => {
    if (impostorSet.has(index)) {
      return {
        index,
        name,
        role: 'IMPOSTOR',
        word: pair.hasloImpostora,
      };
    }
    if (jesterIndex === index) {
      return {
        index,
        name,
        role: 'JESTER',
        word: pair.hasloGraczy,
      };
    }
    return {
      index,
      name,
      role: 'CITIZEN',
      word: pair.hasloGraczy,
    };
  });

  return {
    round: {
      roundNumber,
      players,
      impostorIndices,
      jesterIndex,
      wordPair: pair,
      currentPlayerIndex: 0,
      winner: null,
    },
    nextUsedPairIds: nextUsedIds,
    cycleReset,
  };
}

export function applyRoundPoints(
  currentScores: readonly number[],
  players: readonly AssignedPlayer[],
  winner: RoundWinner
): number[] {
  const next = Array.from(
    { length: Math.max(currentScores.length, players.length) },
    (_, i) => currentScores[i] ?? 0
  );

  for (const player of players) {
    if (winner === 'IMPOSTORS' && player.role === 'IMPOSTOR') {
      next[player.index] += POINTS_IMPOSTOR_WIN;
    } else if (winner === 'CITIZENS' && player.role === 'CITIZEN') {
      next[player.index] += POINTS_CITIZEN_WIN;
    } else if (winner === 'JESTER' && player.role === 'JESTER') {
      next[player.index] += POINTS_JESTER_WIN;
    }
  }

  return next;
}
