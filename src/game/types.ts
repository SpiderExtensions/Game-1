export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type WeatherType = 'sunny' | 'rain' | 'starlight';

export type ToolMode = 'tend' | 'plant' | 'clear' | 'sprinkler';

export type IslandId = 'meadow' | 'ruins' | 'sanctuary';

export type PlantSpeciesId =
  | 'sunbell'
  | 'dewfern'
  | 'moonpetal'
  | 'starcap'
  | 'crystallotus'
  | 'emberbloom';

export interface PlantSpecies {
  id: PlantSpeciesId;
  name: string;
  subtitle: string;
  description: string;
  growDuration: number; // seconds at 1x speed
  energyCost: number;
  lightRadius: number; // meters of Light Bloom aura
  dewYield: number;
  shardYield: number;
  seedYield: number;
  nocturnalBonus: boolean; // grows & glows extra at night
  rarity: 'common' | 'uncommon' | 'rare';
  petalColor: string;
  glowColor: string;
}

export type PlotStage = 'empty' | 'seed' | 'sprout' | 'bud' | 'bloomed';

export interface GardenPlotState {
  id: string;
  island: IslandId;
  x: number;
  z: number;
  speciesId: PlantSpeciesId | null;
  stage: PlotStage;
  growthProgress: number; // 0..1
  hydration: number; // 0..1
  harvestReady: boolean;
  harvestCooldown: number; // seconds until next harvest on perennial bloom
  restored: boolean;
}

export interface WeedState {
  id: string;
  island: IslandId;
  x: number;
  z: number;
  cleared: boolean;
  dewReward: number;
  shardReward: number;
}

export interface SecretCacheState {
  id: string;
  island: IslandId;
  x: number;
  z: number;
  kind: 'cavern' | 'ruin_chest' | 'hollow_tree';
  label: string;
  discovered: boolean;
  unlockSpecies: PlantSpeciesId;
  shardReward: number;
  seedReward: number;
}

export interface SpiritState {
  id: string;
  island: IslandId;
  name: string;
  x: number;
  z: number;
  awakened: boolean;
  dialogue: string;
  shardReward: number;
}

export interface SprinklerState {
  id: string;
  island: IslandId;
  x: number;
  z: number;
  pulseTimer: number;
}

export type UpgradeId =
  | 'watering_can'
  | 'magic_gloves'
  | 'swift_boots'
  | 'seed_satchel'
  | 'auto_sprinkler'
  | 'sun_prism';

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  baseCostShards: number;
  costStepShards: number;
  baseCostDew: number;
  costStepDew: number;
}

export interface QuestDef {
  id: string;
  title: string;
  description: string;
  target: number;
  rewardShards: number;
  rewardDew: number;
  metric: 'bloomed' | 'weeds' | 'harvests' | 'secrets' | 'sprinklers' | 'islands';
}

export interface IslandDef {
  id: IslandId;
  name: string;
  subtitle: string;
  centerX: number;
  centerZ: number;
  radius: number;
  unlockShards: number;
  bridgeX: number;
  bridgeZ: number;
  bridgeDir: 1 | -1; // direction from meadow
}

export interface TutorialStep {
  id: string;
  title: string;
  instruction: string;
}

export interface WorldSaveData {
  version: number;
  dew: number;
  lightShards: number;
  energy: number;
  maxEnergy: number;
  unlockedSpecies: PlantSpeciesId[];
  seedCounts: Record<PlantSpeciesId, number>;
  upgrades: Record<UpgradeId, number>;
  unlockedIslands: IslandId[];
  plots: GardenPlotState[];
  weeds: WeedState[];
  caches: SecretCacheState[];
  spirits: SpiritState[];
  sprinklers: SprinklerState[];
  stats: {
    plantsBloomed: number;
    weedsCleared: number;
    harvestsCount: number;
    secretsFound: number;
    maxCombo: number;
    playTimeSeconds: number;
  };
  claimedQuests: string[];
  tutorialIndex: number;
  timeOfDay: number; // 0..1 (0.25 noon, 0.75 midnight)
  weather: WeatherType;
  weatherTimer: number;
  playerX: number;
  playerZ: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  dew: number;
  lightShards: number;
  energy: number;
  maxEnergy: number;
  comboCount: number;
  comboTimer: number;
  comboMultiplier: number;
  activeTool: ToolMode;
  selectedSpecies: PlantSpeciesId;
  unlockedSpecies: PlantSpeciesId[];
  seedCounts: Record<PlantSpeciesId, number>;
  upgrades: Record<UpgradeId, number>;
  unlockedIslands: IslandId[];
  currentIsland: IslandId;
  restorationPercent: number;
  islandPercents: Record<IslandId, number>;
  timeOfDay: number;
  isNight: boolean;
  weather: WeatherType;
  tutorialStep: TutorialStep | null;
  contextPrompt: string | null;
  contextActionLabel: string | null;
  toastMessage: string | null;
  muted: boolean;
  stats: WorldSaveData['stats'];
  claimedQuests: string[];
  sprinklersPlaced: number;
  maxSprinklers: number;
  playerX: number;
  playerZ: number;
}
