import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canEnterFinalPortal,
  canStartZoneQuiz,
  clampPlayerPosition,
  collectKnowledge,
  completeFinalPuzzle,
  completeZoneQuiz,
  createInitialProgress,
  deserializeSave,
  evaluateQuizAnswers,
  getCurrentObjectiveText,
  getZoneAtPosition,
  getZoneKnowledgeCount,
  serializeSave,
} from './gameState';
import { ZONE_QUIZZES } from '../data/content.js';

test('knowledge collection deduplicates and unlocks zone quiz after 3 cards', () => {
  let state = createInitialProgress();
  assert.equal(canStartZoneQuiz(state, 'zona_1'), false);

  state = collectKnowledge(state, 'k1_pusat_info');
  state = collectKnowledge(state, 'k1_pusat_info'); // duplicate ignored
  state = collectKnowledge(state, 'k2_replika_lukisan');
  assert.equal(getZoneKnowledgeCount(state, 'zona_1'), 2);
  assert.equal(canStartZoneQuiz(state, 'zona_1'), false);

  state = collectKnowledge(state, 'k3_manusia_maros');
  assert.equal(getZoneKnowledgeCount(state, 'zona_1'), 3);
  assert.equal(canStartZoneQuiz(state, 'zona_1'), true);
});

test('zone quiz requires score >= 3/4 to grant Serpihan and unlock next zone', () => {
  const state = createInitialProgress();
  const questions = ZONE_QUIZZES.zona_1.questions;

  // Fail with 2/4
  const wrongHalf = questions.map((q, idx) => (idx < 2 ? q.correctIndex : (q.correctIndex + 1) % 4));
  const failEval = evaluateQuizAnswers(questions, wrongHalf);
  assert.equal(failEval.score, 2);
  assert.equal(failEval.passed, false);

  const failOutcome = completeZoneQuiz(state, 'zona_1', failEval.score);
  assert.equal(failOutcome.passed, false);
  assert.equal(failOutcome.nextState.serpihanCollected.length, 0);
  assert.equal(failOutcome.nextState.unlockedZone, 1);

  // Pass with 3/4
  const passEval = evaluateQuizAnswers(
    questions,
    questions.map((q, idx) => (idx < 3 ? q.correctIndex : (q.correctIndex + 1) % 4)),
  );
  assert.equal(passEval.score, 3);
  assert.equal(passEval.passed, true);

  const passOutcome = completeZoneQuiz(failOutcome.nextState, 'zona_1', passEval.score);
  assert.equal(passOutcome.passed, true);
  assert.deepEqual(passOutcome.nextState.serpihanCollected, ['zona_1']);
  assert.equal(passOutcome.nextState.unlockedZone, 2);
  assert.equal(passOutcome.newlyUnlockedZone, 2);
});

test('final portal requires all 4 Serpihan Pesan and records completion', () => {
  let state = createInitialProgress();
  assert.equal(canEnterFinalPortal(state), false);

  for (const z of ['zona_1', 'zona_2', 'zona_3']) {
    state = completeZoneQuiz(state, z, 4).nextState;
  }
  assert.equal(canEnterFinalPortal(state), false);

  state = completeZoneQuiz(state, 'zona_4', 3).nextState;
  assert.equal(canEnterFinalPortal(state), true);
  assert.match(getCurrentObjectiveText(state), /Portal Cahaya/);

  state = completeFinalPuzzle(state, 5);
  assert.equal(state.gameCompleted, true);
  assert.equal(state.finalPuzzleScore, 5);
});

test('barrier collision prevents entering locked zone and opens when unlocked', () => {
  // Barrier 1->2 is at x = -8
  const blocked = clampPlayerPosition(-10, 0, -5, 0, 1);
  assert.ok(blocked.x < -8);
  assert.equal(blocked.blockedByBarrier, 2);

  const allowed = clampPlayerPosition(-10, 0, -5, 0, 2);
  assert.equal(allowed.x, -5);
  assert.equal(allowed.blockedByBarrier, null);
});

test('staircase elevation smoothly climbs from y=0 in Zone 3 to y=4.5 in Zone 4', () => {
  const bottom = clampPlayerPosition(45, 0, 47, 0, 4);
  assert.equal(bottom.y, 0);

  const mid = clampPlayerPosition(47, 0, 52, 0, 4);
  assert.ok(mid.y > 2.0 && mid.y < 2.5);

  const top = clampPlayerPosition(55, 0, 58, 0, 4);
  assert.equal(top.y, 4.5);
  assert.equal(getZoneAtPosition(58).id, 'zona_4');
});

test('save serialization roundtrip preserves progress cleanly', () => {
  let state = createInitialProgress();
  state = collectKnowledge(state, 'k1_pusat_info');
  state = completeZoneQuiz(state, 'zona_1', 4).nextState;
  state.playerPos = { x: 4, y: 0, z: 2 };

  const raw = serializeSave(state);
  const restored = deserializeSave(raw);
  assert.ok(restored);
  assert.equal(restored.unlockedZone, 2);
  assert.deepEqual(restored.discoveredKnowledge, ['k1_pusat_info']);
  assert.deepEqual(restored.serpihanCollected, ['zona_1']);
  assert.equal(restored.playerPos.x, 4);
  assert.equal(deserializeSave('corrupted json{'), null);
});
