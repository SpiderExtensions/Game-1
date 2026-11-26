import {
  GardenPlotState,
  IslandDef,
  IslandId,
  PlantSpecies,
  PlantSpeciesId,
  PlotStage,
  QuestDef,
  SecretCacheState,
  SpiritState,
  TutorialStep,
  UpgradeDef,
  UpgradeId,
  WeatherType,
  WeedState,
  WorldSaveData,
} from './types';

export const SAVE_STORAGE_KEY = 'lumen_leaf_save_v1';

export const PLANT_SPECIES: Record<PlantSpeciesId, PlantSpecies> = {
  sunbell: {
    id: 'sunbell',
    name: 'Sunbell',
    subtitle: 'Golden Morning Bloom',
    description: 'Radiates warm golden light that awakens nearby meadow grass.',
    growDuration: 10,
    energyCost: 6,
    lightRadius: 5.5,
    dewYield: 8,
    shardYield: 3,
    seedYield: 1,
    nocturnalBonus: false,
    rarity: 'common',
    petalColor: '#f6c84c',
    glowColor: '#ffd966',
  },
  dewfern: {
    id: 'dewfern',
    name: 'Dewdrop Fern',
    subtitle: 'Hydrating Canopy Frond',
    description: 'Captures morning mist, yielding abundant dewdrops on harvest.',
    growDuration: 12,
    energyCost: 7,
    lightRadius: 5.0,
    dewYield: 15,
    shardYield: 2,
    seedYield: 1,
    nocturnalBonus: false,
    rarity: 'common',
    petalColor: '#6ad9a4',
    glowColor: '#8cf0c0',
  },
  moonpetal: {
    id: 'moonpetal',
    name: 'Moonpetal',
    subtitle: 'Nocturnal Silver Blossom',
    description: 'Grows twice as fast under starlight and shimmers softly at night.',
    growDuration: 14,
    energyCost: 9,
    lightRadius: 6.5,
    dewYield: 10,
    shardYield: 6,
    seedYield: 1,
    nocturnalBonus: true,
    rarity: 'uncommon',
    petalColor: '#a7c5ff',
    glowColor: '#c3daff',
  },
  starcap: {
    id: 'starcap',
    name: 'Starcap Shroom',
    subtitle: 'Bioluminescent Spore Cap',
    description: 'Cavern mushroom that pulses with azure spores after dusk.',
    growDuration: 15,
    energyCost: 10,
    lightRadius: 7.0,
    dewYield: 12,
    shardYield: 8,
    seedYield: 1,
    nocturnalBonus: true,
    rarity: 'uncommon',
    petalColor: '#7be3f5',
    glowColor: '#9bf2ff',
  },
  crystallotus: {
    id: 'crystallotus',
    name: 'Crystal Lotus',
    subtitle: 'Ancient Ruin Relic',
    description: 'Prismatic blossom that amplifies nearby Light Bloom restoration.',
    growDuration: 18,
    energyCost: 12,
    lightRadius: 8.5,
    dewYield: 16,
    shardYield: 12,
    seedYield: 1,
    nocturnalBonus: false,
    rarity: 'rare',
    petalColor: '#f5a3d7',
    glowColor: '#ffc9eb',
  },
  emberbloom: {
    id: 'emberbloom',
    name: 'Ember Orchid',
    subtitle: 'Sanctuary Heart Flower',
    description: 'A mythic warm-hearted bloom that banishes deep shadow.',
    growDuration: 20,
    energyCost: 14,
    lightRadius: 9.5,
    dewYield: 20,
    shardYield: 16,
    seedYield: 1,
    nocturnalBonus: true,
    rarity: 'rare',
    petalColor: '#ff9472',
    glowColor: '#ffb599',
  },
};

export const SPECIES_ORDER: PlantSpeciesId[] = [
  'sunbell',
  'dewfern',
  'moonpetal',
  'starcap',
  'crystallotus',
  'emberbloom',
];

export const UPGRADES: Record<UpgradeId, UpgradeDef> = {
  watering_can: {
    id: 'watering_can',
    name: 'Silver Can',
    description: 'Waters plots faster and widens splash radius (+25% growth boost per tier).',
    maxLevel: 4,
    baseCostShards: 8,
    costStepShards: 8,
    baseCostDew: 20,
    costStepDew: 18,
  },
  magic_gloves: {
    id: 'magic_gloves',
    name: 'Mossweave Gloves',
    description: 'Harvests yield +25% bonus Dew & Light Shards per tier.',
    maxLevel: 4,
    baseCostShards: 10,
    costStepShards: 10,
    baseCostDew: 25,
    costStepDew: 20,
  },
  swift_boots: {
    id: 'swift_boots',
    name: 'Breeze Boots',
    description: 'Increases movement speed across islands and bridges (+14% per tier).',
    maxLevel: 3,
    baseCostShards: 7,
    costStepShards: 7,
    baseCostDew: 16,
    costStepDew: 14,
  },
  seed_satchel: {
    id: 'seed_satchel',
    name: 'Heartwood Satchel',
    description: 'Increases max Gardener Energy (+25) and passive energy recovery.',
    maxLevel: 4,
    baseCostShards: 9,
    costStepShards: 9,
    baseCostDew: 18,
    costStepDew: 16,
  },
  auto_sprinkler: {
    id: 'auto_sprinkler',
    name: 'Dew Sprinkler',
    description: 'Unlocks deployable brass sprinklers (+1 max placement per tier).',
    maxLevel: 4,
    baseCostShards: 12,
    costStepShards: 11,
    baseCostDew: 30,
    costStepDew: 24,
  },
  sun_prism: {
    id: 'sun_prism',
    name: 'Sun-Prism Charm',
    description: 'Extends Light Bloom radius and combo grace window (+1.5s per tier).',
    maxLevel: 3,
    baseCostShards: 14,
    costStepShards: 12,
    baseCostDew: 28,
    costStepDew: 22,
  },
};

export const ISLANDS: Record<IslandId, IslandDef> = {
  meadow: {
    id: 'meadow',
    name: 'Sunlit Meadow',
    subtitle: 'Heart of the Floating Arch',
    centerX: 0,
    centerZ: 0,
    radius: 17.5,
    unlockShards: 0,
    bridgeX: 0,
    bridgeZ: 0,
    bridgeDir: 1,
  },
  ruins: {
    id: 'ruins',
    name: 'Whispering Ruins',
    subtitle: 'Sunken Columns & Moss Vault',
    centerX: 34,
    centerZ: -2,
    radius: 14.5,
    unlockShards: 15,
    bridgeX: 16.5,
    bridgeZ: -1,
    bridgeDir: 1,
  },
  sanctuary: {
    id: 'sanctuary',
    name: 'Moonlit Sanctuary',
    subtitle: 'Starlit Cavern & Crystal Pool',
    centerX: -34,
    centerZ: -2,
    radius: 14.5,
    unlockShards: 30,
    bridgeX: -16.5,
    bridgeZ: -1,
    bridgeDir: -1,
  },
};

export const QUESTS: QuestDef[] = [
  {
    id: 'first_blooms',
    title: 'Awaken the Meadow',
    description: 'Grow and bloom 4 magical plants on any island.',
    target: 4,
    rewardShards: 10,
    rewardDew: 25,
    metric: 'bloomed',
  },
  {
    id: 'weed_sweeper',
    title: 'Clear the Briars',
    description: 'Snip 6 withered briars choking the garden soil.',
    target: 6,
    rewardShards: 12,
    rewardDew: 30,
    metric: 'weeds',
  },
  {
    id: 'secret_seeker',
    title: 'Hidden Seed Explorer',
    description: 'Discover 3 secret seed caches in hollows, ruins, or caverns.',
    target: 3,
    rewardShards: 18,
    rewardDew: 40,
    metric: 'secrets',
  },
  {
    id: 'bountiful_harvest',
    title: 'Dew Collector',
    description: 'Harvest 12 luminous blossoms for Dew and Light Shards.',
    target: 12,
    rewardShards: 22,
    rewardDew: 50,
    metric: 'harvests',
  },
  {
    id: 'bridge_builder',
    title: 'Connect the Skies',
    description: 'Unlock all 3 floating islands across the sky bridges.',
    target: 3,
    rewardShards: 30,
    rewardDew: 65,
    metric: 'islands',
  },
  {
    id: 'master_gardener',
    title: 'Archipelago of Light',
    description: 'Bring 16 garden plots into full luminous bloom.',
    target: 16,
    rewardShards: 45,
    rewardDew: 100,
    metric: 'bloomed',
  },
];

export const TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'move',
    title: 'Explore the Meadow',
    instruction: 'Move with WASD or Arrow keys (or click ground) toward a withered briar or garden plot.',
  },
  {
    id: 'clear',
    title: 'Clear Withered Briars',
    instruction: 'Approach a thorny briar and press Space or Click to snip it away and gather Dew.',
  },
  {
    id: 'plant',
    title: 'Plant a Magical Seed',
    instruction: 'Select a seed in your satchel [2] and press Space or Click an empty soil ring to plant.',
  },
  {
    id: 'water',
    title: 'Water & Light Bloom',
    instruction: 'Use your Watering Can [1] on the sprout (Space or Click) to watch Light Bloom restore the land!',
  },
  {
    id: 'explore',
    title: 'Seek Hidden Seeds & Bridges',
    instruction: 'Harvest mature blooms, awaken the Meadow Spirit, and repair the sky bridges to new islands.',
  },
];

export function getUpgradeCost(def: UpgradeDef, currentLevel: number): { shards: number; dew: number } {
  return {
    shards: def.baseCostShards + currentLevel * def.costStepShards,
    dew: def.baseCostDew + currentLevel * def.costStepDew,
  };
}

export function canAffordUpgrade(
  def: UpgradeDef,
  currentLevel: number,
  shards: number,
  dew: number,
): boolean {
  if (currentLevel >= def.maxLevel) return false;
  const cost = getUpgradeCost(def, currentLevel);
  return shards >= cost.shards && dew >= cost.dew;
}

export function calculateComboMultiplier(comboCount: number): number {
  if (comboCount <= 1) return 1;
  return Math.min(4.0, Number((1 + (comboCount - 1) * 0.25).toFixed(2)));
}

export function isNightTime(timeOfDay: number): boolean {
  const t = ((timeOfDay % 1) + 1) % 1;
  return t >= 0.62 || t < 0.14;
}

export function computeGrowthRate(
  speciesId: PlantSpeciesId,
  hydration: number,
  weather: WeatherType,
  timeOfDay: number,
  wateringCanLevel: number,
  nearSprinkler: boolean,
): number {
  const species = PLANT_SPECIES[speciesId];
  let multiplier = 1.0;

  if (hydration > 0.15) {
    multiplier *= 1.35 + hydration * 0.45;
  } else {
    multiplier *= 0.45;
  }

  if (weather === 'rain') {
    multiplier *= 1.55;
  }

  if (isNightTime(timeOfDay) && species.nocturnalBonus) {
    multiplier *= 1.75;
  } else if (!isNightTime(timeOfDay) && weather === 'sunny' && !species.nocturnalBonus) {
    multiplier *= 1.2;
  }

  if (nearSprinkler) {
    multiplier *= 1.25;
  }

  multiplier *= 1 + wateringCanLevel * 0.2;
  return multiplier / species.growDuration;
}

export function stageFromProgress(progress: number): PlotStage {
  if (progress >= 1) return 'bloomed';
  if (progress >= 0.62) return 'bud';
  if (progress >= 0.25) return 'sprout';
  return 'seed';
}

export function evaluateQuestProgress(save: WorldSaveData, quest: QuestDef): number {
  switch (quest.metric) {
    case 'bloomed':
      return save.plots.filter((p) => p.restored).length;
    case 'weeds':
      return save.stats.weedsCleared;
    case 'harvests':
      return save.stats.harvestsCount;
    case 'secrets':
      return save.stats.secretsFound;
    case 'sprinklers':
      return save.sprinklers.length;
    case 'islands':
      return save.unlockedIslands.length;
  }
}

export function calculateIslandRestorationPercent(
  save: WorldSaveData,
  islandId: IslandId,
): number {
  const plots = save.plots.filter((p) => p.island === islandId);
  const weeds = save.weeds.filter((w) => w.island === islandId);
  const caches = save.caches.filter((c) => c.island === islandId);
  const spirits = save.spirits.filter((s) => s.island === islandId);

  const totalUnits = plots.length * 2 + weeds.length + caches.length + spirits.length;
  if (totalUnits === 0) return 0;

  let doneUnits = 0;
  for (const p of plots) {
    if (p.restored) doneUnits += 2;
    else if (p.speciesId) doneUnits += 1;
  }
  for (const w of weeds) {
    if (w.cleared) doneUnits += 1;
  }
  for (const c of caches) {
    if (c.discovered) doneUnits += 1;
  }
  for (const s of spirits) {
    if (s.awakened) doneUnits += 1;
  }

  return Math.min(100, Math.round((doneUnits / totalUnits) * 100));
}

export function calculateTotalRestorationPercent(save: WorldSaveData): number {
  const m = calculateIslandRestorationPercent(save, 'meadow');
  const r = calculateIslandRestorationPercent(save, 'ruins');
  const s = calculateIslandRestorationPercent(save, 'sanctuary');
  return Math.round((m + r + s) / 3);
}

export interface ObstacleCircle {
  x: number;
  z: number;
  r: number;
}

export const STATIC_OBSTACLES: ObstacleCircle[] = [
  // Meadow shrine & boulders & trees
  { x: 0, z: -7.5, r: 1.75 }, // Lantern Shrine
  { x: -7.5, z: 2.5, r: 1.45 }, // Dew Well
  { x: 0, z: -15.2, r: 2.4 }, // Waterfall rock face
  { x: -10.5, z: -8.5, r: 1.5 }, // Elder tree
  { x: 10.2, z: -9.5, r: 1.4 }, // Blossom tree
  { x: -9.2, z: 9.8, r: 1.3 }, // Pine boulder
  { x: 9.8, z: 8.8, r: 1.3 }, // Meadow boulder
  // Ruins pillars & cavern
  { x: 34, z: -11.5, r: 2.0 }, // Ancient Archway
  { x: 26.5, z: 5.5, r: 1.4 }, // Fallen column
  { x: 42.5, z: 4.5, r: 1.5 }, // Ruin monolith
  // Sanctuary crystal cave & tree
  { x: -34, z: -11.5, r: 2.1 }, // Cavern Crystal Altar
  { x: -42.5, z: 3.5, r: 1.5 }, // Starlight tree
  { x: -26.5, z: 6.2, r: 1.3 }, // Glow rock
];

export function isWalkablePosition(
  x: number,
  z: number,
  unlockedIslands: IslandId[],
): { walkable: boolean; island: IslandId } {
  // Check Meadow
  const dMeadow = Math.hypot(x - ISLANDS.meadow.centerX, z - ISLANDS.meadow.centerZ);
  if (dMeadow <= ISLANDS.meadow.radius - 0.9) {
    return { walkable: true, island: 'meadow' };
  }

  // East Bridge (x: 15.5 .. 21.5, z: -2.4 .. 0.4)
  if (unlockedIslands.includes('ruins') && x >= 15.5 && x <= 21.5 && z >= -2.5 && z <= 0.5) {
    return { walkable: true, island: 'ruins' };
  }

  // Ruins Island
  if (unlockedIslands.includes('ruins')) {
    const dRuins = Math.hypot(x - ISLANDS.ruins.centerX, z - ISLANDS.ruins.centerZ);
    if (dRuins <= ISLANDS.ruins.radius - 0.9) {
      return { walkable: true, island: 'ruins' };
    }
  }

  // West Bridge (x: -21.5 .. -15.5, z: -2.5 .. 0.5)
  if (unlockedIslands.includes('sanctuary') && x >= -21.5 && x <= -15.5 && z >= -2.5 && z <= 0.5) {
    return { walkable: true, island: 'sanctuary' };
  }

  // Sanctuary Island
  if (unlockedIslands.includes('sanctuary')) {
    const dSanc = Math.hypot(x - ISLANDS.sanctuary.centerX, z - ISLANDS.sanctuary.centerZ);
    if (dSanc <= ISLANDS.sanctuary.radius - 0.9) {
      return { walkable: true, island: 'sanctuary' };
    }
  }

  return { walkable: false, island: 'meadow' };
}

export function resolvePlayerMovement(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number,
  unlockedIslands: IslandId[],
): { x: number; z: number; island: IslandId } {
  let targetX = nextX;
  let targetZ = nextZ;

  // Push out of static obstacle circles
  const playerRadius = 0.65;
  for (const obs of STATIC_OBSTACLES) {
    const dx = targetX - obs.x;
    const dz = targetZ - obs.z;
    const dist = Math.hypot(dx, dz);
    const minDist = obs.r + playerRadius;
    if (dist < minDist) {
      if (dist > 0.0001) {
        targetX = obs.x + (dx / dist) * minDist;
        targetZ = obs.z + (dz / dist) * minDist;
      } else {
        targetZ = obs.z + minDist;
      }
    }
  }

  const fullCheck = isWalkablePosition(targetX, targetZ, unlockedIslands);
  if (fullCheck.walkable) {
    return { x: targetX, z: targetZ, island: fullCheck.island };
  }

  // Try axis sliding
  const xOnly = isWalkablePosition(targetX, prevZ, unlockedIslands);
  if (xOnly.walkable) {
    return { x: targetX, z: prevZ, island: xOnly.island };
  }
  const zOnly = isWalkablePosition(prevX, targetZ, unlockedIslands);
  if (zOnly.walkable) {
    return { x: prevX, z: targetZ, island: zOnly.island };
  }

  const prevCheck = isWalkablePosition(prevX, prevZ, unlockedIslands);
  return { x: prevX, z: prevZ, island: prevCheck.island };
}

export function getGroundHeightAt(x: number, z: number): number {
  // Subtle organic mounding inside islands; flat on bridges
  if (Math.abs(z + 1) <= 1.6 && ((x >= 15 && x <= 22) || (x <= -15 && x >= -22))) {
    const bridgeT = (Math.abs(x) - 15) / 7;
    return 0.15 + Math.sin(Math.max(0, Math.min(1, bridgeT)) * Math.PI) * 0.45;
  }
  const dMeadow = Math.hypot(x, z);
  if (dMeadow < 18) {
    return Math.max(0, (1 - dMeadow / 18) * 0.25) + Math.sin(x * 0.25) * Math.cos(z * 0.25) * 0.06;
  }
  const dRuins = Math.hypot(x - 34, z + 2);
  if (dRuins < 15) {
    return Math.max(0, (1 - dRuins / 15) * 0.25) + Math.cos(x * 0.3) * Math.sin(z * 0.3) * 0.06;
  }
  const dSanc = Math.hypot(x + 34, z + 2);
  if (dSanc < 15) {
    return Math.max(0, (1 - dSanc / 15) * 0.25) + Math.sin(x * 0.3) * Math.cos(z * 0.3) * 0.06;
  }
  return 0;
}

export function createInitialWorldState(): WorldSaveData {
  const plots: GardenPlotState[] = [
    // Sunlit Meadow (8 plots)
    { id: 'm_p1', island: 'meadow', x: -3.8, z: -1.5, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'm_p2', island: 'meadow', x: 3.8, z: -1.5, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'm_p3', island: 'meadow', x: -4.5, z: 4.8, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'm_p4', island: 'meadow', x: 4.5, z: 4.8, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'm_p5', island: 'meadow', x: 0, z: 8.2, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'm_p6', island: 'meadow', x: -9.5, z: -2.2, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'm_p7', island: 'meadow', x: 9.5, z: -3.2, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'm_p8', island: 'meadow', x: 5.5, z: -10.5, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },

    // Whispering Ruins (6 plots)
    { id: 'r_p1', island: 'ruins', x: 28.5, z: -4.5, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'r_p2', island: 'ruins', x: 34.0, z: -5.5, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'r_p3', island: 'ruins', x: 39.5, z: -4.2, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'r_p4', island: 'ruins', x: 31.0, z: 2.2, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'r_p5', island: 'ruins', x: 37.5, z: 2.2, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 'r_p6', island: 'ruins', x: 34.0, z: 7.5, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },

    // Moonlit Sanctuary (6 plots)
    { id: 's_p1', island: 'sanctuary', x: -28.5, z: -4.2, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 's_p2', island: 'sanctuary', x: -34.0, z: -5.5, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 's_p3', island: 'sanctuary', x: -39.5, z: -4.0, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 's_p4', island: 'sanctuary', x: -31.0, z: 2.4, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 's_p5', island: 'sanctuary', x: -37.5, z: 2.4, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
    { id: 's_p6', island: 'sanctuary', x: -34.0, z: 7.4, speciesId: null, stage: 'empty', growthProgress: 0, hydration: 0, harvestReady: false, harvestCooldown: 0, restored: false },
  ];

  const weeds: WeedState[] = [
    // Meadow (6 weeds)
    { id: 'm_w1', island: 'meadow', x: -2.2, z: 1.8, cleared: false, dewReward: 6, shardReward: 2 },
    { id: 'm_w2', island: 'meadow', x: 2.4, z: 2.0, cleared: false, dewReward: 6, shardReward: 2 },
    { id: 'm_w3', island: 'meadow', x: -6.8, z: -5.0, cleared: false, dewReward: 7, shardReward: 2 },
    { id: 'm_w4', island: 'meadow', x: 7.5, z: 2.4, cleared: false, dewReward: 7, shardReward: 2 },
    { id: 'm_w5', island: 'meadow', x: -4.5, z: 10.5, cleared: false, dewReward: 8, shardReward: 3 },
    { id: 'm_w6', island: 'meadow', x: 11.2, z: -1.2, cleared: false, dewReward: 8, shardReward: 3 },

    // Ruins (5 weeds)
    { id: 'r_w1', island: 'ruins', x: 25.5, z: -1.0, cleared: false, dewReward: 9, shardReward: 3 },
    { id: 'r_w2', island: 'ruins', x: 34.0, z: -1.5, cleared: false, dewReward: 9, shardReward: 3 },
    { id: 'r_w3', island: 'ruins', x: 41.2, z: -1.5, cleared: false, dewReward: 10, shardReward: 4 },
    { id: 'r_w4', island: 'ruins', x: 29.5, z: 6.8, cleared: false, dewReward: 10, shardReward: 4 },
    { id: 'r_w5', island: 'ruins', x: 38.5, z: 6.5, cleared: false, dewReward: 10, shardReward: 4 },

    // Sanctuary (5 weeds)
    { id: 's_w1', island: 'sanctuary', x: -25.5, z: -1.0, cleared: false, dewReward: 10, shardReward: 4 },
    { id: 's_w2', island: 'sanctuary', x: -34.0, z: -1.5, cleared: false, dewReward: 10, shardReward: 4 },
    { id: 's_w3', island: 'sanctuary', x: -41.5, z: -1.5, cleared: false, dewReward: 12, shardReward: 5 },
    { id: 's_w4', island: 'sanctuary', x: -29.5, z: 6.8, cleared: false, dewReward: 12, shardReward: 5 },
    { id: 's_w5', island: 'sanctuary', x: -38.5, z: 6.5, cleared: false, dewReward: 12, shardReward: 5 },
  ];

  const caches: SecretCacheState[] = [
    {
      id: 'cache_meadow_tree',
      island: 'meadow',
      x: -11.5,
      z: -6.2,
      kind: 'hollow_tree',
      label: 'Hollow Elder Root',
      discovered: false,
      unlockSpecies: 'moonpetal',
      shardReward: 8,
      seedReward: 3,
    },
    {
      id: 'cache_meadow_waterfall',
      island: 'meadow',
      x: 3.5,
      z: -12.8,
      kind: 'cavern',
      label: 'Waterfall Alcove',
      discovered: false,
      unlockSpecies: 'starcap',
      shardReward: 10,
      seedReward: 3,
    },
    {
      id: 'cache_ruins_vault',
      island: 'ruins',
      x: 34.0,
      z: -8.5,
      kind: 'ruin_chest',
      label: 'Mossy Relic Chest',
      discovered: false,
      unlockSpecies: 'crystallotus',
      shardReward: 14,
      seedReward: 3,
    },
    {
      id: 'cache_ruins_edge',
      island: 'ruins',
      x: 43.2,
      z: 1.5,
      kind: 'hollow_tree',
      label: 'Sun-Baked Urn',
      discovered: false,
      unlockSpecies: 'crystallotus',
      shardReward: 12,
      seedReward: 2,
    },
    {
      id: 'cache_sanctuary_cavern',
      island: 'sanctuary',
      x: -34.0,
      z: -8.5,
      kind: 'cavern',
      label: 'Underground Seed Chamber',
      discovered: false,
      unlockSpecies: 'emberbloom',
      shardReward: 18,
      seedReward: 3,
    },
  ];

  const spirits: SpiritState[] = [
    {
      id: 'spirit_meadow',
      island: 'meadow',
      name: 'Elder Moss',
      x: 6.2,
      z: -6.8,
      awakened: false,
      dialogue: 'Thank you, little gardener. When flowers bloom, Light Bloom returns life to our stones.',
      shardReward: 10,
    },
    {
      id: 'spirit_ruins',
      island: 'ruins',
      name: 'Warden Lyra',
      x: 37.2,
      z: -8.0,
      awakened: false,
      dialogue: 'Rain accelerates every sprout, while night unveils the hidden shimmer of Starcap and Moonpetal.',
      shardReward: 14,
    },
    {
      id: 'spirit_sanctuary',
      island: 'sanctuary',
      name: 'Astraea of the Cavern',
      x: -37.2,
      z: -7.8,
      awakened: false,
      dialogue: 'The Ember Orchid sleeps inside the crystal chamber. Bring it to bloom and the sky will sing.',
      shardReward: 18,
    },
  ];

  return {
    version: 1,
    dew: 25,
    lightShards: 10,
    energy: 100,
    maxEnergy: 100,
    unlockedSpecies: ['sunbell', 'dewfern'],
    seedCounts: {
      sunbell: 4,
      dewfern: 3,
      moonpetal: 0,
      starcap: 0,
      crystallotus: 0,
      emberbloom: 0,
    },
    upgrades: {
      watering_can: 0,
      magic_gloves: 0,
      swift_boots: 0,
      seed_satchel: 0,
      auto_sprinkler: 0,
      sun_prism: 0,
    },
    unlockedIslands: ['meadow'],
    plots,
    weeds,
    caches,
    spirits,
    sprinklers: [],
    stats: {
      plantsBloomed: 0,
      weedsCleared: 0,
      harvestsCount: 0,
      secretsFound: 0,
      maxCombo: 1,
      playTimeSeconds: 0,
    },
    claimedQuests: [],
    tutorialIndex: 0,
    timeOfDay: 0.28, // crisp late-morning sunlit start
    weather: 'sunny',
    weatherTimer: 55,
    playerX: 0,
    playerZ: 2.5,
  };
}

export function serializeSaveState(save: WorldSaveData): string {
  return JSON.stringify(save);
}

export function deserializeSaveState(raw: string | null): WorldSaveData | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as WorldSaveData;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.plots)) return null;
    return parsed;
  } catch {
    return null;
  }
}
