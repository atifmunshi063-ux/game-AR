import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyDamageToHealth,
  calculateScoreAward,
  canFireWeapon,
  computeAccuracy,
  consumeAmmo,
  generateRoomCode,
  getComboMultiplier,
  getLevelProgress,
  getPerformanceRank,
  getWaveConfig,
  isLandscapeViewport,
  isValidRoomCode,
  normalizeRoomCode,
  pickArchetype,
} from './rules';

test('combo multiplier scales cleanly and caps at 5x', () => {
  assert.equal(getComboMultiplier(0), 1);
  assert.equal(getComboMultiplier(1), 1);
  assert.equal(getComboMultiplier(2), 1.5);
  assert.equal(getComboMultiplier(5), 2);
  assert.equal(getComboMultiplier(8), 3);
  assert.equal(getComboMultiplier(12), 4);
  assert.equal(getComboMultiplier(25), 5);
});

test('score calculation applies combo multiplier and crit bonus', () => {
  assert.equal(calculateScoreAward(100, 1, false), 100);
  assert.equal(calculateScoreAward(100, 5, false), 200);
  assert.equal(calculateScoreAward(100, 5, true), 300);
  assert.equal(calculateScoreAward(150, 16, true), 1125);
});

test('weapon firing and ammo consumption respect unlimited and limited ammo', () => {
  assert.equal(canFireWeapon(0, true, false, 0), true);
  assert.equal(canFireWeapon(0, false, false, 0), false);
  assert.equal(canFireWeapon(6, false, true, 0), false);
  assert.equal(canFireWeapon(6, false, false, 0.05), false);
  assert.equal(canFireWeapon(6, false, false, 0), true);

  assert.equal(consumeAmmo(12, true), 12);
  assert.equal(consumeAmmo(12, false), 11);
  assert.equal(consumeAmmo(0, false), 0);
});

test('damage reduces health cleanly down to zero floor', () => {
  assert.equal(applyDamageToHealth(100, 18), 82);
  assert.equal(applyDamageToHealth(12, 24), 0);
});

test('survival wave progression ramps concurrency, speed, and enemy unlocks', () => {
  const wave1 = getWaveConfig(1, 'survival');
  const wave4 = getWaveConfig(4, 'survival');
  assert.ok(wave4.maxConcurrent > wave1.maxConcurrent);
  assert.ok(wave4.speedMultiplier > wave1.speedMultiplier);
  assert.ok(wave4.spawnIntervalSec < wave1.spawnIntervalSec);

  const wave1Charger = wave1.archetypeWeights.find((w) => w.archetype === 'heavy_charger');
  const wave4Charger = wave4.archetypeWeights.find((w) => w.archetype === 'heavy_charger');
  assert.equal(wave1Charger?.weight, 0);
  assert.ok((wave4Charger?.weight ?? 0) > 0);
});

test('pickArchetype returns deterministic weighted selection', () => {
  const weights = [
    { archetype: 'holo_target' as const, weight: 80 },
    { archetype: 'bonus_core' as const, weight: 20 },
  ];
  assert.equal(pickArchetype(weights, 0.1), 'holo_target');
  assert.equal(pickArchetype(weights, 0.95), 'bonus_core');
});

test('accuracy and performance rank compute cleanly', () => {
  assert.equal(computeAccuracy(0, 0), 0);
  assert.equal(computeAccuracy(15, 20), 75);
  assert.equal(getPerformanceRank(6000, 90), 'S');
  assert.equal(getPerformanceRank(400, 20), 'C');
});

test('landscape orientation and room code utilities validate cleanly', () => {
  assert.equal(isLandscapeViewport(844, 390), true);
  assert.equal(isLandscapeViewport(1440, 900), true);
  assert.equal(isLandscapeViewport(390, 844), false);

  const code = generateRoomCode(0.42);
  assert.equal(code.length, 6);
  assert.equal(isValidRoomCode(code), true);
  assert.equal(normalizeRoomCode('rs-74a!'), 'RS74A');
  assert.equal(isValidRoomCode('RS74'), false);

  const lvl = getLevelProgress(13450);
  assert.equal(lvl.level, 14);
  assert.equal(lvl.currentXp, 450);
  assert.equal(lvl.progressPct, 45);
});
