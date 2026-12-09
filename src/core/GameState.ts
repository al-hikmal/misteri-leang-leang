export type GamePhase =
  | 'loading'
  | 'title'
  | 'playing'
  | 'inspecting'
  | 'puzzle'
  | 'paused'
  | 'transition'
  | 'gameover';

export type DifficultyId = 'explorer' | 'hard' | 'nightmare' | 'hardcore';

export type CameraMode = 'firstPerson' | 'thirdPerson' | 'inspection' | 'topDown';

export type DeviceMode = 'auto' | 'computer' | 'mobile';

export type GraphicsPreset = 'performance' | 'balanced' | 'quality' | 'ultra';

export type ResolutionOption = '1280x720' | '1920x1080' | '2560x1440';

export type RenderScaleOption = 0.5 | 0.75 | 1.0 | 1.25;

export type QualityTier = 'low' | 'medium' | 'high' | 'ultra';
export type StoryEnding = 'guardian' | 'escape' | 'karst_wrath';
export type FinalDecision = 'seal' | 'escape' | 'take_relic' | null;

export type ShadowQualityTier = 'low' | 'medium' | 'high';

export type AntiAliasingMode = 'off' | 'msaa' | 'smaa';

export interface GraphicsSettings {
  preset: GraphicsPreset;
  resolution: ResolutionOption;
  renderScale: RenderScaleOption;
  textureQuality: QualityTier;
  antiAliasing: AntiAliasingMode;
  shadowQuality: ShadowQualityTier;
  viewDistance: ShadowQualityTier;
  ambientOcclusion: boolean;
  sharpness: number; // 0 to 1
}

export interface AudioSettings {
  masterVolume: number; // 0..1
  musicVolume: number;
  sfxVolume: number;
  ambientVolume: number;
  muted: boolean;
}

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  subtitle: string;
  hintsAvailable: number;
  batteryDrainMultiplier: number;
  startingBatteryCells: number;
  batteryCellChargeAmount: number;
  flashlightFlickerThreshold: number;
  showObjectiveMarkers: boolean;
  mapRevealsUnvisited: boolean;
  scoreMultiplier: number;
  maxPuzzleMistakes: number; // 99 = tolerant (unlimited practical retries)
  puzzleStageCountBonus: number; // 0 = base 2 stages, 1 = 3 stages, 2 = 4 stages
  requiredLevel1Boards: number;
  requiredLevel1Analyses: number;
  requiredLevel2Stations: number;
  requiredLevel2Analyses: number;
  requiredLevel3Stations: number;
  requiredLevel3Analyses: number;
  requiredLevel3Artifacts: number;
  puzzleComplexity: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'equipment' | 'document' | 'fragment' | 'artifact';
  description: string;
  acquiredAtLevel: number;
  iconKey: string;
}

export interface JournalEntry {
  id: string;
  title: string;
  classification: 'Fakta Arkeologi Terverifikasi' | 'Catatan Ekspedisi (Fiksi)';
  levelId: number;
  summary: string;
  detail: string;
  discoveredAt: string;
}

export interface QuestObjective {
  id: string;
  levelId: number;
  title: string;
  completed: boolean;
  lockedReason?: string;
}

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface PlayerPositionSnapshot {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface LevelClearRecord {
  bestScore: number;
  bestRank: string;
  precision: number;
  completeness: number;
  clearCount: number;
}

export interface GameStateData {
  currentAct: 1 | 2 | 3 | 4 | 5;
  completedObjectives: string[];
  collectedStoryItems: string[];
  discoveredClues: string[];
  scannedSymbols: string[];
  litTorchIds: string[];
  activatedEnvironmentalMechanisms: string[];
  rescuedProfessor: boolean;
  collectedHistoryFragments: string[];
  altarSealed: boolean;
  ritualSequenceCorrect: boolean;
  relicTaken: boolean;
  finalDecision: FinalDecision;
  endingType: StoryEnding | null;
  gameCompleted: boolean;
  hasResearchPermit: boolean;
  stealthAlert: number;
  currentLevel: number;
  highestUnlockedLevel: number;
  currentDifficulty: DifficultyId;
  cameraMode: CameraMode;
  deviceMode: DeviceMode;
  collectedFragments: string[]; // 'JEJAK' | 'KEHIDUPAN' | 'KETERAMPILAN' | 'AMANAH'
  collectedResearchItems: string[];
  collectedFyiIds: string[];
  collectedSampleIds: string[];
  analyzedSampleIds: string[];
  collectedArtifactIds: string[];
  analyzedArtifactIds: string[];
  unlockedMuseumIds: string[];
  discoveredHiddenRoutes: string[];
  solvedPuzzleIds: string[];
  hintsRemaining: number;
  hintsUsed: number;
  batteryCells: number;
  puzzleMistakesTotal: number;
  researchMistakesTotal: number;
  expeditionCompleted: boolean;
  archaeologistChallengeActive: boolean;
  archaeologistChallengeCompleted: boolean;
  replayVariants: Record<number, number>;
  levelClearStats: Record<number, LevelClearRecord>;
  inventory: InventoryItem[];
  journalEntries: JournalEntry[];
  playerPosition: PlayerPositionSnapshot;
  score: number;
  playTime: number;
  flashlightOn: boolean;
  flashlightBattery: number; // 0..100
  completedQuests: string[];
  unlockedAchievements: string[];
  graphicsSettings: GraphicsSettings;
  audioSettings: AudioSettings;
  hasMap: boolean;
  gateUnlocked: boolean;
  inspectedCount: number;
  navigationEnabled: boolean;
}

export const DIFFICULTY_CONFIGS: Record<DifficultyId, DifficultyConfig> = {
  explorer: {
    id: 'explorer',
    label: 'Explorer',
    subtitle: 'Edukasi & eksplorasi santai, penanda penuh, 5 petunjuk, dan baterai awet.',
    hintsAvailable: 5,
    batteryDrainMultiplier: 0.6,
    startingBatteryCells: 2,
    batteryCellChargeAmount: 60,
    flashlightFlickerThreshold: 12,
    showObjectiveMarkers: true,
    mapRevealsUnvisited: true,
    scoreMultiplier: 1.0,
    maxPuzzleMistakes: 99,
    puzzleStageCountBonus: 0,
    requiredLevel1Boards: 0,
    requiredLevel1Analyses: 1,
    requiredLevel2Stations: 3,
    requiredLevel2Analyses: 2,
    requiredLevel3Stations: 1,
    requiredLevel3Analyses: 1,
    requiredLevel3Artifacts: 1,
    puzzleComplexity: 'Standar (2 Tahap)',
  },
  hard: {
    id: 'hard',
    label: 'Hard',
    subtitle: 'Observasi teliti, 3 petunjuk terbatas, 4 batas kesalahan puzzle, dan riset lebih ketat.',
    hintsAvailable: 3,
    batteryDrainMultiplier: 1.0,
    startingBatteryCells: 1,
    batteryCellChargeAmount: 45,
    flashlightFlickerThreshold: 16,
    showObjectiveMarkers: true,
    mapRevealsUnvisited: true,
    scoreMultiplier: 1.35,
    maxPuzzleMistakes: 4,
    puzzleStageCountBonus: 1,
    requiredLevel1Boards: 0,
    requiredLevel1Analyses: 2,
    requiredLevel2Stations: 4,
    requiredLevel2Analyses: 3,
    requiredLevel3Stations: 2,
    requiredLevel3Analyses: 2,
    requiredLevel3Artifacts: 2,
    puzzleComplexity: 'Menengah (3 Tahap)',
  },
  nightmare: {
    id: 'nightmare',
    label: 'Nightmare',
    subtitle: 'Tanpa penanda 3D, peta kabur, 1 petunjuk kriptik, dan manajemen baterai ketat.',
    hintsAvailable: 1,
    batteryDrainMultiplier: 1.5,
    startingBatteryCells: 1,
    batteryCellChargeAmount: 35,
    flashlightFlickerThreshold: 22,
    showObjectiveMarkers: false,
    mapRevealsUnvisited: false,
    scoreMultiplier: 1.75,
    maxPuzzleMistakes: 3,
    puzzleStageCountBonus: 1,
    requiredLevel1Boards: 0,
    requiredLevel1Analyses: 3,
    requiredLevel2Stations: 5,
    requiredLevel2Analyses: 4,
    requiredLevel3Stations: 2,
    requiredLevel3Analyses: 2,
    requiredLevel3Artifacts: 3,
    puzzleComplexity: 'Tinggi (3 Tahap + Kriptik)',
  },
  hardcore: {
    id: 'hardcore',
    label: 'Hardcore',
    subtitle: 'Nol petunjuk, nol baterai cadangan awal, 100% riset wajib, batas 2 salah reset puzzle.',
    hintsAvailable: 0,
    batteryDrainMultiplier: 2.1,
    startingBatteryCells: 0,
    batteryCellChargeAmount: 25,
    flashlightFlickerThreshold: 26,
    showObjectiveMarkers: false,
    mapRevealsUnvisited: false,
    scoreMultiplier: 2.25,
    maxPuzzleMistakes: 2,
    puzzleStageCountBonus: 2,
    requiredLevel1Boards: 0,
    requiredLevel1Analyses: 3,
    requiredLevel2Stations: 5,
    requiredLevel2Analyses: 5,
    requiredLevel3Stations: 3,
    requiredLevel3Analyses: 3,
    requiredLevel3Artifacts: 3,
    puzzleComplexity: 'Maksimal (4 Tahap + Ketat)',
  },
};

export const GRAPHICS_PRESETS: Record<GraphicsPreset, Omit<GraphicsSettings, 'preset'>> = {
  performance: {
    resolution: '1280x720',
    renderScale: 0.75,
    textureQuality: 'low',
    antiAliasing: 'off',
    shadowQuality: 'low',
    viewDistance: 'low',
    ambientOcclusion: false,
    sharpness: 0.15,
  },
  balanced: {
    resolution: '1920x1080',
    renderScale: 1.0,
    textureQuality: 'medium',
    antiAliasing: 'msaa',
    shadowQuality: 'medium',
    viewDistance: 'medium',
    ambientOcclusion: false,
    sharpness: 0.25,
  },
  quality: {
    resolution: '1920x1080',
    renderScale: 1.0,
    textureQuality: 'high',
    antiAliasing: 'smaa',
    shadowQuality: 'high',
    viewDistance: 'high',
    ambientOcclusion: true,
    sharpness: 0.35,
  },
  ultra: {
    resolution: '2560x1440',
    renderScale: 1.25,
    textureQuality: 'ultra',
    antiAliasing: 'smaa',
    shadowQuality: 'high',
    viewDistance: 'high',
    ambientOcclusion: true,
    sharpness: 0.45,
  },
};

export const ALL_ACHIEVEMENTS: AchievementDef[] = [
  {
    id: 'first_expedition',
    title: 'Langkah Pertama di Maros',
    description: 'Memasuki kawasan gerbang Taman Prasejarah Leang-Leang.',
    unlocked: false,
  },
  {
    id: 'cartographer',
    title: 'Kartografer Lapangan',
    description: 'Mengambil Peta Penelitian Kawasan Karst Maros-Pangkep di Pos Penjaga.',
    unlocked: false,
  },
  {
    id: 'field_scholar',
    title: 'Pembaca Jejak Prasejarah',
    description: 'Mempelajari seluruh papan informasi dan analisis riset Level 1.',
    unlocked: false,
  },
  {
    id: 'beyond_the_gate',
    title: 'Menembus Lembah Karst',
    description: 'Memecahkan segel prasasti Gerbang Leang-Leang dan masuk ke Jalur Karst.',
    unlocked: false,
  },
  {
    id: 'karst_researcher',
    title: 'Peneliti Lapangan Karst',
    description: 'Menganalisis minimal 5 sampel geologi, seni cadas, dan ekologi Maros.',
    unlocked: false,
  },
  {
    id: 'kepingan_jejak',
    title: 'Penjaga Kepingan JEJAK',
    description: 'Menyelesaikan sintesis Lembah Karst dan memperoleh Kepingan Pengetahuan I: JEJAK.',
    unlocked: false,
  },
  {
    id: 'hidden_route_explorer',
    title: 'Penjelajah Jalur Rahasia',
    description: 'Menemukan celah tersembunyi di tebing karst atau Sanctum The Lost Archive.',
    unlocked: false,
  },
  {
    id: 'artifact_analyst',
    title: 'Analis Artefak Laboratorium',
    description: 'Memverifikasi minimal 4 artefak bersejarah di tab Analisis Artefak.',
    unlocked: false,
  },
  {
    id: 'museum_curator',
    title: 'Kurator Museum Digital',
    description: 'Membuka dan mengarsipkan minimal 5 koleksi resmi di Museum Digital.',
    unlocked: false,
  },
  {
    id: 'lost_archive_guardian',
    title: 'Penjaga Amanah Leang-Leang',
    description: 'Menyelesaikan The Lost Archive, menyatukan 4 Kepingan Pengetahuan, dan menyingkap pesan pelestarian.',
    unlocked: false,
  },
  {
    id: 'master_precision',
    title: 'Penilai Ketelitian Agung',
    description: 'Meraih Peringkat S atau A dengan Ketelitian ≥ 85% dan Kelengkapan Penelitian ≥ 80%.',
    unlocked: false,
  },
  {
    id: 'archaeologist_champion',
    title: 'Juara Tantangan Arkeolog',
    description: 'Menaklukkan Ujian Tantangan Arkeolog pada mode ketat di The Lost Archive.',
    unlocked: false,
  },
  {
    id: 'replay_scholar',
    title: 'Peneliti Komparatif',
    description: 'Memainkan ulang bab ekspedisi menggunakan variasi puzzle berbeda.',
    unlocked: false,
  },
  {
    id: 'hardcore_archaeologist',
    title: 'Arkeolog Tanpa Kompromi',
    description: 'Menyelesaikan ekspedisi pada tingkat kesulitan Nightmare atau Hardcore.',
    unlocked: false,
  },
];

export interface LevelMetadata {
  id: number;
  code: string;
  title: string;
  subtitle: string;
  locationLabel: string;
  isFictional: boolean;
  playableInCurrentBuild: boolean;
  sprintAllowed: boolean;
  spawnPosition: PlayerPositionSnapshot;
}

export const LEVEL_METADATA: LevelMetadata[] = [
  {
    id: 0,
    code: 'LEVEL 0',
    title: 'Panggilan dari Karst',
    subtitle: 'Tenda penelitian Profesor Hadi dan pos penjagaan',
    locationLabel: 'Tenda penelitian Leang-Leang, Maros',
    isFictional: true,
    playableInCurrentBuild: true,
    sprintAllowed: false,
    spawnPosition: { x: 0, y: 0, z: 3.2, yaw: 0 },
  },
  {
    id: 1,
    code: 'BABAK 2',
    title: 'Jejak di Dinding Prasejarah',
    subtitle: 'Lukisan, Cap Tangan Merah, dan kamera Profesor Hadi',
    locationLabel: 'Leang Pettae, Maros',
    isFictional: false,
    playableInCurrentBuild: true,
    sprintAllowed: true,
    spawnPosition: { x: 0, y: 0, z: 6, yaw: 0 },
  },
  {
    id: 2,
    code: 'BABAK 3',
    title: 'Labirin Sungai Bawah Tanah',
    subtitle: 'Obor damar, gema stalaktit, dan visi Toala',
    locationLabel: 'Leang Pettakere, Maros',
    isFictional: false,
    playableInCurrentBuild: true,
    sprintAllowed: true,
    spawnPosition: { x: 0, y: 0, z: 26, yaw: 0 },
  },
  {
    id: 3,
    code: 'BABAK 4',
    title: 'Ruang Altar',
    subtitle: 'Selamatkan Profesor Hadi dari sindikat Kalingga',
    locationLabel: 'Ruang altar bawah tanah (fiksi)',
    isFictional: false,
    playableInCurrentBuild: true,
    sprintAllowed: true,
    spawnPosition: { x: 0, y: 0, z: 5, yaw: 0 },
  },
  { id: 4, code: 'BABAK 5', title: 'Nasib Relik Toala', subtitle: 'Keputusan Tari menentukan akhir ekspedisi', locationLabel: 'Jantung bukit karst (fiksi)', isFictional: true, playableInCurrentBuild: true, sprintAllowed: false, spawnPosition: { x: 0, y: 0, z: 4, yaw: 0 } },
];

export function createDefaultGraphicsSettings(preset: GraphicsPreset = 'balanced'): GraphicsSettings {
  return {
    preset,
    ...GRAPHICS_PRESETS[preset],
  };
}

export function createDefaultAudioSettings(): AudioSettings {
  return {
    masterVolume: 0.75,
    musicVolume: 0.55,
    sfxVolume: 0.8,
    ambientVolume: 0.7,
    muted: false,
  };
}

export function createInitialGameState(
  difficulty: DifficultyId = 'explorer',
  levelId = 0,
): GameStateData {
  const diffCfg = getDifficultyConfig(difficulty);
  const meta = LEVEL_METADATA.find((l) => l.id === levelId) ?? LEVEL_METADATA[1];
  return {
    currentAct: levelId === 0 ? 1 : levelId === 1 ? 2 : levelId === 2 ? 3 : levelId === 3 ? 4 : 5,
    completedObjectives: [],
    collectedStoryItems: [],
    discoveredClues: [],
    scannedSymbols: [],
    litTorchIds: [],
    activatedEnvironmentalMechanisms: [],
    rescuedProfessor: false,
    collectedHistoryFragments: [],
    altarSealed: false,
    ritualSequenceCorrect: false,
    relicTaken: false,
    finalDecision: null,
    endingType: null,
    gameCompleted: false,
    hasResearchPermit: false,
    stealthAlert: 0,
    currentLevel: levelId,
    highestUnlockedLevel: Math.max(0, levelId),
    currentDifficulty: difficulty,
    cameraMode: 'firstPerson',
    deviceMode: 'auto',
    collectedFragments: levelId >= 3 ? ['JEJAK'] : [],
    collectedResearchItems: [],
    collectedFyiIds: [],
    collectedSampleIds: [],
    analyzedSampleIds: [],
    collectedArtifactIds: [],
    analyzedArtifactIds: [],
    unlockedMuseumIds: [],
    discoveredHiddenRoutes: [],
    solvedPuzzleIds: [],
    hintsRemaining: diffCfg.hintsAvailable,
    hintsUsed: 0,
    batteryCells: diffCfg.startingBatteryCells,
    puzzleMistakesTotal: 0,
    researchMistakesTotal: 0,
    expeditionCompleted: false,
    archaeologistChallengeActive: false,
    archaeologistChallengeCompleted: false,
    replayVariants: { 0: 0, 1: 0, 2: 0, 3: 0 },
    levelClearStats: {},
    inventory: [
      {
        id: 'field_flashlight',
        name: 'Senter Lapangan LED',
        category: 'equipment',
        description:
          'Senter ekspedisi berdaya tinggi untuk menyingkap ukiran gua gelap dan jalur rahasia. Tekan F untuk menyalakan, R untuk mengisi ulang baterai.',
        acquiredAtLevel: levelId,
        iconKey: 'flashlight',
      },
    ],
    journalEntries: [
      {
        id: 'story_hadi_missing',
        title: 'Catatan Ekspedisi Tari',
        classification: 'Catatan Ekspedisi (Fiksi)',
        levelId,
        summary: 'Profesor Hadi menghilang setelah menyelidiki ceruk gua yang tertutup longsoran kecil.',
        detail: 'Tari tiba di tenda penelitian yang kosong. Jejak terakhir Profesor Hadi mengarah pada Cap Tangan Merah di dinding karst.',
        discoveredAt: 'Babak 1',
      },
    ],
    playerPosition: { ...meta.spawnPosition },
    score: 0,
    playTime: 0,
    flashlightOn: levelId >= 2,
    flashlightBattery: 100,
    completedQuests: [],
    unlockedAchievements: ['first_expedition'],
    graphicsSettings: createDefaultGraphicsSettings('balanced'),
    audioSettings: createDefaultAudioSettings(),
    hasMap: levelId > 1,
    gateUnlocked: levelId > 1,
    inspectedCount: 0,
    navigationEnabled: true,
  };
}

export function getDifficultyConfig(id: DifficultyId): DifficultyConfig {
  return DIFFICULTY_CONFIGS[id] ?? DIFFICULTY_CONFIGS.explorer;
}

export function calculateScoreAward(basePoints: number, difficulty: DifficultyId): number {
  const mult = getDifficultyConfig(difficulty).scoreMultiplier;
  return Math.round(basePoints * mult);
}

export function canUnlockLevel1Gate(
  state: Pick<GameStateData, 'hasMap' | 'solvedPuzzleIds'>,
): boolean {
  return state.hasMap && state.solvedPuzzleIds.includes('puzzle_l1_gate_seal');
}

export function computeCompassHeadingDegrees(yawRadians: number): number {
  // In Three.js, yaw=0 faces -Z (North). Rotating left (+yaw) faces West (270 deg).
  const deg = ((-yawRadians * 180) / Math.PI) % 360;
  return (deg + 360) % 360;
}

export function getCardinalLabel(deg: number): string {
  const dirs = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];
  const idx = Math.round((((deg % 360) + 360) % 360) / 45) % 8;
  return dirs[idx];
}
