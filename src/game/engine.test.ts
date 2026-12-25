import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRoundPoints,
  buildPoolFromCategories,
  POOL_EXHAUSTED_ERROR,
  canEnableMinion,
  checkPostEliminationWinner,
  clampDiscussionMinutes,
  clampImpostorCount,
  clampPlayerCount,
  createRound,
  fisherYatesShuffle,
  formatTimerMMSS,
  getEligibleCategories,
  getMaxImpostors,
  getRecommendedRoleChances,
  isSheriffValidTarget,
  pickCategoryThenWordPair,
  pickNextWordPair,
  pickTwoStageWordPair,
  randomInt,
  resolveImpostorGuessMiss,
  resolvePlayerNames,
  resolveSheriffShot,
  resolveSpecialRolesConfigForMode,
  resolveVotingRound,
  sanitizeRoleMode,
  sanitizeSelectedCategoryIds,
  tallySecretVotes,
} from './engine';
import type { AssignedPlayer, CategoryDefinition } from './types';

const SAMPLE_CATEGORIES: CategoryDefinition[] = [
  {
    id: 'cat-1',
    nazwa: 'Kategoria 1',
    hasla: [{ hasloGraczy: 'Plaża', hasloImpostora: 'Pustynia' }],
  },
  {
    id: 'cat-2',
    nazwa: 'Kategoria 2',
    hasla: [{ hasloGraczy: 'Kino', hasloImpostora: 'Teatr' }],
  },
  {
    id: 'cat-3',
    nazwa: 'Kategoria 3',
    hasla: [{ hasloGraczy: 'Kawa', hasloImpostora: 'Herbata' }],
  },
];

test('clampPlayerCount enforces 3 to 12 players', () => {
  assert.equal(clampPlayerCount(1), 3);
  assert.equal(clampPlayerCount(3), 3);
  assert.equal(clampPlayerCount(8), 8);
  assert.equal(clampPlayerCount(15), 12);
});

test('getMaxImpostors and clampImpostorCount scale with player count', () => {
  assert.equal(getMaxImpostors(3), 1);
  assert.equal(getMaxImpostors(4), 2);
  assert.equal(getMaxImpostors(6), 3);
  assert.equal(clampImpostorCount(4, 5), 2);
  assert.equal(clampImpostorCount(0, 5), 1);
});

test('resolvePlayerNames provides Polish defaults for blank names', () => {
  assert.deepEqual(resolvePlayerNames(4, ['Ania', ' ', 'Marek']), [
    'Ania',
    'Gracz 2',
    'Marek',
    'Gracz 4',
  ]);
});

test('buildPoolFromCategories builds pool from all or selected categories', () => {
  const all = buildPoolFromCategories(SAMPLE_CATEGORIES);
  assert.equal(all.length, 3);
  assert.equal(all[0].categoryName, 'Kategoria 1');

  const filtered = buildPoolFromCategories(SAMPLE_CATEGORIES, ['cat-2']);
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].hasloGraczy, 'Kino');
  assert.equal(filtered[0].categoryId, 'cat-2');
});

test('sanitizeSelectedCategoryIds falls back to all categories when stored ids are stale', () => {
  assert.deepEqual(
    sanitizeSelectedCategoryIds(SAMPLE_CATEGORIES, ['deleted-id']),
    ['cat-1', 'cat-2', 'cat-3']
  );
  assert.deepEqual(
    sanitizeSelectedCategoryIds(SAMPLE_CATEGORIES, ['cat-2', 'deleted-id']),
    ['cat-2']
  );
});

test('pickNextWordPair never repeats words and throws POOL_EXHAUSTED_ERROR when exhausted', () => {
  const pool = buildPoolFromCategories(SAMPLE_CATEGORIES);
  const first = pickNextWordPair(pool, [], null, () => 0);
  assert.equal(first.cycleReset, false);
  assert.equal(first.nextUsedIds.length, 1);

  const second = pickNextWordPair(pool, first.nextUsedIds, first.pair.id, () => 0);
  assert.notEqual(second.pair.id, first.pair.id);
  assert.equal(second.nextUsedIds.length, 2);

  const third = pickNextWordPair(pool, second.nextUsedIds, second.pair.id, () => 0);
  assert.equal(third.nextUsedIds.length, 3);
  assert.equal(new Set([first.pair.id, second.pair.id, third.pair.id]).size, 3);

  assert.throws(
    () => pickNextWordPair(pool, third.nextUsedIds, third.pair.id, () => 0),
    (err: unknown) => err instanceof Error && err.message === POOL_EXHAUSTED_ERROR
  );
});

test('createRound supports multiple impostors and assigns CITIZEN to non-impostors', () => {
  const pool = buildPoolFromCategories(SAMPLE_CATEGORIES);
  const { round } = createRound({
    roundNumber: 1,
    playerNames: ['Ala', 'Bartek', 'Celina', 'Dawid', 'Ewa'],
    impostorCount: 2,
    pool,
    usedPairIds: [],
    rng: () => 0.3,
  });

  assert.equal(round.players.length, 5);
  const impostors = round.players.filter((p) => p.role === 'IMPOSTOR');
  const citizens = round.players.filter((p) => p.role === 'CITIZEN');

  assert.equal(impostors.length, 2);
  assert.equal(citizens.length, 3);
  assert.equal(round.impostorIndices.length, 2);
  for (const imp of impostors) {
    assert.equal(imp.word, round.wordPair.hasloImpostora);
  }
  for (const c of citizens) {
    assert.equal(c.word, round.wordPair.hasloGraczy);
  }
});

test('createRound respects 0-100% probability for special roles and never stacks roles on one player', () => {
  const pool = buildPoolFromCategories(SAMPLE_CATEGORIES);

  const noneSpawn = createRound({
    roundNumber: 1,
    playerNames: ['Ala', 'Bartek', 'Celina', 'Dawid', 'Ewa', 'Filip', 'Gosia'],
    impostorCount: 2,
    specialRolesConfig: {
      jester: { enabled: true, chance: 0 },
      survivor: { enabled: true, chance: 0 },
      paranoid: { enabled: true, chance: 0 },
      sheriff: { enabled: true, chance: 0 },
      minion: { enabled: true, chance: 0 },
    },
    pool,
    usedPairIds: [],
    rng: () => 0.1,
  });
  assert.equal(noneSpawn.round.jesterIndex, null);
  assert.equal(noneSpawn.round.survivorIndex, null);
  assert.equal(noneSpawn.round.paranoidIndex, null);
  assert.equal(noneSpawn.round.sheriffIndex, null);
  assert.equal(noneSpawn.round.minionIndex, null);

  // All 5 enabled at 100% with 8 players and 2 Impostor slots:
  // 1 true Impostor + exactly 1 replacement (Paranoid OR Minion) + 3 Citizen special roles + 3 Citizens
  const allSpawn2 = createRound({
    roundNumber: 2,
    playerNames: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    impostorCount: 2,
    specialRolesConfig: {
      jester: { enabled: true, chance: 100 },
      survivor: { enabled: true, chance: 100 },
      paranoid: { enabled: true, chance: 100 },
      sheriff: { enabled: true, chance: 100 },
      minion: { enabled: true, chance: 100 },
    },
    pool,
    usedPairIds: [],
    rng: () => 0.4,
  });
  assert.equal(allSpawn2.round.impostorIndices.length, 1);
  const replacedCount2 =
    (allSpawn2.round.paranoidIndex !== null ? 1 : 0) +
    (allSpawn2.round.minionIndex !== null ? 1 : 0);
  assert.equal(replacedCount2, 1);
  assert.equal(
    allSpawn2.round.players.filter((p) => p.role === 'CITIZEN').length,
    3
  );

  // With 3 Impostor slots, BOTH Paranoid AND Minion replace 1 slot each (1 Impostor + 1 Paranoid + 1 Minion = 3 total)
  const allSpawn3 = createRound({
    roundNumber: 3,
    playerNames: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    impostorCount: 3,
    specialRolesConfig: {
      jester: { enabled: true, chance: 100 },
      survivor: { enabled: true, chance: 100 },
      paranoid: { enabled: true, chance: 100 },
      sheriff: { enabled: true, chance: 100 },
      minion: { enabled: true, chance: 100 },
    },
    pool,
    usedPairIds: [],
    rng: () => 0.4,
  });
  assert.equal(allSpawn3.round.impostorIndices.length, 1);
  assert.notEqual(allSpawn3.round.paranoidIndex, null);
  assert.notEqual(allSpawn3.round.minionIndex, null);
  assert.equal(
    allSpawn3.round.players.filter((p) => p.role === 'CITIZEN').length,
    2
  );
  const roleIndices = [
    ...allSpawn3.round.impostorIndices,
    allSpawn3.round.jesterIndex,
    allSpawn3.round.survivorIndex,
    allSpawn3.round.paranoidIndex,
    allSpawn3.round.sheriffIndex,
    allSpawn3.round.minionIndex,
  ];
  assert.ok(roleIndices.every((i) => i !== null));
  assert.equal(new Set(roleIndices).size, 6);

  // Paranoid gets impostor hint; Minion gets no word; Sheriff/Jester/Survivor get citizen word
  assert.equal(
    allSpawn3.round.players[allSpawn3.round.paranoidIndex!].word,
    allSpawn3.round.wordPair.hasloImpostora
  );
  assert.equal(allSpawn3.round.players[allSpawn3.round.minionIndex!].word, '');
  assert.equal(
    allSpawn3.round.players[allSpawn3.round.sheriffIndex!].word,
    allSpawn3.round.wordPair.hasloGraczy
  );
  assert.equal(
    allSpawn3.round.players[allSpawn3.round.jesterIndex!].word,
    allSpawn3.round.wordPair.hasloGraczy
  );
  assert.equal(
    allSpawn3.round.players[allSpawn3.round.survivorIndex!].word,
    allSpawn3.round.wordPair.hasloGraczy
  );

  // With 1 Impostor slot and Paranoid 100%, Paranoid takes that sole slot (0 true Impostors + 1 Paranoid)
  const soloParanoid = createRound({
    roundNumber: 4,
    playerNames: ['A', 'B', 'C', 'D'],
    impostorCount: 1,
    specialRolesConfig: {
      paranoid: { enabled: true, chance: 100 },
      minion: { enabled: true, chance: 100 },
    },
    pool,
    usedPairIds: [],
    rng: () => 0.2,
  });
  assert.equal(soloParanoid.round.impostorIndices.length, 0);
  assert.notEqual(soloParanoid.round.paranoidIndex, null);
  assert.equal(soloParanoid.round.minionIndex, null);
  assert.equal(
    soloParanoid.round.players.filter((p) => p.role === 'CITIZEN').length,
    3
  );

  // With 2 Impostor slots and only Paranoid 100%, result is 1 Impostor + 1 Paranoid (total 2, not 3)
  const pairParanoid = createRound({
    roundNumber: 5,
    playerNames: ['A', 'B', 'C', 'D', 'E'],
    impostorCount: 2,
    specialRolesConfig: {
      paranoid: { enabled: true, chance: 100 },
    },
    pool,
    usedPairIds: [],
    rng: () => 0.2,
  });
  assert.equal(pairParanoid.round.impostorIndices.length, 1);
  assert.notEqual(pairParanoid.round.paranoidIndex, null);
  assert.equal(
    pairParanoid.round.players.filter((p) => p.role === 'CITIZEN').length,
    3
  );

  // resolveVotingRound ignores spoofed guess declarations from PARANOID
  const paranoidGuessIgnored = resolveVotingRound({
    players: [
      { index: 0, name: 'Par', role: 'PARANOID', word: 'Placek' },
      { index: 1, name: 'O1', role: 'CITIZEN', word: 'Pizza' },
      { index: 2, name: 'O2', role: 'CITIZEN', word: 'Pizza' },
    ],
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 1, targetIndex: 2 },
      { voterIndex: 2, targetIndex: 1 },
    ],
    guessDeclarations: [{ playerIndex: 0, playerName: 'Par' }],
  });
  assert.equal(paranoidGuessIgnored.kind, 'TIE');
});

test('createRound applies probabilistic chance threshold and locks Minion when impostorCount < 2', () => {
  const pool = buildPoolFromCategories(SAMPLE_CATEGORIES);

  assert.equal(canEnableMinion(1), false);
  assert.equal(canEnableMinion(2), true);

  const minionBlocked = createRound({
    roundNumber: 1,
    playerNames: ['A', 'B', 'C', 'D', 'E'],
    impostorCount: 1,
    specialRolesConfig: {
      minion: { enabled: true, chance: 100 },
    },
    pool,
    usedPairIds: [],
    rng: () => 0.2,
  });
  assert.equal(minionBlocked.round.minionIndex, null);

  // With roll = 0.6 (60%), chance 50 fails while chance 60 succeeds
  const missed = createRound({
    roundNumber: 2,
    playerNames: ['A', 'B', 'C', 'D', 'E'],
    impostorCount: 1,
    specialRolesConfig: { sheriff: { enabled: true, chance: 50 } },
    pool,
    usedPairIds: [],
    rng: () => 0.2,
    roleChanceRng: () => 0.6,
  });
  assert.equal(missed.round.sheriffIndex, null);

  const hit = createRound({
    roundNumber: 3,
    playerNames: ['A', 'B', 'C', 'D', 'E'],
    impostorCount: 1,
    specialRolesConfig: { sheriff: { enabled: true, chance: 60 } },
    pool,
    usedPairIds: [],
    rng: () => 0.2,
    roleChanceRng: () => 0.6,
  });
  assert.notEqual(hit.round.sheriffIndex, null);
});

test('resolveSheriffShot hits Impostor, Paranoid, or Jester (without Sheriff dying) and misses Citizen, Survivor, or Minion', () => {
  const players: AssignedPlayer[] = [
    { index: 0, name: 'Szeryf', role: 'SHERIFF', word: 'Pizza' },
    { index: 1, name: 'Imp', role: 'IMPOSTOR', word: 'Placek' },
    { index: 2, name: 'Par', role: 'PARANOID', word: 'Placek' },
    { index: 3, name: 'Min', role: 'MINION', word: '' },
    { index: 4, name: 'Obyw', role: 'CITIZEN', word: 'Pizza' },
    { index: 5, name: 'Błaz', role: 'JESTER', word: 'Pizza' },
    { index: 6, name: 'Surv', role: 'SURVIVOR', word: 'Pizza' },
  ];

  assert.equal(isSheriffValidTarget('IMPOSTOR'), true);
  assert.equal(isSheriffValidTarget('PARANOID'), true);
  assert.equal(isSheriffValidTarget('JESTER'), true);
  assert.equal(isSheriffValidTarget('MINION'), false);
  assert.equal(isSheriffValidTarget('CITIZEN'), false);
  assert.equal(isSheriffValidTarget('SURVIVOR'), false);

  const hitParanoid = resolveSheriffShot(0, 2, players, []);
  assert.equal(hitParanoid.hit, true);
  assert.equal(hitParanoid.hitKind, 'IMPOSTOR_TEAM');
  assert.deepEqual(hitParanoid.nextEliminated, [2]);

  const hitJester = resolveSheriffShot(0, 5, players, []);
  assert.equal(hitJester.hit, true);
  assert.equal(hitJester.hitKind, 'JESTER');
  assert.deepEqual(hitJester.nextEliminated, [5]);

  const missMinion = resolveSheriffShot(0, 3, players, []);
  assert.equal(missMinion.hit, false);
  assert.equal(missMinion.hitKind, 'MISS');
  assert.deepEqual(missMinion.nextEliminated, [0, 3]);

  const missCitizen = resolveSheriffShot(0, 4, players, []);
  assert.equal(missCitizen.hit, false);
  assert.equal(missCitizen.hitKind, 'MISS');
  assert.deepEqual(missCitizen.nextEliminated, [0, 4]);

  const missSurvivor = resolveSheriffShot(0, 6, players, []);
  assert.equal(missSurvivor.hit, false);
  assert.equal(missSurvivor.hitKind, 'MISS');
  assert.deepEqual(missSurvivor.nextEliminated, [0, 6]);
});

test('applyRoundPoints awards exact team and neutral scores for all 7 roles', () => {
  const players: AssignedPlayer[] = [
    { index: 0, name: 'Imp', role: 'IMPOSTOR', word: 'Placek' },
    { index: 1, name: 'Par', role: 'PARANOID', word: 'Placek' },
    { index: 2, name: 'Min', role: 'MINION', word: '' },
    { index: 3, name: 'Obyw', role: 'CITIZEN', word: 'Pizza' },
    { index: 4, name: 'Szeryf', role: 'SHERIFF', word: 'Pizza' },
    { index: 5, name: 'Błazen', role: 'JESTER', word: 'Pizza' },
    { index: 6, name: 'Survivor', role: 'SURVIVOR', word: 'Pizza' },
  ];

  const base = [0, 0, 0, 0, 0, 0, 0];

  // Impostors win + Survivor survived + Minion won (default true)
  assert.deepEqual(
    applyRoundPoints(base, players, 'IMPOSTORS', true),
    [100, 100, 100, 0, 0, 0, 50]
  );

  // Impostors win + Survivor survived + Minion did NOT win
  assert.deepEqual(
    applyRoundPoints(base, players, 'IMPOSTORS', true, false),
    [100, 100, 0, 0, 0, 0, 50]
  );

  // Impostors win + Survivor eliminated + Minion won
  assert.deepEqual(
    applyRoundPoints(base, players, 'IMPOSTORS', false, true),
    [100, 100, 100, 0, 0, 0, 0]
  );

  // Citizens win + Survivor survived
  assert.deepEqual(
    applyRoundPoints(base, players, 'CITIZENS', true),
    [0, 0, 0, 50, 50, 0, 50]
  );

  // Jester win + Survivor survived
  assert.deepEqual(
    applyRoundPoints(base, players, 'JESTER', true),
    [0, 0, 0, 0, 0, 50, 50]
  );

  // Jester win + Survivor eliminated
  assert.deepEqual(
    applyRoundPoints(base, players, 'JESTER', false),
    [0, 0, 0, 0, 0, 50, 0]
  );
});

test('createRound sets impostorsKnowEachOther only when enabled and impostorCount > 1', () => {
  const pool = buildPoolFromCategories(SAMPLE_CATEGORIES);
  const single = createRound({
    roundNumber: 1,
    playerNames: ['Ala', 'Bartek', 'Celina', 'Dawid'],
    impostorCount: 1,
    impostorsKnowEachOther: true,
    pool,
    usedPairIds: [],
    rng: () => 0.2,
  });
  assert.equal(single.round.impostorsKnowEachOther, false);

  const multi = createRound({
    roundNumber: 2,
    playerNames: ['Ala', 'Bartek', 'Celina', 'Dawid', 'Ewa'],
    impostorCount: 2,
    impostorsKnowEachOther: true,
    pool,
    usedPairIds: [],
    rng: () => 0.2,
  });
  assert.equal(multi.round.impostorsKnowEachOther, true);
});

test('pickTwoStageWordPair uses exact 1/x category choice, 1/y unused word choice, never repeats words, and throws when exhausted', () => {
  const unequalCategories: CategoryDefinition[] = [
    {
      id: 'c-big',
      nazwa: 'Duża',
      hasla: [
        { hasloGraczy: 'A1', hasloImpostora: 'B1' },
        { hasloGraczy: 'A2', hasloImpostora: 'B2' },
        { hasloGraczy: 'A3', hasloImpostora: 'B3' },
        { hasloGraczy: 'A4', hasloImpostora: 'B4' },
      ],
    },
    {
      id: 'c-empty',
      nazwa: 'Pusta',
      hasla: [],
    },
    {
      id: 'c-mid',
      nazwa: 'Średnia',
      hasla: [
        { hasloGraczy: 'C1', hasloImpostora: 'D1' },
        { hasloGraczy: 'C2', hasloImpostora: 'D2' },
      ],
    },
    {
      id: 'c-small',
      nazwa: 'Mała',
      hasla: [{ hasloGraczy: 'E1', hasloImpostora: 'F1' }],
    },
  ];

  // First round (lastCategoryId = null): 3 non-empty categories -> exact 1/3 each
  const { eligibleCategories } = getEligibleCategories(
    unequalCategories,
    null,
    null,
    []
  );
  assert.deepEqual(
    eligibleCategories.map((c) => c.id),
    ['c-big', 'c-mid', 'c-small']
  );

  // rng = 0.0 -> category 0 (c-big), unused word 0 (A1)
  const r0 = pickTwoStageWordPair({
    categories: unequalCategories,
    usedPairIds: [],
    lastCategoryId: null,
    rng: () => 0.0,
  });
  assert.equal(r0.categoryId, 'c-big');
  assert.equal(r0.eligibleCategoryCount, 3);
  assert.equal(r0.categoryWordCount, 4);
  assert.equal(r0.pair.hasloGraczy, 'A1');

  // After A1 is used, c-big has y = 3 unused words and is excluded because it's lastCategoryId
  const r1 = pickTwoStageWordPair({
    categories: unequalCategories,
    usedPairIds: r0.nextUsedPairIds,
    lastCategoryId: r0.nextLastCategoryId,
    rng: () => 0.0, // c-big excluded -> index 0 picks c-mid
  });
  assert.equal(r1.categoryId, 'c-mid');
  assert.equal(r1.eligibleCategoryCount, 2);
  assert.equal(r1.categoryWordCount, 2);
  assert.equal(r1.pair.hasloGraczy, 'C1');

  // Draw through ALL 7 unique pairs across unequal categories without repeats
  let used: string[] = [];
  let lastCat: string | null = null;
  let rngStep = 0;
  const rng = () => {
    rngStep = (rngStep + 0.37) % 1;
    return rngStep;
  };
  const drawnIds: string[] = [];
  for (let i = 0; i < 7; i++) {
    const res = pickTwoStageWordPair({
      categories: unequalCategories,
      usedPairIds: used,
      lastCategoryId: lastCat,
      rng,
    });
    const remainingBefore = getEligibleCategories(
      unequalCategories,
      null,
      null,
      used
    ).categoriesWithUnused;
    if (remainingBefore.length > 1) {
      assert.notEqual(res.categoryId, lastCat);
    }
    used = res.nextUsedPairIds;
    lastCat = res.nextLastCategoryId;
    drawnIds.push(res.pair.id);
  }
  assert.equal(new Set(drawnIds).size, 7);

  // 8th draw must throw POOL_EXHAUSTED_ERROR (requiring manual reset)
  assert.throws(
    () =>
      pickTwoStageWordPair({
        categories: unequalCategories,
        usedPairIds: used,
        lastCategoryId: lastCat,
        rng,
      }),
    (err: unknown) => err instanceof Error && err.message === POOL_EXHAUSTED_ERROR
  );

  // Only 1 category with unused words keeps it eligible even when it equals lastCategoryId
  const single = pickTwoStageWordPair({
    categories: unequalCategories,
    selectedCategoryIds: ['c-small'],
    usedPairIds: [],
    lastCategoryId: 'c-small',
    rng: () => 0.5,
  });
  assert.equal(single.categoryId, 'c-small');
  assert.equal(single.eligibleCategoryCount, 1);
  assert.equal(single.pair.hasloGraczy, 'E1');
});

test('pickCategoryThenWordPair ignores stale usedCategoryIds while respecting usedPairIds', () => {
  const pool = buildPoolFromCategories(SAMPLE_CATEGORIES);
  const res = pickCategoryThenWordPair(
    pool,
    {
      usedPairIds: [], // No words used yet
      usedCategoryIds: ['cat-1', 'cat-2'], // Simulate stale localStorage locking out old categories
      lastPairId: null,
      lastCategoryId: null,
      recentWordKeys: ['plaza'],
    },
    () => 0.0 // Picks index 0 -> cat-1, which was in usedCategoryIds
  );

  assert.equal(res.categoryId, 'cat-1');
  assert.equal(res.pair.hasloGraczy, 'Plaża');
  assert.equal(res.nextLastCategoryId, 'cat-1');
});

test('createRound with nested categories uses two-stage draw and never repeats lastCategoryId', () => {
  const { round, nextLastCategoryId } = createRound({
    roundNumber: 2,
    playerNames: ['Ala', 'Bartek', 'Celina', 'Dawid'],
    categories: SAMPLE_CATEGORIES,
    selectedCategoryIds: ['cat-1', 'cat-2', 'cat-3'],
    usedPairIds: [],
    lastCategoryId: 'cat-1',
    rng: () => 0.0,
  });

  // cat-1 is excluded, so index 0 selects cat-2
  assert.equal(round.wordPair.categoryId, 'cat-2');
  assert.equal(nextLastCategoryId, 'cat-2');
});

test('clampDiscussionMinutes and formatTimerMMSS behave correctly', () => {
  assert.equal(clampDiscussionMinutes(0), 1);
  assert.equal(clampDiscussionMinutes(3.4), 3);
  assert.equal(clampDiscussionMinutes(45), 30);
  assert.equal(clampDiscussionMinutes(Number.NaN), 3);
  assert.equal(formatTimerMMSS(0), '00:00');
  assert.equal(formatTimerMMSS(65), '01:05');
  assert.equal(formatTimerMMSS(180), '03:00');
  assert.equal(formatTimerMMSS(-5), '00:00');
});

test('resolveImpostorGuessMiss eliminates guesser and ends only when no threats remain', () => {
  const players: AssignedPlayer[] = [
    { index: 0, name: 'Imp', role: 'IMPOSTOR', word: 'Placek' },
    { index: 1, name: 'Par', role: 'PARANOID', word: 'Placek' },
    { index: 2, name: 'O1', role: 'CITIZEN', word: 'Pizza' },
  ];
  const withParanoidAlive = resolveImpostorGuessMiss({
    players,
    eliminatedIndices: [],
    guesserIndex: 0,
  });
  assert.deepEqual(withParanoidAlive.nextEliminated, [0]);
  assert.equal(withParanoidAlive.winner, null);

  const lastThreat = resolveImpostorGuessMiss({
    players,
    eliminatedIndices: [1],
    guesserIndex: 0,
  });
  assert.deepEqual(lastThreat.nextEliminated, [0, 1]);
  assert.equal(lastThreat.winner, 'CITIZENS');
});

test('tallySecretVotes counts votes, skips, and detects ties', () => {
  const tie = tallySecretVotes([
    { voterIndex: 0, targetIndex: 1 },
    { voterIndex: 1, targetIndex: 2 },
    { voterIndex: 2, targetIndex: null },
  ]);
  assert.equal(tie.totalValidVotes, 2);
  assert.equal(tie.skippedCount, 1);
  assert.deepEqual(tie.leaderIndices, [1, 2]);
  assert.equal(tie.maxVotes, 1);
});

test('checkPostEliminationWinner handles Citizens win, Impostors parity win, and continuing play', () => {
  const players: AssignedPlayer[] = [
    { index: 0, name: 'Imp', role: 'IMPOSTOR', word: 'Placek' },
    { index: 1, name: 'O1', role: 'CITIZEN', word: 'Pizza' },
    { index: 2, name: 'O2', role: 'CITIZEN', word: 'Pizza' },
    { index: 3, name: 'O3', role: 'CITIZEN', word: 'Pizza' },
  ];
  assert.equal(checkPostEliminationWinner(players, [0]), 'CITIZENS');
  assert.equal(checkPostEliminationWinner(players, [1, 2]), 'IMPOSTORS');
  assert.equal(checkPostEliminationWinner(players, [1]), null);
});

test('resolveVotingRound respects priority order: guess win, guess miss, tie, jester, sheriff, elimination', () => {
  const players: AssignedPlayer[] = [
    { index: 0, name: 'Imp', role: 'IMPOSTOR', word: 'Placek' },
    { index: 1, name: 'Par', role: 'PARANOID', word: 'Placek' },
    { index: 2, name: 'Błaz', role: 'JESTER', word: 'Pizza' },
    { index: 3, name: 'Szeryf', role: 'SHERIFF', word: 'Pizza' },
    { index: 4, name: 'O1', role: 'CITIZEN', word: 'Pizza' },
  ];

  // 1. Impostor declared word guess takes priority over votes -> GUESS_PENDING
  const guessPending = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 1, targetIndex: 0 },
      { voterIndex: 2, targetIndex: 0 },
      { voterIndex: 3, targetIndex: 0 },
      { voterIndex: 4, targetIndex: 0 },
    ],
    guessDeclarations: [{ playerIndex: 0, playerName: 'Imp' }],
  });
  assert.equal(guessPending.kind, 'GUESS_PENDING');
  assert.deepEqual(guessPending.declarations, [
    { playerIndex: 0, playerName: 'Imp' },
  ]);

  // 2a. All chose "Gramy dalej" -> CONTINUE_WIN
  const allContinue = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 0, targetIndex: null },
      { voterIndex: 1, targetIndex: null },
    ],
    guessDeclarations: [],
  });
  assert.equal(allContinue.kind, 'CONTINUE_WIN');

  // 2b. "Gramy dalej" gets strictly more votes than any player -> CONTINUE_WIN
  const continueMajority = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 0, targetIndex: null },
      { voterIndex: 1, targetIndex: null },
      { voterIndex: 2, targetIndex: null },
      { voterIndex: 3, targetIndex: 4 },
    ],
    guessDeclarations: [],
  });
  assert.equal(continueMajority.kind, 'CONTINUE_WIN');

  // 2c. Tie between "Gramy dalej" and player(s) -> CONTINUE_TIE (priority for "Gramy dalej")
  const continueTie = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 0, targetIndex: null },
      { voterIndex: 1, targetIndex: null },
      { voterIndex: 2, targetIndex: 4 },
      { voterIndex: 3, targetIndex: 4 },
    ],
    guessDeclarations: [],
  });
  assert.equal(continueTie.kind, 'CONTINUE_TIE');
  assert.deepEqual(continueTie.tiedIndices, [4]);

  // 2d. Zero votes edge case -> NO_VOTES
  const noVotes = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [],
    guessDeclarations: [],
  });
  assert.equal(noVotes.kind, 'NO_VOTES');

  // 3. Tie between players strictly above "Gramy dalej" -> TIE (runoff)
  const tie = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 0, targetIndex: 4 },
      { voterIndex: 1, targetIndex: 4 },
      { voterIndex: 2, targetIndex: 2 },
      { voterIndex: 3, targetIndex: 2 },
      { voterIndex: 4, targetIndex: null },
    ],
    guessDeclarations: [],
  });
  assert.equal(tie.kind, 'TIE');

  // 3b. Tie during runoff -> RUNOFF_TIE (no elimination, advance to next round)
  const runoffTie = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 0, targetIndex: 4 },
      { voterIndex: 1, targetIndex: 4 },
      { voterIndex: 2, targetIndex: 2 },
      { voterIndex: 3, targetIndex: 2 },
    ],
    guessDeclarations: [],
    isRunoff: true,
  });
  assert.equal(runoffTie.kind, 'RUNOFF_TIE');
  assert.deepEqual(runoffTie.tiedIndices, [2, 4]);

  // 4. Jester voted out (strictly more than "Gramy dalej" and others) -> instant JESTER_WIN
  const jesterWin = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 0, targetIndex: 2 },
      { voterIndex: 1, targetIndex: 2 },
      { voterIndex: 3, targetIndex: 4 },
      { voterIndex: 4, targetIndex: null },
    ],
    guessDeclarations: [],
  });
  assert.equal(jesterWin.kind, 'JESTER_WIN');
  assert.equal(jesterWin.winner, 'JESTER');

  // 5. Sheriff voted out with unused shot -> SHERIFF_PROMPT
  const sheriffPrompt = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 0, targetIndex: 3 },
      { voterIndex: 1, targetIndex: 3 },
    ],
    guessDeclarations: [],
  });
  assert.equal(sheriffPrompt.kind, 'SHERIFF_PROMPT');

  // 5b. Sheriff voted out AFTER shot was already used -> normal ELIMINATION (no second shot)
  const sheriffNoSecondShot = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: true,
    votes: [
      { voterIndex: 0, targetIndex: 3 },
      { voterIndex: 1, targetIndex: 3 },
    ],
    guessDeclarations: [],
  });
  assert.equal(sheriffNoSecondShot.kind, 'ELIMINATION');
  assert.equal(sheriffNoSecondShot.eliminatedPlayer.index, 3);
});

test('resolveVotingRound after missed Impostor guess still tallies standard votes properly', () => {
  const players: AssignedPlayer[] = [
    { index: 0, name: 'Imp', role: 'IMPOSTOR', word: 'Placek' },
    { index: 1, name: 'Par', role: 'PARANOID', word: 'Placek' },
    { index: 2, name: 'Błaz', role: 'JESTER', word: 'Pizza' },
    { index: 3, name: 'O1', role: 'CITIZEN', word: 'Pizza' },
    { index: 4, name: 'O2', role: 'CITIZEN', word: 'Pizza' },
  ];

  // Imp missed (last living threat because Par is already out), BUT Jester got most votes -> Jester wins!
  const jesterBeatsCitizens = resolveVotingRound({
    players,
    eliminatedIndices: [1],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 1, targetIndex: 2 },
      { voterIndex: 3, targetIndex: 2 },
      { voterIndex: 4, targetIndex: 0 },
    ],
    guessDeclarations: [],
    missedGuesserIndices: [0],
  });
  assert.equal(jesterBeatsCitizens.kind, 'JESTER_WIN');
  assert.equal(jesterBeatsCitizens.winner, 'JESTER');
  assert.deepEqual(jesterBeatsCitizens.nextEliminated, [0, 1, 2]);

  // Imp missed (last threat), and voters voted for Imp (not Jester) -> Citizens win via POST_MISS_RESULT!
  const sameMissedCitizensWin = resolveVotingRound({
    players,
    eliminatedIndices: [1],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 2, targetIndex: 0 },
      { voterIndex: 3, targetIndex: 0 },
      { voterIndex: 4, targetIndex: 2 },
    ],
    guessDeclarations: [],
    missedGuesserIndices: [0],
  });
  assert.equal(sameMissedCitizensWin.kind, 'POST_MISS_RESULT');
  assert.equal(sameMissedCitizensWin.winner, 'CITIZENS');
  assert.equal(sameMissedCitizensWin.votedSameMissed, true);
  assert.deepEqual(sameMissedCitizensWin.nextEliminated, [0, 1]);

  // Imp missed (last threat), and voters chose "Gramy dalej" -> Citizens still win!
  const continueButNoThreats = resolveVotingRound({
    players,
    eliminatedIndices: [1],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 2, targetIndex: null },
      { voterIndex: 3, targetIndex: null },
    ],
    guessDeclarations: [],
    missedGuesserIndices: [0],
  });
  assert.equal(continueButNoThreats.kind, 'POST_MISS_RESULT');
  assert.equal(continueButNoThreats.winner, 'CITIZENS');

  // Imp missed while Paranoid is still alive, voters chose "Gramy dalej" -> CONTINUE_WIN (game continues)
  const continueWithParanoid = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 1, targetIndex: null },
      { voterIndex: 2, targetIndex: null },
      { voterIndex: 3, targetIndex: 4 },
    ],
    guessDeclarations: [],
    missedGuesserIndices: [0],
  });
  assert.equal(continueWithParanoid.kind, 'CONTINUE_WIN');
});

test('resolveVotingRound resolves priority between voted-out Sheriff and Impostor word guess declaration', () => {
  const players: AssignedPlayer[] = [
    { index: 0, name: 'Imp', role: 'IMPOSTOR', word: 'Placek' },
    { index: 1, name: 'Par', role: 'PARANOID', word: 'Placek' },
    { index: 2, name: 'Szeryf', role: 'SHERIFF', word: 'Pizza' },
    { index: 3, name: 'Surv', role: 'SURVIVOR', word: 'Pizza' },
    { index: 4, name: 'O1', role: 'CITIZEN', word: 'Pizza' },
  ];

  // Case A: Guess declaration always takes absolute priority over Sheriff vote
  const guessFirst = resolveVotingRound({
    players,
    eliminatedIndices: [1],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 1, targetIndex: 2 },
      { voterIndex: 3, targetIndex: 2 },
      { voterIndex: 4, targetIndex: 2 },
    ],
    guessDeclarations: [{ playerIndex: 0, playerName: 'Imp' }],
  });
  assert.equal(guessFirst.kind, 'GUESS_PENDING');

  // Case B1: Impostor missed AND was the last living threat (Paranoid already out) ->
  // Citizens win immediately; Sheriff does NOT get a shot prompt and is NOT eliminated!
  const lastThreatMissedNoSheriffShot = resolveVotingRound({
    players,
    eliminatedIndices: [1],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 3, targetIndex: 2 },
      { voterIndex: 4, targetIndex: 2 },
    ],
    guessDeclarations: [],
    missedGuesserIndices: [0],
  });
  assert.equal(lastThreatMissedNoSheriffShot.kind, 'POST_MISS_RESULT');
  assert.equal(lastThreatMissedNoSheriffShot.winner, 'CITIZENS');
  assert.deepEqual(lastThreatMissedNoSheriffShot.nextEliminated, [0, 1]);

  // Also ensure Survivor is NOT needlessly eliminated when last threat missed
  const lastThreatMissedSurvivorSafe = resolveVotingRound({
    players,
    eliminatedIndices: [1],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 2, targetIndex: 3 },
      { voterIndex: 4, targetIndex: 3 },
    ],
    guessDeclarations: [],
    missedGuesserIndices: [0],
  });
  assert.equal(lastThreatMissedSurvivorSafe.kind, 'POST_MISS_RESULT');
  assert.equal(lastThreatMissedSurvivorSafe.winner, 'CITIZENS');
  assert.deepEqual(lastThreatMissedSurvivorSafe.nextEliminated, [0, 1]);

  // Case B2: Impostor missed BUT Paranoid is still alive -> Sheriff prompt triggers normally
  const threatRemainsSheriffShoots = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: false,
    votes: [
      { voterIndex: 1, targetIndex: 2 },
      { voterIndex: 3, targetIndex: 2 },
      { voterIndex: 4, targetIndex: 2 },
    ],
    guessDeclarations: [],
    missedGuesserIndices: [0],
  });
  assert.equal(threatRemainsSheriffShoots.kind, 'SHERIFF_PROMPT');
  assert.equal(threatRemainsSheriffShoots.sheriffPlayer.index, 2);

  // Case B2b: Same as B2, but Sheriff already used the shot -> normal elimination
  const threatRemainsSheriffShotSpent = resolveVotingRound({
    players,
    eliminatedIndices: [],
    sheriffShotUsed: true,
    votes: [
      { voterIndex: 1, targetIndex: 2 },
      { voterIndex: 3, targetIndex: 2 },
      { voterIndex: 4, targetIndex: 2 },
    ],
    guessDeclarations: [],
    missedGuesserIndices: [0],
  });
  assert.equal(threatRemainsSheriffShotSpent.kind, 'ELIMINATION');
  assert.equal(threatRemainsSheriffShotSpent.eliminatedPlayer.index, 2);
});

test('getRecommendedRoleChances and resolveSpecialRolesConfigForMode scale accurately by player and impostor count', () => {
  assert.equal(sanitizeRoleMode('invalid'), 'recommended');
  assert.equal(sanitizeRoleMode('classic'), 'classic');
  assert.equal(sanitizeRoleMode('custom'), 'custom');

  // < 4 players: all 0%
  assert.deepEqual(getRecommendedRoleChances(3, 1), {
    paranoid: 0,
    sheriff: 0,
    jester: 0,
    survivor: 0,
    minion: 0,
  });

  // 4-5 players
  assert.deepEqual(getRecommendedRoleChances(4, 1), {
    paranoid: 10,
    sheriff: 35,
    jester: 30,
    survivor: 25,
    minion: 0,
  });
  assert.deepEqual(getRecommendedRoleChances(5, 2), {
    paranoid: 10,
    sheriff: 35,
    jester: 30,
    survivor: 25,
    minion: 30,
  });

  // 6-7 players
  assert.deepEqual(getRecommendedRoleChances(6, 1), {
    paranoid: 30,
    sheriff: 60,
    jester: 50,
    survivor: 45,
    minion: 0,
  });
  assert.deepEqual(getRecommendedRoleChances(7, 2), {
    paranoid: 30,
    sheriff: 60,
    jester: 50,
    survivor: 45,
    minion: 30,
  });

  // 8+ players
  assert.deepEqual(getRecommendedRoleChances(8, 1), {
    paranoid: 50,
    sheriff: 90,
    jester: 70,
    survivor: 65,
    minion: 0,
  });
  assert.deepEqual(getRecommendedRoleChances(10, 2), {
    paranoid: 50,
    sheriff: 90,
    jester: 70,
    survivor: 65,
    minion: 50,
  });

  const customConfig = {
    jester: { enabled: true, chance: 80 },
    survivor: { enabled: false, chance: 20 },
    paranoid: { enabled: true, chance: 15 },
    sheriff: { enabled: true, chance: 100 },
    minion: { enabled: false, chance: 40 },
  };

  // Classic: all disabled (0%)
  const classicResolved = resolveSpecialRolesConfigForMode({
    roleMode: 'classic',
    playerCount: 8,
    impostorCount: 2,
    customConfig,
  });
  assert.ok(Object.values(classicResolved).every((r) => !r.enabled && r.chance === 0));

  // Recommended: live values ignoring customConfig
  const recResolved = resolveSpecialRolesConfigForMode({
    roleMode: 'recommended',
    playerCount: 6,
    impostorCount: 2,
    customConfig,
  });
  assert.equal(recResolved.sheriff.enabled, true);
  assert.equal(recResolved.sheriff.chance, 60);
  assert.equal(recResolved.minion.enabled, true);
  assert.equal(recResolved.minion.chance, 30);

  // Custom: preserves manual config
  const customResolved = resolveSpecialRolesConfigForMode({
    roleMode: 'custom',
    playerCount: 6,
    impostorCount: 2,
    customConfig,
  });
  assert.deepEqual(customResolved, customConfig);
});

test('randomInt, fisherYatesShuffle, and createRound assign roles uniformly and independently while preserving pass-phone order', () => {
  for (let i = 0; i < 200; i++) {
    const val = randomInt(7);
    assert.ok(Number.isInteger(val) && val >= 0 && val < 7);
  }
  assert.equal(randomInt(1), 0);

  const original = [0, 1, 2, 3, 4];
  const shuffled = fisherYatesShuffle(original);
  assert.deepEqual(original, [0, 1, 2, 3, 4]);
  assert.deepEqual([...shuffled].sort((a, b) => a - b), [0, 1, 2, 3, 4]);

  const pool = buildPoolFromCategories(SAMPLE_CATEGORIES);
  const names = ['Ala', 'Bartek', 'Celina', 'Dawid'];
  const counts = [0, 0, 0, 0];
  const rounds = 4000;

  for (let r = 0; r < rounds; r++) {
    const { round } = createRound({
      roundNumber: r + 1,
      playerNames: names,
      impostorCount: 1,
      pool,
      usedPairIds: [],
    });
    // Pass-phone order must always match original indices and names
    assert.deepEqual(
      round.players.map((p) => p.index),
      [0, 1, 2, 3]
    );
    assert.deepEqual(
      round.players.map((p) => p.name),
      names
    );
    assert.equal(round.impostorIndices.length, 1);
    counts[round.impostorIndices[0]] += 1;
  }

  // Expected: 1000 each (25%); check generous sanity band [800, 1200] (std dev ~27.4)
  for (const c of counts) {
    assert.ok(c >= 800 && c <= 1200, `Unexpected distribution count: ${c}`);
  }
});

