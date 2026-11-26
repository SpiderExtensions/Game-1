import test from 'node:test';
import assert from 'node:assert/strict';
import {
  UPGRADES,
  QUESTS,
  calculateComboMultiplier,
  calculateIslandRestorationPercent,
  canAffordUpgrade,
  computeGrowthRate,
  createInitialWorldState,
  deserializeSaveState,
  evaluateQuestProgress,
  getGroundHeightAt,
  isNightTime,
  isWalkablePosition,
  resolvePlayerMovement,
  serializeSaveState,
  stageFromProgress,
} from './logic';

test('combo multiplier scales cleanly and caps at 4x', () => {
  assert.equal(calculateComboMultiplier(0), 1);
  assert.equal(calculateComboMultiplier(1), 1);
  assert.equal(calculateComboMultiplier(2), 1.25);
  assert.equal(calculateComboMultiplier(5), 2);
  assert.equal(calculateComboMultiplier(20), 4);
});

test('weather and night modifiers boost appropriate plant growth', () => {
  const dryDayRate = computeGrowthRate('sunbell', 0, 'sunny', 0.28, 0, false);
  const wetDayRate = computeGrowthRate('sunbell', 1, 'sunny', 0.28, 0, false);
  const rainRate = computeGrowthRate('sunbell', 1, 'rain', 0.28, 0, false);
  assert.ok(wetDayRate > dryDayRate, 'hydrated plant grows faster');
  assert.ok(rainRate > wetDayRate, 'rain accelerates plant growth');

  assert.equal(isNightTime(0.75), true);
  assert.equal(isNightTime(0.3), false);

  const moonDay = computeGrowthRate('moonpetal', 1, 'sunny', 0.3, 0, false);
  const moonNight = computeGrowthRate('moonpetal', 1, 'starlight', 0.75, 0, false);
  assert.ok(moonNight > moonDay, 'nocturnal plant grows faster at night');
});

test('stage transitions progress from seed to bloomed', () => {
  assert.equal(stageFromProgress(0), 'seed');
  assert.equal(stageFromProgress(0.3), 'sprout');
  assert.equal(stageFromProgress(0.7), 'bud');
  assert.equal(stageFromProgress(1.0), 'bloomed');
});

test('upgrade affordability respects resource costs and max level', () => {
  const canDef = UPGRADES.watering_can;
  assert.equal(canAffordUpgrade(canDef, 0, 8, 20), true);
  assert.equal(canAffordUpgrade(canDef, 0, 7, 20), false);
  assert.equal(canAffordUpgrade(canDef, canDef.maxLevel, 999, 999), false);
});

test('island collision prevents walking into void or locked bridges until unlocked', () => {
  const startCheck = isWalkablePosition(0, 2.5, ['meadow']);
  assert.equal(startCheck.walkable, true);
  assert.equal(startCheck.island, 'meadow');

  const lockedBridge = isWalkablePosition(18, -1, ['meadow']);
  assert.equal(lockedBridge.walkable, false);

  const unlockedBridge = isWalkablePosition(18, -1, ['meadow', 'ruins']);
  assert.equal(unlockedBridge.walkable, true);
  assert.equal(unlockedBridge.island, 'ruins');

  const pushed = resolvePlayerMovement(0, 2.5, 0, -7.5, ['meadow']);
  const distFromShrine = Math.hypot(pushed.x - 0, pushed.z - -7.5);
  assert.ok(distFromShrine >= 1.75 + 0.65 - 0.01, 'player is pushed outside static obstacle');
});

test('ground height is finite across islands and bridges', () => {
  assert.ok(Number.isFinite(getGroundHeightAt(0, 0)));
  assert.ok(Number.isFinite(getGroundHeightAt(18.5, -1)));
  assert.ok(Number.isFinite(getGroundHeightAt(-34, -2)));
});

test('restoration percentage, quests, and save serialization round-trip accurately', () => {
  const save = createInitialWorldState();
  assert.equal(calculateIslandRestorationPercent(save, 'meadow'), 0);

  save.plots[0].restored = true;
  save.weeds[0].cleared = true;
  save.stats.weedsCleared = 1;
  assert.ok(calculateIslandRestorationPercent(save, 'meadow') > 0);
  assert.equal(evaluateQuestProgress(save, QUESTS[1]), 1);

  const raw = serializeSaveState(save);
  const restored = deserializeSaveState(raw);
  assert.ok(restored !== null);
  assert.equal(restored.dew, save.dew);
  assert.equal(restored.plots[0].restored, true);
});
