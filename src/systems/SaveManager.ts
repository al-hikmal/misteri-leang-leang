import {
  createDefaultAudioSettings,
  createDefaultGraphicsSettings,
  createInitialGameState,
  type GameStateData,
  type LevelClearRecord,
} from '../core/GameState';

const STORAGE_KEY = 'misteri_leang_leang_save_v1';

export interface SaveEnvelope {
  version: number;
  savedAt: string;
  state: GameStateData;
}

export interface PersistentArchiveProfile {
  highestUnlockedLevel: number;
  unlockedAchievements: string[];
  unlockedMuseumIds: string[];
  discoveredHiddenRoutes: string[];
  archaeologistChallengeCompleted: boolean;
  replayVariants: Record<number, number>;
  levelClearStats: Record<number, LevelClearRecord>;
  graphicsSettings: GameStateData['graphicsSettings'];
  audioSettings: GameStateData['audioSettings'];
  deviceMode: GameStateData['deviceMode'];
}

export function extractPersistentArchiveProfile(state: GameStateData): PersistentArchiveProfile {
  return {
    highestUnlockedLevel: state.highestUnlockedLevel,
    unlockedAchievements: [...state.unlockedAchievements],
    unlockedMuseumIds: [...state.unlockedMuseumIds],
    discoveredHiddenRoutes: [...state.discoveredHiddenRoutes],
    archaeologistChallengeCompleted: Boolean(state.archaeologistChallengeCompleted),
    replayVariants: { ...(state.replayVariants ?? { 0: 0, 1: 0, 2: 0, 3: 0 }) },
    levelClearStats: { ...(state.levelClearStats ?? {}) },
    graphicsSettings: { ...state.graphicsSettings },
    audioSettings: { ...state.audioSettings },
    deviceMode: state.deviceMode ?? 'auto',
  };
}

export function applyPersistentArchiveProfile(
  target: GameStateData,
  profile: PersistentArchiveProfile,
): GameStateData {
  const mergedAchievements = Array.from(
    new Set([...target.unlockedAchievements, ...profile.unlockedAchievements]),
  );
  const mergedMuseum = Array.from(new Set([...target.unlockedMuseumIds, ...profile.unlockedMuseumIds]));
  const mergedRoutes = Array.from(
    new Set([...target.discoveredHiddenRoutes, ...profile.discoveredHiddenRoutes]),
  );

  return {
    ...target,
    highestUnlockedLevel: Math.max(target.highestUnlockedLevel, profile.highestUnlockedLevel),
    unlockedAchievements: mergedAchievements,
    unlockedMuseumIds: mergedMuseum,
    discoveredHiddenRoutes: mergedRoutes,
    archaeologistChallengeCompleted:
      target.archaeologistChallengeCompleted || profile.archaeologistChallengeCompleted,
    replayVariants: { ...target.replayVariants, ...profile.replayVariants },
    levelClearStats: { ...profile.levelClearStats, ...target.levelClearStats },
    graphicsSettings: { ...profile.graphicsSettings },
    audioSettings: { ...profile.audioSettings },
    deviceMode: profile.deviceMode ?? target.deviceMode ?? 'auto',
  };
}

export function serializeSaveEnvelope(state: GameStateData, nowIso = new Date().toISOString()): string {
  const envelope: SaveEnvelope = {
    version: 2,
    savedAt: nowIso,
    state,
  };
  return JSON.stringify(envelope);
}

export function deserializeSaveEnvelope(raw: string | null): SaveEnvelope | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<SaveEnvelope>;
    if (!parsed || typeof parsed !== 'object' || !parsed.state) {
      return null;
    }
    const base = createInitialGameState(
      parsed.state.currentDifficulty ?? 'explorer',
      parsed.state.currentLevel ?? 1,
    );
    const merged: GameStateData = {
      ...base,
      ...parsed.state,
      collectedSampleIds: Array.isArray(parsed.state.collectedSampleIds) ? parsed.state.collectedSampleIds : [],
      analyzedSampleIds: Array.isArray(parsed.state.analyzedSampleIds) ? parsed.state.analyzedSampleIds : [],
      collectedArtifactIds: Array.isArray(parsed.state.collectedArtifactIds)
        ? parsed.state.collectedArtifactIds
        : [],
      analyzedArtifactIds: Array.isArray(parsed.state.analyzedArtifactIds) ? parsed.state.analyzedArtifactIds : [],
      unlockedMuseumIds: Array.isArray(parsed.state.unlockedMuseumIds) ? parsed.state.unlockedMuseumIds : [],
      discoveredHiddenRoutes: Array.isArray(parsed.state.discoveredHiddenRoutes)
        ? parsed.state.discoveredHiddenRoutes
        : [],
      solvedPuzzleIds: Array.isArray(parsed.state.solvedPuzzleIds) ? parsed.state.solvedPuzzleIds : [],
      researchMistakesTotal:
        typeof parsed.state.researchMistakesTotal === 'number' ? parsed.state.researchMistakesTotal : 0,
      archaeologistChallengeActive: Boolean(parsed.state.archaeologistChallengeActive),
      archaeologistChallengeCompleted: Boolean(parsed.state.archaeologistChallengeCompleted),
      replayVariants:
        parsed.state.replayVariants && typeof parsed.state.replayVariants === 'object'
          ? { 0: 0, 1: 0, 2: 0, 3: 0, ...parsed.state.replayVariants }
          : { 0: 0, 1: 0, 2: 0, 3: 0 },
      levelClearStats:
        parsed.state.levelClearStats && typeof parsed.state.levelClearStats === 'object'
          ? { ...parsed.state.levelClearStats }
          : {},
      graphicsSettings: {
        ...createDefaultGraphicsSettings('balanced'),
        ...(parsed.state.graphicsSettings ?? {}),
      },
      audioSettings: {
        ...createDefaultAudioSettings(),
        ...(parsed.state.audioSettings ?? {}),
      },
      playerPosition: {
        ...base.playerPosition,
        ...(parsed.state.playerPosition ?? {}),
      },
    };
    return {
      version: parsed.version ?? 1,
      savedAt: parsed.savedAt ?? new Date().toISOString(),
      state: merged,
    };
  } catch {
    return null;
  }
}

export class SaveManager {
  static hasSave(): boolean {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return deserializeSaveEnvelope(window.localStorage.getItem(STORAGE_KEY)) !== null;
  }

  static save(state: GameStateData): boolean {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    try {
      const payload = serializeSaveEnvelope(state);
      window.localStorage.setItem(STORAGE_KEY, payload);
      return true;
    } catch {
      return false;
    }
  }

  static load(): SaveEnvelope | null {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return deserializeSaveEnvelope(window.localStorage.getItem(STORAGE_KEY));
  }

  static clear(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(STORAGE_KEY);
  }
}
