import assert from 'node:assert/strict';
import test from 'node:test';
import { createInitialGameState } from '../core/GameState';
import { getActiveLevelQuests } from './QuestManager';
import { isStoryPuzzleSolution, STORY_PUZZLE_SOLUTIONS } from './StoryPuzzles';
import { advanceStoryAct, canCompleteStoryObjective, completeStoryObjective, evaluateStoryEnding, GUARDIAN_ENDING_FRAGMENTS, setStoryEnding } from './StoryProgression';

test('the prologue objective chain must be completed before Act 2', () => {
  const state = createInitialGameState('explorer', 0);
  assert.equal(state.currentAct, 1);
  assert.equal(advanceStoryAct(state, 2), false);
  for (const id of ['camp_notebook', 'camp_compass', 'camp_map', 'camp_uv', 'camp_red_hand', 'camp_baco_permit']) {
    assert.equal(canCompleteStoryObjective(state, id), true);
    assert.equal(completeStoryObjective(state, id), true);
  }
  assert.equal(advanceStoryAct(state, 2), true);
  assert.equal(canCompleteStoryObjective(state, 'camp_notebook'), false);
});

test('only active story objectives appear on the HUD', () => {
  const state = createInitialGameState('explorer', 0);
  const labels = getActiveLevelQuests(state).map((objective) => objective.title).join(' ');
  assert.match(labels, /jurnal terakhir Profesor Hadi/);
  assert.doesNotMatch(labels, /FYI|riset|sampel|museum|arsip lama/i);
});

test('endings have explicit mutually exclusive conditions', () => {
  assert.equal(evaluateStoryEnding({ decision: 'seal', rescuedProfessor: true, historyFragments: [...GUARDIAN_ENDING_FRAGMENTS], ritualSequenceCorrect: true, timedPuzzleFailed: false }), 'guardian');
  assert.equal(evaluateStoryEnding({ decision: 'seal', rescuedProfessor: true, historyFragments: ['a', 'b', 'c'], ritualSequenceCorrect: true, timedPuzzleFailed: false }), 'escape');
  assert.equal(evaluateStoryEnding({ decision: 'escape', rescuedProfessor: true, historyFragments: [], ritualSequenceCorrect: false, timedPuzzleFailed: false }), 'escape');
  assert.equal(evaluateStoryEnding({ decision: 'take_relic', rescuedProfessor: true, historyFragments: [...GUARDIAN_ENDING_FRAGMENTS], ritualSequenceCorrect: true, timedPuzzleFailed: false }), 'karst_wrath');
  const state = createInitialGameState('explorer', 4);
  state.rescuedProfessor = true;
  state.collectedHistoryFragments = [...GUARDIAN_ENDING_FRAGMENTS];
  state.ritualSequenceCorrect = true;
  assert.equal(setStoryEnding(state, 'seal'), 'guardian');
  assert.equal(setStoryEnding(state, 'escape'), null);
  assert.equal(state.endingType, 'guardian');
});

test('guardian ending requires each named clue and the professor rescue', () => {
  const fragments = [...GUARDIAN_ENDING_FRAGMENTS];
  assert.equal(evaluateStoryEnding({ decision: 'seal', rescuedProfessor: false, historyFragments: fragments, ritualSequenceCorrect: true, timedPuzzleFailed: false }), 'karst_wrath');
  assert.equal(evaluateStoryEnding({ decision: 'seal', rescuedProfessor: true, historyFragments: fragments.slice(1), ritualSequenceCorrect: true, timedPuzzleFailed: false }), 'escape');
  assert.equal(evaluateStoryEnding({ decision: 'seal', rescuedProfessor: true, historyFragments: [...fragments, fragments[0]], ritualSequenceCorrect: true, timedPuzzleFailed: false }), 'guardian');
  assert.equal(evaluateStoryEnding({ decision: 'seal', rescuedProfessor: true, historyFragments: fragments, ritualSequenceCorrect: true, timedPuzzleFailed: true }), 'karst_wrath');
});

test('story puzzles accept the clue-backed sequence and reject an incorrect input', () => {
  assert.equal(isStoryPuzzleSolution('story_symbol_sequence', [...STORY_PUZZLE_SOLUTIONS.story_symbol_sequence]), true);
  assert.equal(isStoryPuzzleSolution('story_symbol_sequence', ['boar', 'hand', 'hand', 'sun']), false);
  assert.equal(isStoryPuzzleSolution('story_acoustic_sequence', ['drop', 'low']), false);
});
