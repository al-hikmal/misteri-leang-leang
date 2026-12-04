import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateScoreAward,
  canUnlockLevel1Gate,
  computeCompassHeadingDegrees,
  createInitialGameState,
  getCardinalLabel,
} from './GameState';
import { deserializeSaveEnvelope, serializeSaveEnvelope } from '../systems/SaveManager';
import { validateModManifestJson } from '../dlc/ModLoader';

test('createInitialGameState initializes Level 1 with equipment and verified intro journal', () => {
  const state = createInitialGameState('explorer', 1);
  assert.equal(state.currentLevel, 1);
  assert.equal(state.hasMap, false);
  assert.equal(state.gateUnlocked, false);
  assert.ok(state.inventory.some((i) => i.id === 'field_flashlight'));
  assert.ok(state.journalEntries.some((j) => j.classification === 'Fakta Arkeologi Terverifikasi'));
});

test('difficulty score multipliers scale awards accurately', () => {
  assert.equal(calculateScoreAward(100, 'explorer'), 100);
  assert.equal(calculateScoreAward(100, 'hard'), 135);
  assert.equal(calculateScoreAward(100, 'nightmare'), 175);
  assert.equal(calculateScoreAward(100, 'hardcore'), 225);
});

test('gate unlocks only after collecting research map and solving Level 1 gate seal puzzle', () => {
  assert.equal(canUnlockLevel1Gate({ hasMap: false, solvedPuzzleIds: [] }), false);
  assert.equal(canUnlockLevel1Gate({ hasMap: true, solvedPuzzleIds: [] }), false);
  assert.equal(canUnlockLevel1Gate({ hasMap: false, solvedPuzzleIds: ['puzzle_l1_gate_seal'] }), false);
  assert.equal(canUnlockLevel1Gate({ hasMap: true, solvedPuzzleIds: ['puzzle_l1_gate_seal'] }), true);
});

test('compass heading maps yaw radians to 0-360 cardinal bearings', () => {
  assert.equal(Math.round(computeCompassHeadingDegrees(0)), 0);
  assert.equal(getCardinalLabel(0), 'U');
  assert.equal(getCardinalLabel(90), 'T');
  assert.equal(getCardinalLabel(180), 'S');
  assert.equal(getCardinalLabel(270), 'B');
});

test('save serialization round-trips safely and merges defaults', () => {
  const initial = createInitialGameState('hard', 1);
  initial.hasMap = true;
  initial.score = 250;
  const serialized = serializeSaveEnvelope(initial, '2026-11-25T09:00:00Z');
  const restored = deserializeSaveEnvelope(serialized);
  assert.ok(restored);
  assert.equal(restored.state.currentDifficulty, 'hard');
  assert.equal(restored.state.hasMap, true);
  assert.equal(restored.state.score, 250);
  assert.equal(deserializeSaveEnvelope('{bad-json'), null);
});

test('mod loader rejects arbitrary script fields and accepts valid JSON manifest', () => {
  const bad = validateModManifestJson(JSON.stringify({ id: 'x', name: 'Bad', category: 'level', script: 'alert(1)' }));
  assert.equal(bad.valid, false);

  const good = validateModManifestJson(
    JSON.stringify({ id: 'maros-audio', name: 'Suara Rimba Maros', category: 'audio', type: 'mod' }),
  );
  assert.equal(good.valid, true);
  assert.equal(good.manifest?.id, 'maros-audio');
});
