import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from '../core/GameState';
import { computeLevel3GroundHeight } from '../player/Collision';
import {
  ARTIFACTS_CATALOG,
  evaluateAndApplyArtifactAnalysis,
} from './ArtifactSystem';
import { computeExpeditionEvaluation } from './EvaluationSystem';
import { buildPuzzleForDifficulty, evaluatePuzzleStage } from './PuzzleEngine';
import { validateObjectivePrerequisites } from './QuestManager';
import { RESEARCH_SAMPLES } from './ResearchSystem';
import {
  applyPersistentArchiveProfile,
  deserializeSaveEnvelope,
  extractPersistentArchiveProfile,
  serializeSaveEnvelope,
} from './SaveManager';

test('artifact analysis validates material, era, and fact/fiction classification and unlocks museum entries', () => {
  const state = createInitialGameState('hardcore', 3);
  state.score = 200;
  const mortar = ARTIFACTS_CATALOG.find((a) => a.id === 'art_ochre_mortar')!;

  // Cannot analyze before collecting
  assert.equal(
    evaluateAndApplyArtifactAnalysis(
      state,
      mortar.id,
      mortar.correctMaterialIndex,
      mortar.correctEraIndex,
      mortar.classification,
    ).success,
    false,
  );

  // Collect artifact, then fail classification -> increments researchMistakesTotal & hardcore penalty
  state.collectedArtifactIds.push(mortar.id);
  const wrongClass = evaluateAndApplyArtifactAnalysis(
    state,
    mortar.id,
    mortar.correctMaterialIndex,
    mortar.correctEraIndex,
    'Catatan Ekspedisi (Fiksi)',
  );
  assert.equal(wrongClass.success, false);
  assert.equal(state.researchMistakesTotal, 1);
  assert.equal(state.score, 175);

  // Succeed with all 3 attributes correct
  const ok = evaluateAndApplyArtifactAnalysis(
    state,
    mortar.id,
    mortar.correctMaterialIndex,
    mortar.correctEraIndex,
    mortar.classification,
  );
  assert.equal(ok.success, true);
  assert.ok(state.analyzedArtifactIds.includes(mortar.id));
  assert.ok(state.unlockedMuseumIds.includes(mortar.id));
});

test('evaluation system computes Rank S for high precision & completeness and penalizes mistakes', () => {
  const clean = createInitialGameState('hard', 3);
  clean.collectedResearchItems = Array.from({ length: 12 }, (_, i) => `item_${i}`);
  clean.analyzedSampleIds = RESEARCH_SAMPLES.map((s) => s.id);
  clean.analyzedArtifactIds = ARTIFACTS_CATALOG.map((a) => a.id);
  clean.collectedFragments = ['JEJAK', 'KEHIDUPAN', 'KETERAMPILAN', 'AMANAH'];
  clean.discoveredHiddenRoutes = ['route_l2_spring_fissure', 'route_l3_lost_sanctum'];
  clean.solvedPuzzleIds = ['puzzle_l3_lost_archive'];
  clean.archaeologistChallengeCompleted = true;

  const evalS = computeExpeditionEvaluation(clean);
  assert.equal(evalS.precisionScore, 100);
  assert.equal(evalS.completenessScore, 100);
  assert.equal(evalS.rank, 'S');

  // Introduce mistakes and hints -> precision drops cleanly
  const sloppy = createInitialGameState('explorer', 3);
  sloppy.puzzleMistakesTotal = 8;
  sloppy.researchMistakesTotal = 4;
  sloppy.hintsUsed = 5;
  sloppy.solvedPuzzleIds = ['puzzle_l3_lost_archive'];
  const evalSloppy = computeExpeditionEvaluation(sloppy);
  assert.ok(evalSloppy.precisionScore < 50);
  assert.equal(evalSloppy.rank, 'C');
});

test('replay puzzle variants produce distinct valid puzzle stages including Level 3 Archive & Challenge', () => {
  const v0 = buildPuzzleForDifficulty('puzzle_l1_gate_seal', 'explorer', 0);
  const v1 = buildPuzzleForDifficulty('puzzle_l1_gate_seal', 'explorer', 1);
  assert.notDeepEqual(v0.stages[0].expectedSolution, v1.stages[0].expectedSolution);
  assert.equal(evaluatePuzzleStage(v1.stages[0], v1.stages[0].expectedSolution).solved, true);

  const l3MainV0 = buildPuzzleForDifficulty('puzzle_l3_lost_archive', 'nightmare', 0);
  const l3MainV2 = buildPuzzleForDifficulty('puzzle_l3_lost_archive', 'nightmare', 2);
  assert.notDeepEqual(l3MainV0.stages[1].expectedSolution, l3MainV2.stages[1].expectedSolution);
  for (const st of l3MainV2.stages) {
    assert.equal(evaluatePuzzleStage(st, st.expectedSolution).solved, true);
  }

  const l3Chal = buildPuzzleForDifficulty('puzzle_l3_challenge_trial', 'hard', 1);
  assert.equal(l3Chal.stages.length, 3);
  for (const st of l3Chal.stages) {
    assert.equal(evaluatePuzzleStage(st, st.expectedSolution).solved, true);
  }
});

test('Level 3 prerequisite validation and ground elevation behave accurately', () => {
  const s3 = createInitialGameState('hard', 3);
  assert.equal(validateObjectivePrerequisites(s3, 'puzzle_l3_lost_archive').valid, false);

  s3.collectedResearchItems.push('l3_station_speleothem', 'l3_station_toalean');
  s3.analyzedSampleIds.push('sample_l3_speleothem', 'sample_l3_toalean');
  assert.equal(validateObjectivePrerequisites(s3, 'puzzle_l3_lost_archive').valid, false);

  s3.analyzedArtifactIds.push('art_ochre_mortar', 'art_speleothem_core');
  assert.equal(validateObjectivePrerequisites(s3, 'puzzle_l3_lost_archive').valid, true);

  assert.equal(computeLevel3GroundHeight(0, -2.5), 0.28);
  assert.ok(computeLevel3GroundHeight(-17, -1.5) < 0);
});

test('SaveManager round-trips endgame state and preserves persistent profile across replays', () => {
  const s = createInitialGameState('nightmare', 3);
  s.unlockedMuseumIds = ['art_ochre_mortar', 'art_archive_codex'];
  s.discoveredHiddenRoutes = ['route_l3_lost_sanctum'];
  s.archaeologistChallengeCompleted = true;
  s.replayVariants = { 0: 1, 1: 2, 2: 1, 3: 2 };
  s.levelClearStats = {
    3: { bestScore: 1420, bestRank: 'S', precision: 96, completeness: 92, clearCount: 1 },
  };

  const json = serializeSaveEnvelope(s, '2026-11-25T10:00:00Z');
  const restored = deserializeSaveEnvelope(json);
  assert.ok(restored !== null);
  assert.deepEqual(restored.state.unlockedMuseumIds, ['art_ochre_mortar', 'art_archive_codex']);
  assert.deepEqual(restored.state.discoveredHiddenRoutes, ['route_l3_lost_sanctum']);
  assert.equal(restored.state.archaeologistChallengeCompleted, true);
  assert.equal(restored.state.levelClearStats[3].bestRank, 'S');

  // Legacy v1 compatibility check
  const legacy = deserializeSaveEnvelope(
    JSON.stringify({ version: 1, savedAt: '2026-01-01', state: { currentLevel: 2 } }),
  );
  assert.ok(legacy !== null);
  assert.deepEqual(legacy.state.unlockedMuseumIds, []);
  assert.equal(legacy.state.researchMistakesTotal, 0);

  // Persistent profile survives New Game / Replay reset
  const profile = extractPersistentArchiveProfile(s);
  const nextRun = applyPersistentArchiveProfile(createInitialGameState('explorer', 1), profile);
  assert.deepEqual(nextRun.unlockedMuseumIds, ['art_ochre_mortar', 'art_archive_codex']);
  assert.equal(nextRun.archaeologistChallengeCompleted, true);
  assert.equal(nextRun.levelClearStats[3].bestScore, 1420);
});
