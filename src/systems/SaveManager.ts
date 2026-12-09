import {
  createDefaultAudioSettings,
  createDefaultGraphicsSettings,
  createInitialGameState,
  type GameStateData,
  type LevelClearRecord,
} from '../core/GameState';

const STORAGE_KEY = 'misteri_leang_leang_story_v2';
const LEGACY_STORAGE_KEY = 'misteri_leang_leang_save_v1';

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
    version: 4,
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
    const isStorySave = parsed.version === 4 && Array.isArray(parsed.state.completedObjectives);
    // Old research-campaign saves are intentionally reset to the prologue. Keep only user settings.
    const base = createInitialGameState(parsed.state.currentDifficulty ?? 'explorer', isStorySave ? (parsed.state.currentLevel ?? 0) : 0);
    const merged: GameStateData = {
      ...base,
      ...parsed.state,
      collectedResearchItems: isStorySave && Array.isArray(parsed.state.collectedResearchItems) ? parsed.state.collectedResearchItems : [],
      collectedFragments: [],
      collectedSampleIds: isStorySave && Array.isArray(parsed.state.collectedSampleIds) ? parsed.state.collectedSampleIds : [],
      collectedFyiIds: isStorySave && Array.isArray(parsed.state.collectedFyiIds) ? parsed.state.collectedFyiIds : [],
      analyzedSampleIds: isStorySave && Array.isArray(parsed.state.analyzedSampleIds) ? parsed.state.analyzedSampleIds : [],
      collectedArtifactIds: isStorySave && Array.isArray(parsed.state.collectedArtifactIds)
        ? parsed.state.collectedArtifactIds
        : [],
      analyzedArtifactIds: isStorySave && Array.isArray(parsed.state.analyzedArtifactIds) ? parsed.state.analyzedArtifactIds : [],
      unlockedMuseumIds: isStorySave && Array.isArray(parsed.state.unlockedMuseumIds) ? parsed.state.unlockedMuseumIds : [],
      unlockedAchievements: isStorySave && Array.isArray(parsed.state.unlockedAchievements) ? parsed.state.unlockedAchievements : ['first_expedition'],
      discoveredHiddenRoutes: isStorySave && Array.isArray(parsed.state.discoveredHiddenRoutes)
        ? parsed.state.discoveredHiddenRoutes
        : [],
      solvedPuzzleIds: isStorySave && Array.isArray(parsed.state.solvedPuzzleIds) ? parsed.state.solvedPuzzleIds : [],
      researchMistakesTotal:
        typeof parsed.state.researchMistakesTotal === 'number' ? parsed.state.researchMistakesTotal : 0,
      archaeologistChallengeActive: Boolean(parsed.state.archaeologistChallengeActive),
      archaeologistChallengeCompleted: Boolean(parsed.state.archaeologistChallengeCompleted),
      replayVariants:
        isStorySave && parsed.state.replayVariants && typeof parsed.state.replayVariants === 'object'
          ? { 0: 0, 1: 0, 2: 0, 3: 0, ...parsed.state.replayVariants }
          : { 0: 0, 1: 0, 2: 0, 3: 0 },
      levelClearStats:
        isStorySave && parsed.state.levelClearStats && typeof parsed.state.levelClearStats === 'object'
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
        ...(isStorySave ? parsed.state.playerPosition ?? {} : {}),
      },
      inventory: isStorySave && Array.isArray(parsed.state.inventory) ? parsed.state.inventory : base.inventory,
      journalEntries: isStorySave && Array.isArray(parsed.state.journalEntries) ? parsed.state.journalEntries : base.journalEntries,
      currentAct: isStorySave ? parsed.state.currentAct ?? 1 : 1,
      completedObjectives: isStorySave && Array.isArray(parsed.state.completedObjectives) ? parsed.state.completedObjectives : [],
      collectedStoryItems: isStorySave && Array.isArray(parsed.state.collectedStoryItems) ? parsed.state.collectedStoryItems : [],
      discoveredClues: isStorySave && Array.isArray(parsed.state.discoveredClues) ? parsed.state.discoveredClues : [],
      scannedSymbols: isStorySave && Array.isArray(parsed.state.scannedSymbols) ? parsed.state.scannedSymbols : [],
      litTorchIds: isStorySave && Array.isArray(parsed.state.litTorchIds) ? parsed.state.litTorchIds : [],
      activatedEnvironmentalMechanisms: isStorySave && Array.isArray(parsed.state.activatedEnvironmentalMechanisms) ? parsed.state.activatedEnvironmentalMechanisms : [],
      rescuedProfessor: isStorySave ? Boolean(parsed.state.rescuedProfessor) : false,
      collectedHistoryFragments: isStorySave && Array.isArray(parsed.state.collectedHistoryFragments) ? parsed.state.collectedHistoryFragments : [],
      altarSealed: isStorySave ? Boolean(parsed.state.altarSealed) : false,
      ritualSequenceCorrect: isStorySave ? Boolean(parsed.state.ritualSequenceCorrect) : false,
      relicTaken: isStorySave ? Boolean(parsed.state.relicTaken) : false,
      finalDecision: isStorySave ? parsed.state.finalDecision ?? null : null,
      endingType: isStorySave ? parsed.state.endingType ?? null : null,
      gameCompleted: isStorySave ? Boolean(parsed.state.gameCompleted) : false,
      hasResearchPermit: isStorySave ? Boolean(parsed.state.hasResearchPermit) : false,
      stealthAlert: isStorySave ? Number(parsed.state.stealthAlert ?? 0) : 0,
      currentLevel: isStorySave ? parsed.state.currentLevel ?? 0 : 0,
      highestUnlockedLevel: isStorySave ? parsed.state.highestUnlockedLevel ?? 0 : 0,
      completedQuests: isStorySave && Array.isArray(parsed.state.completedQuests) ? parsed.state.completedQuests : [],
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
    return deserializeSaveEnvelope(window.localStorage.getItem(STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_STORAGE_KEY)) !== null;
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
    const current = window.localStorage.getItem(STORAGE_KEY);
    if (current) return deserializeSaveEnvelope(current);
    const legacy = deserializeSaveEnvelope(window.localStorage.getItem(LEGACY_STORAGE_KEY));
    if (!legacy) return null;
    const migrated = { ...legacy, version: 4 };
    SaveManager.save(migrated.state);
    return migrated;
  }

  static clear(): void {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(STORAGE_KEY);
  }
}
