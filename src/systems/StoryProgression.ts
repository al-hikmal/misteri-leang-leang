import type { FinalDecision, GameStateData, StoryEnding } from '../core/GameState';

export interface StoryObjective {
  id: string;
  act: GameStateData['currentAct'];
  title: string;
  requires: string[];
}

/** Clues that directly establish the Toala history required for the guardian ending. */
export const GUARDIAN_ENDING_FRAGMENTS = ['cap_tangan_merah', 'rekaman_hadi', 'ritual_toala'] as const;

/** Central objective graph. Runtime interactions complete these IDs; legacy research IDs are not used. */
export const STORY_OBJECTIVES: StoryObjective[] = [
  { id: 'camp_notebook', act: 1, title: 'Periksa jurnal terakhir Profesor Hadi', requires: [] },
  { id: 'camp_compass', act: 1, title: 'Periksa kompas tua', requires: ['camp_notebook'] },
  { id: 'camp_map', act: 1, title: 'Ambil peta topografi', requires: ['camp_compass'] },
  { id: 'camp_uv', act: 1, title: 'Ambil senter UV', requires: ['camp_map'] },
  { id: 'camp_red_hand', act: 1, title: 'Baca catatan Cap Tangan Merah', requires: ['camp_uv'] },
  { id: 'camp_baco_permit', act: 1, title: 'Minta izin kepada Daeng Baco', requires: ['camp_red_hand'] },
  { id: 'pettae_pig', act: 2, title: 'Amati lukisan babi rusa', requires: [] },
  { id: 'pettae_uv_scan', act: 2, title: 'Pindai cap tangan dengan senter UV', requires: ['pettae_pig'] },
  { id: 'pettae_symbols', act: 2, title: 'Cocokkan urutan simbol pada catatan', requires: ['pettae_uv_scan'] },
  { id: 'pettae_camera', act: 2, title: 'Periksa kamera terakhir Profesor Hadi', requires: ['pettae_symbols'] },
  { id: 'river_torches', act: 3, title: 'Nyalakan obor damar di lorong', requires: [] },
  { id: 'river_acoustic', act: 3, title: 'Buka pintu batu dengan gema stalaktit', requires: ['river_torches'] },
  { id: 'toala_vision', act: 3, title: 'Saksikan visi ritual Toala', requires: ['river_acoustic'] },
  { id: 'altar_rescue', act: 4, title: 'Selamatkan Profesor Hadi', requires: [] },
  { id: 'altar_final_puzzle', act: 4, title: 'Pecahkan teka-teki altar', requires: ['altar_rescue'] },
  { id: 'final_decision', act: 5, title: 'Tentukan nasib Relik Toala', requires: ['altar_final_puzzle'] },
];

export function getStoryObjectives(state: Pick<GameStateData, 'currentAct' | 'completedObjectives'>): StoryObjective[] {
  return STORY_OBJECTIVES.filter((objective) => objective.act === state.currentAct && !state.completedObjectives.includes(objective.id));
}

export function canCompleteStoryObjective(state: Pick<GameStateData, 'currentAct' | 'completedObjectives'>, id: string): boolean {
  const objective = STORY_OBJECTIVES.find((candidate) => candidate.id === id);
  return Boolean(objective && objective.act === state.currentAct && objective.requires.every((required) => state.completedObjectives.includes(required)));
}

export function completeStoryObjective(state: GameStateData, id: string): boolean {
  if (!canCompleteStoryObjective(state, id)) return false;
  if (!state.completedObjectives.includes(id)) state.completedObjectives.push(id);
  if (id === 'camp_baco_permit') state.hasResearchPermit = true;
  if (id === 'altar_rescue') state.rescuedProfessor = true;
  return true;
}

export function advanceStoryAct(state: GameStateData, nextAct: GameStateData['currentAct']): boolean {
  if (nextAct !== state.currentAct + 1) return false;
  const pending = STORY_OBJECTIVES.filter((objective) => objective.act === state.currentAct && !state.completedObjectives.includes(objective.id));
  if (pending.length > 0) return false;
  state.currentAct = nextAct;
  return true;
}

export function evaluateStoryEnding(input: {
  decision: FinalDecision;
  rescuedProfessor: boolean;
  historyFragments: readonly string[];
  ritualSequenceCorrect: boolean;
  timedPuzzleFailed: boolean;
}): StoryEnding {
  if (input.timedPuzzleFailed || input.decision === 'take_relic' || !input.rescuedProfessor) return 'karst_wrath';
  if (input.decision === 'seal' && input.ritualSequenceCorrect && GUARDIAN_ENDING_FRAGMENTS.every((id) => input.historyFragments.includes(id))) return 'guardian';
  return 'escape';
}

export function setStoryEnding(state: GameStateData, decision: FinalDecision, timedPuzzleFailed = false): StoryEnding | null {
  if (state.currentAct !== 5 || state.endingType) return null;
  state.finalDecision = decision;
  state.relicTaken = decision === 'take_relic';
  state.altarSealed = decision === 'seal' && !timedPuzzleFailed;
  const ending = evaluateStoryEnding({ decision, rescuedProfessor: state.rescuedProfessor, historyFragments: state.collectedHistoryFragments, ritualSequenceCorrect: state.ritualSequenceCorrect, timedPuzzleFailed });
  state.endingType = ending;
  state.gameCompleted = true;
  state.expeditionCompleted = true;
  return ending;
}
