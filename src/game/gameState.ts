import {
  KNOWLEDGE_OBJECTS,
  PLAYER_SPAWN,
  SOLID_COLLIDERS,
  STAIRCASE_CONFIG,
  WORLD_BOUNDS,
  ZONE_BARRIERS,
  ZONES,
  groundHeightAt,
} from '../environment/leang-leang/SiteLayoutConfig';

export const SAVE_STORAGE_KEY = 'misteri_leang_leang_save_v1';
export const ZONE_QUIZ_PASS_THRESHOLD = 3;

export interface PlayerProgressState {
  unlockedZone: number;
  discoveredKnowledge: string[];
  serpihanCollected: string[];
  zoneScores: Record<string, number>;
  finalPuzzleScore: number | null;
  gameCompleted: boolean;
  playerPos: { x: number; y: number; z: number };
}

export function createInitialProgress(): PlayerProgressState {
  return {
    unlockedZone: 1,
    discoveredKnowledge: [],
    serpihanCollected: [],
    zoneScores: {},
    finalPuzzleScore: null,
    gameCompleted: false,
    playerPos: { ...PLAYER_SPAWN.position },
  };
}

export function getZoneKnowledgeIds(zoneId: string): string[] {
  return KNOWLEDGE_OBJECTS.filter((k) => k.zoneId === zoneId).map((k) => k.id);
}

export function getZoneKnowledgeCount(state: PlayerProgressState, zoneId: string): number {
  const zoneIds = new Set(getZoneKnowledgeIds(zoneId));
  return state.discoveredKnowledge.filter((id) => zoneIds.has(id)).length;
}

export function collectKnowledge(
  state: PlayerProgressState,
  knowledgeId: string,
): PlayerProgressState {
  if (state.discoveredKnowledge.includes(knowledgeId)) {
    return state;
  }
  return {
    ...state,
    discoveredKnowledge: [...state.discoveredKnowledge, knowledgeId],
  };
}

export function hasZoneSerpihan(state: PlayerProgressState, zoneId: string): boolean {
  return state.serpihanCollected.includes(zoneId);
}

export function canStartZoneQuiz(state: PlayerProgressState, zoneId: string): boolean {
  const totalInZone = getZoneKnowledgeIds(zoneId).length;
  return totalInZone > 0 && getZoneKnowledgeCount(state, zoneId) >= totalInZone;
}

export interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
}

export interface QuizEvaluation {
  score: number;
  total: number;
  passed: boolean;
}

export function evaluateQuizAnswers(
  questions: QuizQuestion[],
  selectedIndices: number[],
  passThreshold = ZONE_QUIZ_PASS_THRESHOLD,
): QuizEvaluation {
  let score = 0;
  for (let i = 0; i < questions.length; i += 1) {
    if (selectedIndices[i] === questions[i].correctIndex) {
      score += 1;
    }
  }
  return {
    score,
    total: questions.length,
    passed: score >= passThreshold,
  };
}

export function completeZoneQuiz(
  state: PlayerProgressState,
  zoneId: string,
  score: number,
): { nextState: PlayerProgressState; passed: boolean; newlyUnlockedZone: number | null } {
  const passed = score >= ZONE_QUIZ_PASS_THRESHOLD;
  const bestPrev = state.zoneScores[zoneId] ?? 0;
  const updatedScores = {
    ...state.zoneScores,
    [zoneId]: Math.max(bestPrev, score),
  };

  if (!passed) {
    return {
      nextState: {
        ...state,
        zoneScores: updatedScores,
      },
      passed: false,
      newlyUnlockedZone: null,
    };
  }

  const serpihanCollected = state.serpihanCollected.includes(zoneId)
    ? state.serpihanCollected
    : [...state.serpihanCollected, zoneId];

  const zoneObj = ZONES.find((z) => z.id === zoneId);
  const nextZoneNum = zoneObj ? Math.min(4, zoneObj.number + 1) : state.unlockedZone;
  const unlockedZone = Math.max(state.unlockedZone, nextZoneNum);
  const newlyUnlockedZone = unlockedZone > state.unlockedZone ? unlockedZone : null;

  return {
    nextState: {
      ...state,
      serpihanCollected,
      unlockedZone,
      zoneScores: updatedScores,
    },
    passed: true,
    newlyUnlockedZone,
  };
}

export function canEnterFinalPortal(state: PlayerProgressState): boolean {
  return state.serpihanCollected.length >= ZONES.length;
}

export function completeFinalPuzzle(
  state: PlayerProgressState,
  score: number,
): PlayerProgressState {
  return {
    ...state,
    finalPuzzleScore: Math.max(state.finalPuzzleScore ?? 0, score),
    gameCompleted: true,
  };
}

export function getZoneAtPosition(x: number): (typeof ZONES)[number] {
  for (const zone of ZONES) {
    if (x >= zone.bounds.minX && x <= zone.bounds.maxX) {
      return zone;
    }
  }
  return x < ZONES[0].bounds.minX ? ZONES[0] : ZONES[ZONES.length - 1];
}

export function getCurrentObjectiveText(state: PlayerProgressState): string {
  if (state.gameCompleted) {
    return 'Pesan peradaban kuno telah disusun kembali!';
  }
  if (canEnterFinalPortal(state)) {
    return 'Masuk ke dalam Leang Pettakere dan aktifkan Portal Cahaya untuk menyusun Pesan Kuno.';
  }

  const activeZone = ZONES.find((z) => !hasZoneSerpihan(state, z.id)) ?? ZONES[ZONES.length - 1];
  const collected = getZoneKnowledgeCount(state, activeZone.id);
  const total = getZoneKnowledgeIds(activeZone.id).length;

  if (collected < total) {
    return `${activeZone.name}: Pelajari objek pengetahuan (${collected}/${total}) [E]`;
  }
  return `${activeZone.name}: Bicaralah dengan Roh Penjaga untuk kuis Serpihan Pesan [E]`;
}

/**
 * Menahan posisi pemain agar tetap di dalam batas taman, tidak menembus penghalang zona terkunci,
 * tidak menabrak bangunan/dinding gua, dan hanya naik/turun tebing lewat koridor tangga.
 */
export function clampPlayerPosition(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number,
  unlockedZone: number,
  playerRadius = 0.55,
): { x: number; y: number; z: number; blockedByBarrier: number | null } {
  let x = Math.max(WORLD_BOUNDS.minX + playerRadius, Math.min(WORLD_BOUNDS.maxX - playerRadius, nextX));
  let z = Math.max(WORLD_BOUNDS.minZ + playerRadius, Math.min(WORLD_BOUNDS.maxZ - playerRadius, nextZ));
  let blockedByBarrier: number | null = null;

  // Cek penghalang zona terkunci
  for (const barrier of ZONE_BARRIERS) {
    if (unlockedZone < barrier.unlocksZone) {
      const limitX = barrier.position.x - playerRadius - 0.4;
      if (x > limitX && prevX <= limitX + 0.3) {
        x = limitX;
        blockedByBarrier = barrier.unlocksZone;
      }
    }
  }

  // Pastikan transisi elevasi antara zona 3 (y=0) dan zona 4 (y=4.5) hanya melalui koridor tangga
  const onCliffBoundary = x > STAIRCASE_CONFIG.startX - 0.4 && x < STAIRCASE_CONFIG.endX + 0.4;
  const halfStairW = STAIRCASE_CONFIG.width * 0.5 - playerRadius * 0.5;
  if (onCliffBoundary && Math.abs(z - STAIRCASE_CONFIG.centerZ) > halfStairW) {
    // Jika sebelumnya di luar koridor tangga, jangan biarkan menyeberangi tebing miring
    if (prevX <= STAIRCASE_CONFIG.startX - 0.2) {
      x = Math.min(x, STAIRCASE_CONFIG.startX - 0.4);
    } else if (prevX >= STAIRCASE_CONFIG.endX + 0.2) {
      x = Math.max(x, STAIRCASE_CONFIG.endX + 0.4);
    } else {
      // Sudah berada di tangga: jaga tetap di dalam pagar tangga
      z = Math.max(
        STAIRCASE_CONFIG.centerZ - halfStairW,
        Math.min(STAIRCASE_CONFIG.centerZ + halfStairW, z),
      );
    }
  }

  // Cek tumbukan AABB bangunan & dinding gua
  for (const box of SOLID_COLLIDERS) {
    const minX = box.minX - playerRadius;
    const maxX = box.maxX + playerRadius;
    const minZ = box.minZ - playerRadius;
    const maxZ = box.maxZ + playerRadius;

    if (x > minX && x < maxX && z > minZ && z < maxZ) {
      const overlapLeft = Math.abs(x - minX);
      const overlapRight = Math.abs(maxX - x);
      const overlapTop = Math.abs(z - minZ);
      const overlapBottom = Math.abs(maxZ - z);
      const minOverlap = Math.min(overlapLeft, overlapRight, overlapTop, overlapBottom);

      if (minOverlap === overlapLeft) x = minX;
      else if (minOverlap === overlapRight) x = maxX;
      else if (minOverlap === overlapTop) z = minZ;
      else z = maxZ;
    }
  }

  const y = groundHeightAt(x, z);
  return { x, y, z, blockedByBarrier };
}

export function serializeSave(state: PlayerProgressState): string {
  return JSON.stringify({
    version: 1,
    ...state,
  });
}

export function deserializeSave(raw: string | null): PlayerProgressState | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;

    const base = createInitialProgress();
    const unlockedZone =
      typeof parsed.unlockedZone === 'number' && parsed.unlockedZone >= 1 && parsed.unlockedZone <= 4
        ? Math.floor(parsed.unlockedZone)
        : base.unlockedZone;
    const discoveredKnowledge = Array.isArray(parsed.discoveredKnowledge)
      ? parsed.discoveredKnowledge.filter((id: unknown) => typeof id === 'string')
      : [];
    const serpihanCollected = Array.isArray(parsed.serpihanCollected)
      ? parsed.serpihanCollected.filter((id: unknown) => typeof id === 'string')
      : [];
    const zoneScores =
      parsed.zoneScores && typeof parsed.zoneScores === 'object' ? { ...parsed.zoneScores } : {};
    const finalPuzzleScore =
      typeof parsed.finalPuzzleScore === 'number' ? parsed.finalPuzzleScore : null;
    const gameCompleted = Boolean(parsed.gameCompleted);
    const playerPos =
      parsed.playerPos &&
      typeof parsed.playerPos.x === 'number' &&
      typeof parsed.playerPos.z === 'number'
        ? {
            x: parsed.playerPos.x,
            y: typeof parsed.playerPos.y === 'number' ? parsed.playerPos.y : groundHeightAt(parsed.playerPos.x, parsed.playerPos.z),
            z: parsed.playerPos.z,
          }
        : base.playerPos;

    return {
      unlockedZone,
      discoveredKnowledge,
      serpihanCollected,
      zoneScores,
      finalPuzzleScore,
      gameCompleted,
      playerPos,
    };
  } catch {
    return null;
  }
}

export function loadProgressFromStorage(): PlayerProgressState | null {
  try {
    return deserializeSave(window.localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function saveProgressToStorage(state: PlayerProgressState): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, serializeSave(state));
  } catch {
    // Abaikan jika storage diblokir browser
  }
}

export function clearProgressStorage(): void {
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Abaikan jika storage diblokir browser
  }
}
