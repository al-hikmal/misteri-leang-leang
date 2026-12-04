import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState, getDifficultyConfig } from '../core/GameState';
import { consumeContextHint } from './HintSystem';
import { buildPuzzleForDifficulty, evaluatePuzzleStage } from './PuzzleEngine';
import { validateObjectivePrerequisites } from './QuestManager';
import {
  evaluateAndApplySampleAnalysis,
  getSampleOptionsForDifficulty,
  RESEARCH_SAMPLES,
} from './ResearchSystem';

test('all four difficulties materially vary gameplay rules', () => {
  const exp = getDifficultyConfig('explorer');
  const hard = getDifficultyConfig('hard');
  const nm = getDifficultyConfig('nightmare');
  const hc = getDifficultyConfig('hardcore');

  assert.equal(exp.hintsAvailable, 5);
  assert.equal(hard.hintsAvailable, 3);
  assert.equal(nm.hintsAvailable, 1);
  assert.equal(hc.hintsAvailable, 0);

  assert.ok(exp.batteryDrainMultiplier < hard.batteryDrainMultiplier);
  assert.ok(hard.batteryDrainMultiplier < nm.batteryDrainMultiplier);
  assert.ok(nm.batteryDrainMultiplier < hc.batteryDrainMultiplier);

  assert.equal(exp.startingBatteryCells, 2);
  assert.equal(hc.startingBatteryCells, 0);

  assert.equal(exp.showObjectiveMarkers, true);
  assert.equal(hard.showObjectiveMarkers, true);
  assert.equal(nm.showObjectiveMarkers, false);
  assert.equal(hc.showObjectiveMarkers, false);

  assert.equal(nm.mapRevealsUnvisited, false);
  assert.equal(hc.mapRevealsUnvisited, false);
});

test('progressive puzzle stage count and solutions scale with difficulty', () => {
  const pExp = buildPuzzleForDifficulty('puzzle_l1_gate_seal', 'explorer');
  const pHard = buildPuzzleForDifficulty('puzzle_l1_gate_seal', 'hard');
  const pNm = buildPuzzleForDifficulty('puzzle_l1_gate_seal', 'nightmare');
  const pHc = buildPuzzleForDifficulty('puzzle_l1_gate_seal', 'hardcore');

  assert.equal(pExp.stages.length, 2);
  assert.equal(pHard.stages.length, 3);
  assert.equal(pNm.stages.length, 3);
  assert.equal(pHc.stages.length, 4);

  // Verify sequence evaluation passes on exact order and fails on wrong order
  const seqStage = pExp.stages[0];
  assert.equal(evaluatePuzzleStage(seqStage, seqStage.expectedSolution).solved, true);
  assert.equal(evaluatePuzzleStage(seqStage, [...seqStage.expectedSolution].reverse()).solved, false);

  // Verify matching evaluation
  const matchStage = pExp.stages[1];
  assert.equal(evaluatePuzzleStage(matchStage, matchStage.expectedSolution).solved, true);
  assert.equal(evaluatePuzzleStage(matchStage, ['gua', 'gua', 'gua']).solved, false);
});

test('hint system enforces limits and locks completely on Hardcore', () => {
  const expState = createInitialGameState('explorer', 1);
  const res1 = consumeContextHint(expState);
  assert.equal(res1.used, true);
  assert.equal(res1.hintsRemaining, 4);

  const nmState = createInitialGameState('nightmare', 1);
  const nmRes1 = consumeContextHint(nmState, 'puzzle_l1_gate_seal', 0);
  assert.equal(nmRes1.used, true);
  assert.equal(nmRes1.hintsRemaining, 0);
  const nmRes2 = consumeContextHint(nmState, 'puzzle_l1_gate_seal', 0);
  assert.equal(nmRes2.used, false);

  const hcState = createInitialGameState('hardcore', 1);
  const hcRes = consumeContextHint(hcState);
  assert.equal(hcRes.used, false);
  assert.equal(hcRes.hintsRemaining, 0);
});

test('research system validates collected samples and penalizes errors on Hardcore', () => {
  const sample = RESEARCH_SAMPLES.find((s) => s.id === 'sample_l1_karst')!;
  assert.equal(getSampleOptionsForDifficulty(sample, 'explorer').length, 2);
  assert.equal(getSampleOptionsForDifficulty(sample, 'hard').length, 3);

  const hcState = createInitialGameState('hardcore', 1);
  hcState.score = 100;
  // Cannot analyze before collecting
  assert.equal(evaluateAndApplySampleAnalysis(hcState, sample.id, sample.correctOptionIndex).success, false);

  hcState.collectedSampleIds.push(sample.id);
  const wrong = evaluateAndApplySampleAnalysis(hcState, sample.id, 1);
  assert.equal(wrong.success, false);
  assert.equal(hcState.score, 75); // -25 hardcore penalty

  const right = evaluateAndApplySampleAnalysis(hcState, sample.id, sample.correctOptionIndex);
  assert.equal(right.success, true);
  assert.ok(hcState.analyzedSampleIds.includes(sample.id));
});

test('objective validation blocks premature progression across levels and difficulties', () => {
  const s1 = createInitialGameState('hard', 1);
  assert.equal(validateObjectivePrerequisites(s1, 'puzzle_l1_gate_seal').valid, false);

  s1.collectedResearchItems.push('l1_board_welcome', 'l1_board_rockart', 'l1_board_karst', 'l1_dark_carving');
  s1.hasMap = true;
  // Still missing 2 analyzed Level 1 samples on Hard
  assert.equal(validateObjectivePrerequisites(s1, 'puzzle_l1_gate_seal').valid, false);

  s1.analyzedSampleIds.push('sample_l1_karst', 'sample_l1_ochre');
  assert.equal(validateObjectivePrerequisites(s1, 'puzzle_l1_gate_seal').valid, true);

  // Passing the gate requires solving the gate seal puzzle as well
  assert.equal(validateObjectivePrerequisites(s1, 'l1_gate_pass').valid, false);
  s1.solvedPuzzleIds.push('puzzle_l1_gate_seal');
  assert.equal(validateObjectivePrerequisites(s1, 'l1_gate_pass').valid, true);

  // Level 2 Nightmare requires Station 3 (flashlight niche) even before counting total
  const s2 = createInitialGameState('nightmare', 2);
  s2.collectedResearchItems.push('l2_station_1', 'l2_station_2', 'l2_station_4', 'l2_station_5');
  s2.analyzedSampleIds.push('sample_l2_valley', 'sample_l2_hydrology', 'sample_l2_fauna', 'sample_l2_strata');
  assert.equal(validateObjectivePrerequisites(s2, 'puzzle_l2_karst_synthesis').valid, false);
  s2.collectedResearchItems.push('l2_station_3');
  assert.equal(validateObjectivePrerequisites(s2, 'puzzle_l2_karst_synthesis').valid, true);
});

test('Level 3 hint system directs explorer to exact Speleothem and Toalean station coordinates', () => {
  const s3 = createInitialGameState('hard', 3);
  s3.playerPosition = { x: 0, y: 0, z: 2.0, yaw: 0 };
  const h1 = consumeContextHint(s3);
  assert.equal(h1.used, true);
  assert.ok(h1.message.includes('Speleothem') && h1.message.includes('90°'), h1.message);

  s3.collectedResearchItems.push('l3_station_speleothem');
  s3.playerPosition = { x: 0, y: 0, z: 10.2, yaw: 0 };
  const h2 = consumeContextHint(s3);
  assert.equal(h2.used, true);
  assert.ok(h2.message.includes('Toalean') && h2.message.includes('270°'), h2.message);
});
