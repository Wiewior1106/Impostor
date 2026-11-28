import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyRoundPoints,
  buildPoolFromCategories,
  clampImpostorCount,
  clampPlayerCount,
  createRound,
  getMaxImpostors,
  pickNextWordPair,
  resolvePlayerNames,
  sanitizeSelectedCategoryIds,
} from './engine';
import type { CategoryDefinition } from './types';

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

test('pickNextWordPair draws unused pairs without repeats until pool is exhausted', () => {
  const pool = buildPoolFromCategories(SAMPLE_CATEGORIES);
  const first = pickNextWordPair(pool, [], null, () => 0);
  assert.equal(first.cycleReset, false);
  assert.equal(first.nextUsedIds.length, 1);

  const second = pickNextWordPair(pool, first.nextUsedIds, first.pair.id, () => 0);
  assert.notEqual(second.pair.id, first.pair.id);
  assert.equal(second.nextUsedIds.length, 2);

  const third = pickNextWordPair(pool, second.nextUsedIds, second.pair.id, () => 0);
  assert.equal(third.nextUsedIds.length, 3);

  const fourth = pickNextWordPair(pool, third.nextUsedIds, third.pair.id, () => 0);
  assert.equal(fourth.cycleReset, true);
  assert.equal(fourth.nextUsedIds.length, 1);
  assert.notEqual(fourth.pair.id, third.pair.id);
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

test('applyRoundPoints awards +100 to winning impostors and +50 to winning citizens', () => {
  const pool = buildPoolFromCategories(SAMPLE_CATEGORIES);
  const { round } = createRound({
    roundNumber: 1,
    playerNames: ['Ala', 'Bartek', 'Celina', 'Dawid'],
    impostorCount: 1,
    pool,
    usedPairIds: [],
    rng: () => 0.5,
  });

  const baseScores = [0, 0, 0, 0];
  const afterImpostorWin = applyRoundPoints(baseScores, round.players, 'IMPOSTORS');
  round.players.forEach((p, idx) => {
    assert.equal(afterImpostorWin[idx], p.role === 'IMPOSTOR' ? 100 : 0);
  });

  const afterCitizenWin = applyRoundPoints(
    afterImpostorWin,
    round.players,
    'CITIZENS'
  );
  round.players.forEach((p, idx) => {
    assert.equal(afterCitizenWin[idx], p.role === 'IMPOSTOR' ? 100 : 50);
  });
});

test('createRound assigns optional JESTER with normal citizen word and awards +50 only to Jester on win', () => {
  const pool = buildPoolFromCategories(SAMPLE_CATEGORIES);
  const { round } = createRound({
    roundNumber: 1,
    playerNames: ['Ala', 'Bartek', 'Celina', 'Dawid'],
    impostorCount: 1,
    jesterEnabled: true,
    pool,
    usedPairIds: [],
    rng: () => 0.4,
  });

  const impostors = round.players.filter((p) => p.role === 'IMPOSTOR');
  const jesters = round.players.filter((p) => p.role === 'JESTER');
  const citizens = round.players.filter((p) => p.role === 'CITIZEN');

  assert.equal(impostors.length, 1);
  assert.equal(jesters.length, 1);
  assert.equal(citizens.length, 2);
  assert.equal(round.jesterIndex, jesters[0].index);
  assert.equal(jesters[0].word, round.wordPair.hasloGraczy);

  const afterJesterWin = applyRoundPoints([0, 0, 0, 0], round.players, 'JESTER');
  round.players.forEach((p, idx) => {
    assert.equal(afterJesterWin[idx], p.role === 'JESTER' ? 50 : 0);
  });
});
