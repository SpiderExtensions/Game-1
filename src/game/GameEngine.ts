import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CozyAudioEngine } from './audio';
import {
  ISLANDS,
  PLANT_SPECIES,
  QUESTS,
  SAVE_STORAGE_KEY,
  SPECIES_ORDER,
  TUTORIAL_STEPS,
  UPGRADES,
  calculateComboMultiplier,
  calculateIslandRestorationPercent,
  calculateTotalRestorationPercent,
  canAffordUpgrade,
  computeGrowthRate,
  createInitialWorldState,
  deserializeSaveState,
  evaluateQuestProgress,
  getGroundHeightAt,
  getUpgradeCost,
  isNightTime,
  resolvePlayerMovement,
  serializeSaveState,
  stageFromProgress,
} from './logic';
import {
  GamePhase,
  HudSnapshot,
  IslandId,
  PlantSpeciesId,
  ToolMode,
  UpgradeId,
  WorldSaveData,
} from './types';
import {
  ButterflyAgent,
  CacheVisual,
  GardenerRig,
  IslandMeshBundle,
  PlotVisual,
  PooledParticleSystem,
  SpiritVisual,
  WeedVisual,
  buildButterflies,
  buildCacheVisual,
  buildGardenerCharacter,
  buildIslandMesh,
  buildLandmarks,
  buildPlotVisual,
  buildSpiritVisual,
  buildSprinklerVisual,
  buildWeedVisual,
  createPooledParticles,
  createProceduralTextures,
  populatePlantMesh,
} from './worldBuilder';

const _vec3 = new THREE.Vector3();
const _vec3b = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _dummy = new THREE.Object3D();

const WITHERED_GRASS = new THREE.Color(0x6d705c);
const BLOOM_GRASS_A = new THREE.Color(0x4bb658);
const BLOOM_GRASS_B = new THREE.Color(0x80de6f);
const SANCTUARY_BLOOM = new THREE.Color(0x47b59a);

export class GameEngine {
  private container: HTMLElement;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftwareGl = false;
  private frameId = 0;
  private destroyed = false;
  private lastTickTime = 0;

  // Lighting
  private dirLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private playerLight!: THREE.PointLight;
  private fog!: THREE.FogExp2;

  // World & Entities
  private islands: Record<IslandId, IslandMeshBundle> = {} as Record<IslandId, IslandMeshBundle>;
  private plotVisuals = new Map<string, PlotVisual>();
  private weedVisuals = new Map<string, WeedVisual>();
  private cacheVisuals = new Map<string, CacheVisual>();
  private spiritVisuals = new Map<string, SpiritVisual>();
  private sprinklerVisuals = new Map<string, THREE.Group>();
  private gardener!: GardenerRig;
  private butterflies: ButterflyAgent[] = [];
  private particles!: PooledParticleSystem;
  private landmarks!: ReturnType<typeof buildLandmarks>;

  // Instanced Living Grass & Flowers + Rain
  private foliageMesh!: THREE.InstancedMesh;
  private foliageMeta: Array<{ x: number; z: number; island: IslandId; scale: number; phase: number; isFlower: boolean }> = [];
  private rainMesh!: THREE.InstancedMesh;
  private rainPositions: Float32Array = new Float32Array(0);
  private bloomWaveMesh!: THREE.Mesh;
  private bloomWaveTimer = 0;

  // Audio
  public audio = new CozyAudioEngine();

  // State
  private phase: GamePhase = 'title';
  private save: WorldSaveData = createInitialWorldState();
  private activeTool: ToolMode = 'tend';
  private selectedSpecies: PlantSpeciesId = 'sunbell';
  private currentIsland: IslandId = 'meadow';

  // Player kinematics
  private playerFacing = 0;
  private playerScaleY = 1;
  private walkDist = 0;
  private stepSoundCooldown = 0;
  private clickMoveTarget: { x: number; z: number } | null = null;
  private pendingInteractTarget: { kind: string; id: string; x: number; z: number } | null = null;

  // Camera rig
  private camYaw = Math.PI * 0.25; // classic isometric 45 deg
  private targetCamYaw = Math.PI * 0.25;
  private camZoom = 25;
  private targetCamZoom = 25;
  private camFocus = new THREE.Vector3(0, 0.5, 2.5);
  private trauma = 0;

  // Combo & feedback
  private comboCount = 0;
  private comboTimer = 0;
  private toastMessage: string | null = null;
  private toastTimer = 0;
  private contextPrompt: string | null = null;
  private contextActionLabel: string | null = null;
  private hudEmitTimer = 0;
  private autoSaveTimer = 0;
  private lightBloomDirty = true;

  // Input
  private keysHeld = new Set<string>();
  private joyVec = { x: 0, z: 0 };
  private raycaster = new THREE.Raycaster();
  private pointerNDC = new THREE.Vector2();
  private groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  constructor(container: HTMLElement, onHudUpdate: (snapshot: HudSnapshot) => void, autostart = false) {
    this.container = container;
    this.onHudUpdate = onHudUpdate;

    const existingSave = deserializeSaveState(localStorage.getItem(SAVE_STORAGE_KEY));
    if (existingSave) {
      this.save = existingSave;
    }

    this.initRendererAndScene();
    this.populateWorldFromSave();

    if (autostart) {
      this.startGame(false, false);
    } else {
      this.setPhase('title');
    }

    this.bindEvents();
    this.lastTickTime = performance.now();
    this.startLoop();
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: this.isSoftwareGl,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xa9d7e8);
    this.fog = new THREE.FogExp2(0xa9d7e8, 0.011);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(32, w / h, 0.5, 180);

    // 3-point warm/cool lighting rig
    this.hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x5c6952, 0.85);
    this.scene.add(this.hemiLight);

    this.dirLight = new THREE.DirectionalLight(0xfff0cc, 1.55);
    this.dirLight.position.set(18, 28, 16);
    this.dirLight.castShadow = !this.isSoftwareGl;
    this.dirLight.shadow.mapSize.width = 1024;
    this.dirLight.shadow.mapSize.height = 1024;
    this.dirLight.shadow.camera.near = 2;
    this.dirLight.shadow.camera.far = 85;
    const d = 24;
    this.dirLight.shadow.camera.left = -d;
    this.dirLight.shadow.camera.right = d;
    this.dirLight.shadow.camera.top = d;
    this.dirLight.shadow.camera.bottom = -d;
    this.dirLight.shadow.bias = -0.0005;
    this.dirLight.shadow.normalBias = 0.02;
    this.scene.add(this.dirLight);
    this.scene.add(this.dirLight.target);

    this.playerLight = new THREE.PointLight(0xffcf6e, 0.9, 10, 1.6);
    this.playerLight.position.set(0, 1.5, 0);
    this.scene.add(this.playerLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const textures = createProceduralTextures(maxAniso);

    // Islands
    (['meadow', 'ruins', 'sanctuary'] as IslandId[]).forEach((id) => {
      const bundle = buildIslandMesh(id, textures);
      this.islands[id] = bundle;
      this.scene.add(bundle.group);
    });

    // Landmarks, trees, bridges, clouds
    this.landmarks = buildLandmarks(this.scene);

    // Gardener character
    this.gardener = buildGardenerCharacter(textures);
    this.scene.add(this.gardener.root);

    // Butterflies & pooled particles
    this.butterflies = buildButterflies(this.scene);
    this.particles = createPooledParticles(this.scene);

    // Instanced wild grass & pastel wildflowers
    this.initFoliageInstances();

    // Instanced rain streaks
    this.initRainInstances();

    // Light Bloom shockwave ring
    const waveGeo = new THREE.RingGeometry(0.6, 1.0, 28);
    waveGeo.rotateX(-Math.PI / 2);
    this.bloomWaveMesh = new THREE.Mesh(
      waveGeo,
      new THREE.MeshBasicMaterial({
        color: 0xffe985,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    this.scene.add(this.bloomWaveMesh);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private initFoliageInstances(): void {
    const COUNT = 320;
    const tuftGeo = new THREE.ConeGeometry(0.11, 0.36, 4);
    tuftGeo.translate(0, 0.18, 0);
    const tuftMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.78,
      flatShading: true,
    });
    this.foliageMesh = new THREE.InstancedMesh(tuftGeo, tuftMat, COUNT);
    this.foliageMesh.frustumCulled = false;

    const islandList: IslandId[] = ['meadow', 'ruins', 'sanctuary'];
    for (let i = 0; i < COUNT; i++) {
      const island = islandList[i < 160 ? 0 : i < 240 ? 1 : 2];
      const def = ISLANDS[island];
      const angle = (i * 2.39996) % (Math.PI * 2);
      const r = Math.sqrt(((i % 160) + 1) / 161) * (def.radius - 1.8);
      const x = def.centerX + Math.cos(angle) * r;
      const z = def.centerZ + Math.sin(angle) * r;
      const isFlower = i % 5 === 0;
      const scale = 0.7 + (i % 5) * 0.14;
      this.foliageMeta.push({ x, z, island, scale, phase: i * 0.7, isFlower });

      _dummy.position.set(x, getGroundHeightAt(x, z), z);
      _dummy.scale.setScalar(scale);
      _dummy.updateMatrix();
      this.foliageMesh.setMatrixAt(i, _dummy.matrix);
      this.foliageMesh.setColorAt(i, _colorA.setHex(0x6e685f));
    }
    this.foliageMesh.instanceMatrix.needsUpdate = true;
    if (this.foliageMesh.instanceColor) this.foliageMesh.instanceColor.needsUpdate = true;
    this.foliageMesh.computeBoundingSphere();
    this.scene.add(this.foliageMesh);
  }

  private initRainInstances(): void {
    const RAIN_COUNT = 110;
    const geo = new THREE.CylinderGeometry(0.015, 0.015, 0.75, 4);
    const mat = new THREE.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.55 });
    this.rainMesh = new THREE.InstancedMesh(geo, mat, RAIN_COUNT);
    this.rainMesh.frustumCulled = false;
    this.rainPositions = new Float32Array(RAIN_COUNT * 3);
    for (let i = 0; i < RAIN_COUNT; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 34;
      this.rainPositions[i * 3 + 1] = Math.random() * 16;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 34;
    }
    this.rainMesh.visible = false;
    this.scene.add(this.rainMesh);
  }

  private populateWorldFromSave(): void {
    // Clear existing dynamic visuals
    this.plotVisuals.forEach((v) => this.scene.remove(v.group));
    this.plotVisuals.clear();
    this.weedVisuals.forEach((v) => this.scene.remove(v.group));
    this.weedVisuals.clear();
    this.cacheVisuals.forEach((v) => this.scene.remove(v.group));
    this.cacheVisuals.clear();
    this.spiritVisuals.forEach((v) => this.scene.remove(v.group));
    this.spiritVisuals.clear();
    this.sprinklerVisuals.forEach((g) => this.scene.remove(g));
    this.sprinklerVisuals.clear();

    for (const plot of this.save.plots) {
      const vis = buildPlotVisual(plot);
      this.plotVisuals.set(plot.id, vis);
      this.scene.add(vis.group);
      this.syncPlotVisual(plot, vis);
    }

    for (const weed of this.save.weeds) {
      if (weed.cleared) continue;
      const vis = buildWeedVisual(weed);
      this.weedVisuals.set(weed.id, vis);
      this.scene.add(vis.group);
    }

    for (const cache of this.save.caches) {
      const vis = buildCacheVisual(cache);
      vis.orbMesh.visible = !cache.discovered;
      this.cacheVisuals.set(cache.id, vis);
      this.scene.add(vis.group);
    }

    for (const spirit of this.save.spirits) {
      const vis = buildSpiritVisual(spirit);
      this.spiritVisuals.set(spirit.id, vis);
      this.scene.add(vis.group);
    }

    for (const sp of this.save.sprinklers) {
      const g = buildSprinklerVisual(sp);
      this.sprinklerVisuals.set(sp.id, g);
      this.scene.add(g);
    }

    // Sync bridge visibility & player position
    this.landmarks.eastBridgeGroup.visible = this.save.unlockedIslands.includes('ruins');
    this.landmarks.westBridgeGroup.visible = this.save.unlockedIslands.includes('sanctuary');

    const py = getGroundHeightAt(this.save.playerX, this.save.playerZ);
    this.gardener.root.position.set(this.save.playerX, py, this.save.playerZ);
    this.camFocus.set(this.save.playerX, py + 0.6, this.save.playerZ);
    this.lightBloomDirty = true;
  }

  private syncPlotVisual(plot: WorldSaveData['plots'][number], vis: PlotVisual): void {
    const soilColor = plot.hydration > 0.15 ? 0x4b382a : 0x736255;
    vis.soilMat.color.setHex(soilColor);
    if (vis.currentSpecies !== plot.speciesId || vis.currentStage !== plot.stage) {
      vis.currentSpecies = plot.speciesId;
      vis.currentStage = plot.stage;
      if (plot.speciesId) {
        populatePlantMesh(vis.plantContainer, plot.speciesId, plot.stage);
      } else {
        while (vis.plantContainer.children.length > 0) {
          vis.plantContainer.remove(vis.plantContainer.children[0]);
        }
      }
    }
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    document.addEventListener('visibilitychange', this.handleVisibility);

    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.handlePointerDown);
    canvas.addEventListener('wheel', this.handleWheel, { passive: false });
  }

  private handleResize = (): void => {
    if (this.destroyed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.render(this.scene, this.camera);
  };

  private handleBlur = (): void => {
    this.keysHeld.clear();
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.keysHeld.clear();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.audio.unlock();
    if (e.repeat) return;

    if (this.phase === 'title') {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        this.startGame(false);
      }
      return;
    }

    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (this.phase === 'playing') this.setPhase('paused');
      else if (this.phase === 'paused') this.setPhase('playing');
      return;
    }

    if (e.code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase !== 'playing') return;

    this.keysHeld.add(e.code);

    if (e.code === 'Space') {
      e.preventDefault();
      this.performContextualAction();
    } else if (e.code === 'Digit1') {
      this.setTool('tend');
    } else if (e.code === 'Digit2') {
      this.setTool('plant');
    } else if (e.code === 'Digit3') {
      this.setTool('clear');
    } else if (e.code === 'Digit4') {
      this.setTool('sprinkler');
    } else if (e.code === 'KeyQ') {
      this.targetCamYaw += Math.PI / 4;
    } else if (e.code === 'KeyE') {
      this.targetCamYaw -= Math.PI / 4;
    } else if (e.code === 'KeyF') {
      this.cycleSpecies();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keysHeld.delete(e.code);
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    e.preventDefault();
    this.targetCamZoom = THREE.MathUtils.clamp(this.targetCamZoom + e.deltaY * 0.015, 13, 30);
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.audio.unlock();
    if (this.phase !== 'playing') return;
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    if (this.raycaster.ray.intersectPlane(this.groundPlane, _vec3)) {
      // Check if user clicked close to an interactive object
      const hit = this.findNearestInteractiveAt(_vec3.x, _vec3.z, 2.2);
      if (hit) {
        const distToPlayer = Math.hypot(hit.x - this.save.playerX, hit.z - this.save.playerZ);
        if (distToPlayer <= 3.1) {
          this.executeInteraction(hit);
        } else {
          this.clickMoveTarget = { x: hit.x, z: hit.z };
          this.pendingInteractTarget = hit;
        }
      } else {
        this.clickMoveTarget = { x: _vec3.x, z: _vec3.z };
        this.pendingInteractTarget = null;
      }
    }
  };

  // --- Public API for React UI ---
  public startGame(freshReset: boolean, unlockAudio = true): void {
    if (unlockAudio) this.audio.unlock();
    if (freshReset) {
      this.save = createInitialWorldState();
      localStorage.removeItem(SAVE_STORAGE_KEY);
      this.populateWorldFromSave();
      this.comboCount = 0;
      this.comboTimer = 0;
    }
    this.keysHeld.clear();
    this.setPhase('playing');
    this.emitHud();
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    document.body.dataset.state = phase;
    this.audio.setPaused(phase !== 'playing');
    if (phase === 'paused' || phase === 'title') {
      this.keysHeld.clear();
    }
    this.emitHud();
  }

  public toggleMute(): void {
    this.audio.unlock();
    this.audio.toggleMute();
    this.emitHud();
  }

  public setTool(tool: ToolMode): void {
    this.activeTool = tool;
    this.emitHud();
  }

  public selectSpecies(id: PlantSpeciesId): void {
    if (this.save.unlockedSpecies.includes(id)) {
      this.selectedSpecies = id;
      this.activeTool = 'plant';
      this.emitHud();
    }
  }

  public cycleSpecies(): void {
    const unlocked = this.save.unlockedSpecies;
    if (unlocked.length === 0) return;
    const idx = unlocked.indexOf(this.selectedSpecies);
    this.selectedSpecies = unlocked[(idx + 1) % unlocked.length];
    this.emitHud();
  }

  public rotateCamera(dir: 1 | -1): void {
    this.targetCamYaw += dir * (Math.PI / 4);
  }

  public setJoystick(dx: number, dz: number): void {
    this.joyVec.x = dx;
    this.joyVec.z = dz;
  }

  public triggerAction(): void {
    this.audio.unlock();
    if (this.phase === 'playing') {
      this.performContextualAction();
    }
  }

  public saveProgressNow(): void {
    localStorage.setItem(SAVE_STORAGE_KEY, serializeSaveState(this.save));
    this.showToast('Garden saved safely.');
  }

  public buyUpgrade(id: UpgradeId): boolean {
    const def = UPGRADES[id];
    const lvl = this.save.upgrades[id];
    if (!canAffordUpgrade(def, lvl, this.save.lightShards, this.save.dew)) return false;

    const cost = getUpgradeCost(def, lvl);
    this.save.lightShards -= cost.shards;
    this.save.dew -= cost.dew;
    this.save.upgrades[id] = lvl + 1;

    if (id === 'seed_satchel') {
      this.save.maxEnergy = 100 + this.save.upgrades.seed_satchel * 25;
      this.save.energy = this.save.maxEnergy;
    }

    this.audio.playUpgrade();
    this.showToast(`Upgraded ${def.name} to Tier ${lvl + 1}!`);
    this.saveProgressNow();
    this.emitHud();
    return true;
  }

  public claimQuest(questId: string): boolean {
    if (this.save.claimedQuests.includes(questId)) return false;
    const quest = QUESTS.find((q) => q.id === questId);
    if (!quest) return false;
    const prog = evaluateQuestProgress(this.save, quest);
    if (prog < quest.target) return false;

    this.save.claimedQuests.push(questId);
    this.save.lightShards += quest.rewardShards;
    this.save.dew += quest.rewardDew;
    this.audio.playDiscover();
    this.showToast(`Quest Complete: +${quest.rewardShards} Shards & +${quest.rewardDew} Dew!`);
    this.saveProgressNow();
    this.emitHud();
    return true;
  }

  public fastTravel(islandId: IslandId): void {
    if (!this.save.unlockedIslands.includes(islandId)) return;
    const def = ISLANDS[islandId];
    this.save.playerX = def.centerX;
    this.save.playerZ = def.centerZ + 2;
    this.currentIsland = islandId;
    this.clickMoveTarget = null;
    this.pendingInteractTarget = null;
    this.particles.emit(this.save.playerX, 1.0, this.save.playerZ, 0x9ef7ff, 14, 2.2);
    this.audio.playDiscover();
    this.showToast(`Arrived at ${def.name}`);
    this.emitHud();
  }

  public hasExistingSave(): boolean {
    return Boolean(localStorage.getItem(SAVE_STORAGE_KEY));
  }

  // --- Gameplay Interaction Logic ---
  private findNearestInteractiveAt(
    x: number,
    z: number,
    maxDist: number,
  ): { kind: string; id: string; x: number; z: number } | null {
    let bestKind = '';
    let bestId = '';
    let bestX = 0;
    let bestZ = 0;
    let bestDist = Infinity;

    const consider = (kind: string, id: string, ox: number, oz: number) => {
      const d = Math.hypot(ox - x, oz - z);
      if (d <= maxDist && d < bestDist) {
        bestKind = kind;
        bestId = id;
        bestX = ox;
        bestZ = oz;
        bestDist = d;
      }
    };

    for (const w of this.save.weeds) {
      if (!w.cleared && this.save.unlockedIslands.includes(w.island)) consider('weed', w.id, w.x, w.z);
    }
    for (const p of this.save.plots) {
      if (this.save.unlockedIslands.includes(p.island)) consider('plot', p.id, p.x, p.z);
    }
    for (const c of this.save.caches) {
      if (!c.discovered && this.save.unlockedIslands.includes(c.island)) consider('cache', c.id, c.x, c.z);
    }
    for (const s of this.save.spirits) {
      if (this.save.unlockedIslands.includes(s.island)) consider('spirit', s.id, s.x, s.z);
    }
    consider('well', 'meadow_well', -7.5, 2.5);
    if (!this.save.unlockedIslands.includes('ruins')) {
      consider('bridge_ruins', 'bridge_ruins', 15.2, -1);
    }
    if (!this.save.unlockedIslands.includes('sanctuary')) {
      consider('bridge_sanctuary', 'bridge_sanctuary', -15.2, -1);
    }

    return bestDist <= maxDist ? { kind: bestKind, id: bestId, x: bestX, z: bestZ } : null;
  }

  private performContextualAction(): void {
    // 1. Place Sprinkler if that tool is selected
    if (this.activeTool === 'sprinkler') {
      const maxSprinklers = this.save.upgrades.auto_sprinkler;
      if (maxSprinklers <= 0) {
        this.showToast('Unlock Dew Sprinklers in the Upgrades Workshop first!');
        return;
      }
      if (this.save.sprinklers.length >= maxSprinklers) {
        this.showToast(`All ${maxSprinklers} sprinklers already placed.`);
        return;
      }
      const sp = {
        id: `sp_${Date.now()}`,
        island: this.currentIsland,
        x: this.save.playerX,
        z: this.save.playerZ,
        pulseTimer: 0,
      };
      this.save.sprinklers.push(sp);
      const vis = buildSprinklerVisual(sp);
      this.sprinklerVisuals.set(sp.id, vis);
      this.scene.add(vis);
      this.particles.emit(sp.x, 0.8, sp.z, 0x8ae8ff, 14, 2.2);
      this.audio.playUpgrade();
      this.showToast('Placed Brass Dew Sprinkler!');
      this.emitHud();
      return;
    }

    const near = this.findNearestInteractiveAt(this.save.playerX, this.save.playerZ, 2.85);
    if (near) {
      this.executeInteraction(near);
    } else {
      // Water splash animation in front of player
      this.playerScaleY = 0.82;
      this.particles.emit(
        this.save.playerX + Math.sin(this.playerFacing) * 0.9,
        0.7,
        this.save.playerZ + Math.cos(this.playerFacing) * 0.9,
        0x79dcff,
        6,
        1.8,
      );
      this.audio.playWater();
    }
  }

  private executeInteraction(target: { kind: string; id: string; x: number; z: number }): void {
    // Face target
    this.playerFacing = Math.atan2(target.x - this.save.playerX, target.z - this.save.playerZ);
    this.playerScaleY = 0.78;

    if (target.kind === 'weed') {
      const weed = this.save.weeds.find((w) => w.id === target.id);
      if (!weed || weed.cleared) return;
      weed.cleared = true;
      this.registerCombo();
      const mult = calculateComboMultiplier(this.comboCount);
      const dewGain = Math.round(weed.dewReward * mult);
      const shardGain = Math.round(weed.shardReward * mult);
      this.save.dew += dewGain;
      this.save.lightShards += shardGain;
      this.save.stats.weedsCleared += 1;

      const vis = this.weedVisuals.get(weed.id);
      if (vis) {
        this.scene.remove(vis.group);
        this.weedVisuals.delete(weed.id);
      }
      this.particles.emit(weed.x, 0.6, weed.z, 0x7cd470, 14, 2.6);
      this.audio.playWeedSnip();
      this.advanceTutorial('clear');
      this.showToast(`Cleared Briar! +${dewGain} Dew · +${shardGain} Shards`);
      this.emitHud();
      return;
    }

    if (target.kind === 'cache') {
      const cache = this.save.caches.find((c) => c.id === target.id);
      if (!cache || cache.discovered) return;
      cache.discovered = true;
      this.save.stats.secretsFound += 1;
      this.save.lightShards += cache.shardReward;
      if (!this.save.unlockedSpecies.includes(cache.unlockSpecies)) {
        this.save.unlockedSpecies.push(cache.unlockSpecies);
      }
      this.save.seedCounts[cache.unlockSpecies] += cache.seedReward;
      this.selectedSpecies = cache.unlockSpecies;

      const vis = this.cacheVisuals.get(cache.id);
      if (vis) vis.orbMesh.visible = false;

      this.trauma = Math.min(1, this.trauma + 0.35);
      this.particles.emit(cache.x, 1.1, cache.z, 0x9ef7ff, 22, 3.2);
      this.audio.playDiscover();
      const spec = PLANT_SPECIES[cache.unlockSpecies];
      this.showToast(`Discovered ${cache.label}! Unlocked ${spec.name} (+${cache.seedReward} seeds)`);
      this.emitHud();
      return;
    }

    if (target.kind === 'spirit') {
      const spirit = this.save.spirits.find((s) => s.id === target.id);
      if (!spirit) return;
      if (!spirit.awakened) {
        spirit.awakened = true;
        this.save.lightShards += spirit.shardReward;
        this.save.energy = this.save.maxEnergy;
        this.particles.emit(spirit.x, 1.4, spirit.z, 0xffe48f, 20, 3.0);
        this.audio.playDiscover();
        this.showToast(`${spirit.name}: "${spirit.dialogue}" (+${spirit.shardReward} Shards)`);
      } else {
        this.audio.playBloom();
        this.showToast(`${spirit.name}: "${spirit.dialogue}"`);
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'well') {
      this.save.energy = this.save.maxEnergy;
      this.save.dew += 5;
      this.particles.emit(-7.5, 1.1, 2.5, 0x6dd5f2, 14, 2.4);
      this.audio.playWater();
      this.showToast('Drank from the Dew Well! Energy restored (+5 Dew).');
      this.emitHud();
      return;
    }

    if (target.kind === 'bridge_ruins') {
      const cost = ISLANDS.ruins.unlockShards;
      if (this.save.lightShards >= cost) {
        this.save.lightShards -= cost;
        this.save.unlockedIslands.push('ruins');
        this.landmarks.eastBridgeGroup.visible = true;
        this.lightBloomDirty = true;
        this.trauma = 0.45;
        this.particles.emit(18.5, 0.8, -1, 0xffe48f, 26, 3.4);
        this.audio.playDiscover();
        this.showToast('Sky Bridge Restored! Whispering Ruins is now open!');
        this.saveProgressNow();
      } else {
        this.showToast(`Need ${cost} Light Shards to restore the Whispering Ruins bridge.`);
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'bridge_sanctuary') {
      const cost = ISLANDS.sanctuary.unlockShards;
      if (this.save.lightShards >= cost) {
        this.save.lightShards -= cost;
        this.save.unlockedIslands.push('sanctuary');
        this.landmarks.westBridgeGroup.visible = true;
        this.lightBloomDirty = true;
        this.trauma = 0.45;
        this.particles.emit(-18.5, 0.8, -1, 0x9ef7ff, 26, 3.4);
        this.audio.playDiscover();
        this.showToast('Starlight Bridge Restored! Moonlit Sanctuary is now open!');
        this.saveProgressNow();
      } else {
        this.showToast(`Need ${cost} Light Shards to restore the Moonlit Sanctuary bridge.`);
      }
      this.emitHud();
      return;
    }

    if (target.kind === 'plot') {
      const plot = this.save.plots.find((p) => p.id === target.id);
      if (!plot) return;

      // Harvest if ready
      if (plot.harvestReady && plot.speciesId) {
        this.harvestPlot(plot);
        return;
      }

      // Plant if empty
      if (!plot.speciesId) {
        this.plantOnPlot(plot);
        return;
      }

      // Water growing plot (or water nearby plots with upgraded watering can!)
      this.waterPlotsAround(plot.x, plot.z);
    }
  }

  private plantOnPlot(plot: WorldSaveData['plots'][number]): void {
    let speciesId = this.selectedSpecies;
    if (this.save.seedCounts[speciesId] <= 0) {
      // Auto-fallback to any available seed, or allow free Sunbell starter seed if player has 0 seeds total!
      const alt = SPECIES_ORDER.find((id) => this.save.seedCounts[id] > 0);
      if (alt) {
        speciesId = alt;
        this.selectedSpecies = alt;
      } else {
        // Cozy anti-softlock: Sunbell sprouts freely from Dew!
        if (this.save.dew >= 5) {
          this.save.dew -= 5;
          speciesId = 'sunbell';
          this.save.seedCounts.sunbell += 1;
        } else {
          this.showToast('Out of seeds! Clear briars or harvest blooms for more.');
          return;
        }
      }
    }

    const spec = PLANT_SPECIES[speciesId];
    if (this.save.energy < spec.energyCost) {
      this.showToast('Low Gardener Energy! Rest at the Dew Well or wait a moment.');
      return;
    }

    this.save.energy -= spec.energyCost;
    this.save.seedCounts[speciesId] -= 1;
    plot.speciesId = speciesId;
    plot.stage = 'seed';
    plot.growthProgress = 0.05;
    plot.hydration = 0.35;

    const vis = this.plotVisuals.get(plot.id);
    if (vis) this.syncPlotVisual(plot, vis);

    this.registerCombo();
    this.particles.emit(plot.x, 0.35, plot.z, 0x9b744b, 10, 2.0);
    this.audio.playPlant();
    this.advanceTutorial('plant');
    this.showToast(`Planted ${spec.name}! Water it to awaken Light Bloom.`);
    this.emitHud();
  }

  private waterPlotsAround(cx: number, cz: number): void {
    const canLvl = this.save.upgrades.watering_can;
    const radius = 1.6 + canLvl * 1.1;
    let wateredAny = false;

    for (const p of this.save.plots) {
      if (!p.speciesId) continue;
      if (Math.hypot(p.x - cx, p.z - cz) <= radius) {
        p.hydration = 1.0;
        if (!p.restored) {
          p.growthProgress = Math.min(1, p.growthProgress + 0.14 + canLvl * 0.04);
        }
        const vis = this.plotVisuals.get(p.id);
        if (vis) this.syncPlotVisual(p, vis);
        this.particles.emit(p.x, 0.65, p.z, 0x6dd5f2, 10, 2.2);
        wateredAny = true;
      }
    }

    if (wateredAny) {
      this.registerCombo();
      this.audio.playWater();
      this.advanceTutorial('water');
      this.emitHud();
    }
  }

  private harvestPlot(plot: WorldSaveData['plots'][number]): void {
    if (!plot.speciesId) return;
    const spec = PLANT_SPECIES[plot.speciesId];
    this.registerCombo();
    const comboMult = calculateComboMultiplier(this.comboCount);
    const gloveMult = 1 + this.save.upgrades.magic_gloves * 0.25;

    const dewGain = Math.round(spec.dewYield * comboMult * gloveMult);
    const shardGain = Math.round(spec.shardYield * comboMult * gloveMult);
    this.save.dew += dewGain;
    this.save.lightShards += shardGain;
    this.save.seedCounts[plot.speciesId] += spec.seedYield;
    this.save.stats.harvestsCount += 1;

    plot.harvestReady = false;
    plot.harvestCooldown = 14; // Perennial bloom regrows luminous nectar!

    this.particles.emit(plot.x, 1.1, plot.z, 0xffe484, 18, 2.8);
    this.audio.playHarvest(this.comboCount);
    this.showToast(`Harvested ${spec.name}! +${dewGain} Dew · +${shardGain} Shards (x${comboMult})`);
    this.emitHud();
  }

  private registerCombo(): void {
    this.comboCount += 1;
    this.comboTimer = 5.5 + this.save.upgrades.sun_prism * 1.5;
    if (this.comboCount > this.save.stats.maxCombo) {
      this.save.stats.maxCombo = this.comboCount;
    }
  }

  private advanceTutorial(completedAction: string): void {
    const order = ['move', 'clear', 'plant', 'water', 'explore'];
    const completedIdx = order.indexOf(completedAction);
    if (completedIdx >= this.save.tutorialIndex) {
      this.save.tutorialIndex = Math.min(TUTORIAL_STEPS.length, completedIdx + 1);
    }
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    this.toastTimer = 3.8;
  }

  // --- Loop & Simulation ---
  private startLoop(): void {
    const tick = () => {
      if (this.destroyed) return;
      const now = performance.now();
      const rawDt = (now - this.lastTickTime) / 1000;
      this.lastTickTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      this.update(dt, now * 0.001);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    // Render frame 1 immediately so Title Screen & autostart never show an empty canvas on first paint
    tick();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private update(dt: number, elapsed: number): void {
    // 1. Always animate ambient clouds, waterfall, butterflies, spirits & initial Light Bloom
    if (this.lightBloomDirty) {
      this.recomputeLightBloom();
      this.lightBloomDirty = false;
    }
    this.updateAmbientWorld(dt, elapsed);

    if (this.phase === 'title') {
      // Gentle orbital flyover camera on Title Screen
      const angle = elapsed * 0.14;
      this.camera.position.set(Math.sin(angle) * 29, 14.5, Math.cos(angle) * 29);
      this.camera.lookAt(0, 0.2, -1);
      return;
    }

    if (this.phase !== 'playing') {
      return;
    }

    // 2. Day/Night Cycle & Weather Magic
    this.save.stats.playTimeSeconds += dt;
    this.save.timeOfDay = (this.save.timeOfDay + dt * 0.0055) % 1; // ~3 min full cycle
    const night = isNightTime(this.save.timeOfDay);

    this.save.weatherTimer -= dt;
    if (this.save.weatherTimer <= 0) {
      if (night) {
        this.save.weather = Math.random() < 0.45 ? 'rain' : 'starlight';
      } else {
        this.save.weather = Math.random() < 0.35 ? 'rain' : 'sunny';
      }
      this.save.weatherTimer = 36 + Math.random() * 25;
      this.showToast(
        this.save.weather === 'rain'
          ? 'Gentle Rain falls — plants grow 55% faster!'
          : this.save.weather === 'starlight'
          ? 'Starlight Night — nocturnal flowers shimmer!'
          : 'Warm Sunlight — Gardener Energy restores swiftly.',
      );
    }
    this.audio.setAtmosphere(night, this.save.weather);
    this.updateAtmosphereLighting(night);

    // 3. Player Energy regen & Combo decay
    const energyRegen =
      (this.save.weather === 'sunny' && !night ? 6.5 : 3.5) +
      this.save.upgrades.seed_satchel * 1.4;
    this.save.energy = Math.min(this.save.maxEnergy, this.save.energy + energyRegen * dt);

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.comboCount = 0;
      }
    }

    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) this.toastMessage = null;
    }

    // 4. Player Movement (WASD / Arrows / Joystick / Click-to-move)
    this.updatePlayerMovement(dt, elapsed);

    // 5. Sprinklers & Plant Growth
    this.updatePlotsAndSprinklers(dt, elapsed);

    // 6. Light Bloom terrain & grass update
    if (this.lightBloomDirty) {
      this.recomputeLightBloom();
      this.lightBloomDirty = false;
    }
    this.updateFoliageReaction(elapsed);

    // 7. Particles & Bloom shockwave
    this.particles.update(dt);
    if (this.bloomWaveTimer > 0) {
      this.bloomWaveTimer -= dt;
      const t = 1 - Math.max(0, this.bloomWaveTimer) / 0.85;
      this.bloomWaveMesh.scale.setScalar(1 + t * 5.8);
      (this.bloomWaveMesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.72;
    } else {
      (this.bloomWaveMesh.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    // 8. Context prompt & Proximity highlight
    this.updateContextPrompt(elapsed);

    // 9. Camera exponential damping + trauma shake
    this.updateGameplayCamera(dt);

    // 10. Auto-save & HUD throttle (<= 8 Hz)
    this.autoSaveTimer += dt;
    if (this.autoSaveTimer >= 6) {
      this.autoSaveTimer = 0;
      localStorage.setItem(SAVE_STORAGE_KEY, serializeSaveState(this.save));
    }
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.12) {
      this.hudEmitTimer = 0;
      this.emitHud();
    }
  }

  private updatePlayerMovement(dt: number, elapsed: number): void {
    let inputX = this.joyVec.x;
    let inputZ = this.joyVec.z;

    if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) inputZ -= 1;
    if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) inputZ += 1;
    if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) inputX -= 1;
    if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) inputX += 1;

    if (Math.hypot(inputX, inputZ) > 0.08) {
      this.clickMoveTarget = null;
      this.pendingInteractTarget = null;
    } else if (this.clickMoveTarget) {
      const dx = this.clickMoveTarget.x - this.save.playerX;
      const dz = this.clickMoveTarget.z - this.save.playerZ;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.75) {
        this.clickMoveTarget = null;
        if (this.pendingInteractTarget) {
          this.executeInteraction(this.pendingInteractTarget);
          this.pendingInteractTarget = null;
        }
      } else {
        // World-space direction converted back into raw movement
        const worldDirX = dx / dist;
        const worldDirZ = dz / dist;
        const speed = 6.2 * (1 + this.save.upgrades.swift_boots * 0.14);
        this.applyMoveDelta(worldDirX * speed * dt, worldDirZ * speed * dt, elapsed);
        return;
      }
    }

    const mag = Math.hypot(inputX, inputZ);
    if (mag > 0.05) {
      const nx = inputX / Math.max(1, mag);
      const nz = inputZ / Math.max(1, mag);
      // Rotate input vector by camera yaw so W always moves visually up-screen!
      const cos = Math.cos(this.camYaw);
      const sin = Math.sin(this.camYaw);
      const worldX = nx * cos + nz * sin;
      const worldZ = -nx * sin + nz * cos;
      const speed = 6.4 * (1 + this.save.upgrades.swift_boots * 0.14);
      this.applyMoveDelta(worldX * speed * dt, worldZ * speed * dt, elapsed);
      if (this.save.tutorialIndex === 0 && this.walkDist > 2.2) {
        this.advanceTutorial('move');
      }
    } else {
      // Idle breathing
      this.gardener.leftFoot.position.z = THREE.MathUtils.damp(this.gardener.leftFoot.position.z, 0.04, 12, dt);
      this.gardener.rightFoot.position.z = THREE.MathUtils.damp(this.gardener.rightFoot.position.z, -0.04, 12, dt);
      this.gardener.bodyGroup.position.y = Math.sin(elapsed * 2.5) * 0.025;
    }

    // Squash & stretch recovery
    this.playerScaleY = THREE.MathUtils.damp(this.playerScaleY, 1, 14, dt);
    const invXZ = 1 / Math.sqrt(this.playerScaleY);
    this.gardener.bodyGroup.scale.set(invXZ, this.playerScaleY, invXZ);
    this.gardener.root.rotation.y = this.playerFacing;
  }

  private applyMoveDelta(dx: number, dz: number, elapsed: number): void {
    const res = resolvePlayerMovement(
      this.save.playerX,
      this.save.playerZ,
      this.save.playerX + dx,
      this.save.playerZ + dz,
      this.save.unlockedIslands,
    );
    const moved = Math.hypot(res.x - this.save.playerX, res.z - this.save.playerZ);
    this.save.playerX = res.x;
    this.save.playerZ = res.z;
    this.currentIsland = res.island;

    if (moved > 0.001) {
      this.playerFacing = Math.atan2(dx, dz);
      this.walkDist += moved;
      const stride = Math.sin(this.walkDist * 4.5);
      this.gardener.leftFoot.position.z = stride * 0.16;
      this.gardener.rightFoot.position.z = -stride * 0.16;
      this.gardener.bodyGroup.position.y = Math.abs(stride) * 0.08;
      this.gardener.hatGroup.rotation.z = stride * 0.05;

      this.stepSoundCooldown -= 0.016;
      if (this.stepSoundCooldown <= 0 && Math.abs(stride) > 0.92) {
        this.audio.playStep();
        this.stepSoundCooldown = 0.24;
      }
    }

    const gy = getGroundHeightAt(this.save.playerX, this.save.playerZ);
    this.gardener.root.position.set(this.save.playerX, gy, this.save.playerZ);
    this.gardener.root.rotation.y = this.playerFacing;
    this.playerLight.position.set(this.save.playerX, gy + 1.5, this.save.playerZ);
    void elapsed;
  }

  private updatePlotsAndSprinklers(dt: number, elapsed: number): void {
    // Sprinklers pulse every 3.5 seconds
    for (const sp of this.save.sprinklers) {
      const vis = this.sprinklerVisuals.get(sp.id);
      if (vis) {
        const head = vis.getObjectByName('sprinklerHead');
        if (head) head.rotation.y += dt * 3.2;
      }
      sp.pulseTimer += dt;
      if (sp.pulseTimer >= 3.5) {
        sp.pulseTimer = 0;
        this.particles.emit(sp.x, 0.7, sp.z, 0x7be8ff, 6, 1.8);
      }
    }

    const canLvl = this.save.upgrades.watering_can;
    let newlyRestored = false;

    for (const plot of this.save.plots) {
      const vis = this.plotVisuals.get(plot.id);
      if (!vis) continue;

      if (!plot.speciesId) continue;

      const nearSprinkler = this.save.sprinklers.some(
        (sp) => Math.hypot(sp.x - plot.x, sp.z - plot.z) <= 5.5,
      );

      if (this.save.weather === 'rain' || nearSprinkler) {
        plot.hydration = Math.min(1, plot.hydration + dt * 0.35);
      } else {
        plot.hydration = Math.max(0, plot.hydration - dt * 0.045);
      }

      if (!plot.restored) {
        const rate = computeGrowthRate(
          plot.speciesId,
          plot.hydration,
          this.save.weather,
          this.save.timeOfDay,
          canLvl,
          nearSprinkler,
        );
        plot.growthProgress = Math.min(1, plot.growthProgress + rate * dt);
        plot.stage = stageFromProgress(plot.growthProgress);

        if (plot.growthProgress >= 1) {
          plot.restored = true;
          plot.harvestReady = true;
          this.save.stats.plantsBloomed += 1;
          newlyRestored = true;
          this.lightBloomDirty = true;

          // Celebrate Light Bloom!
          this.bloomWaveMesh.position.set(plot.x, getGroundHeightAt(plot.x, plot.z) + 0.12, plot.z);
          this.bloomWaveTimer = 0.85;
          this.trauma = Math.min(1, this.trauma + 0.28);
          this.particles.emit(plot.x, 0.9, plot.z, 0xffe484, 20, 3.0);
          this.audio.playBloom();
          this.showToast(`${PLANT_SPECIES[plot.speciesId].name} bloomed! Light Bloom restored the land!`);

          if (calculateTotalRestorationPercent(this.save) >= 100) {
            this.setPhase('gameover');
          }
        }
      } else if (!plot.harvestReady) {
        plot.harvestCooldown -= dt * (this.save.weather === 'rain' ? 1.5 : 1);
        if (plot.harvestCooldown <= 0) {
          plot.harvestReady = true;
        }
      }

      this.syncPlotVisual(plot, vis);

      // Gentle sway & harvest shimmer on living plants
      vis.plantContainer.rotation.z = Math.sin(elapsed * 2.1 + plot.x) * 0.055;
      if (plot.harvestReady) {
        const bob = 1 + Math.sin(elapsed * 4.2 + plot.z) * 0.06;
        vis.plantContainer.scale.setScalar(bob);
      } else {
        vis.plantContainer.scale.setScalar(1);
      }
    }

    if (newlyRestored) {
      this.saveProgressNow();
      this.emitHud();
    }
  }

  private recomputeLightBloom(): void {
    const prismBonus = this.save.upgrades.sun_prism * 1.4;
    const sources: Array<{ x: number; z: number; r: number; isSanctuary: boolean }> = [
      // Starting Lantern Shrine gives warm sanctuary circle
      { x: 0, z: -7.5, r: 8.5, isSanctuary: false },
    ];
    if (this.save.unlockedIslands.includes('ruins')) {
      sources.push({ x: 34, z: -11.5, r: 5.5, isSanctuary: false });
    }
    if (this.save.unlockedIslands.includes('sanctuary')) {
      sources.push({ x: -34, z: -11.5, r: 6.5, isSanctuary: true });
    }

    for (const p of this.save.plots) {
      if (!p.speciesId) continue;
      if (p.restored || p.growthProgress > 0.25) {
        const spec = PLANT_SPECIES[p.speciesId];
        const factor = p.restored ? 1 : 0.45;
        sources.push({
          x: p.x,
          z: p.z,
          r: (spec.lightRadius + prismBonus) * factor,
          isSanctuary: p.island === 'sanctuary',
        });
      }
    }

    (['meadow', 'ruins', 'sanctuary'] as IslandId[]).forEach((id) => {
      const b = this.islands[id];
      const posAttr = b.grassGeo.attributes.position;
      const colAttr = b.grassGeo.attributes.color;
      for (let i = 0; i < posAttr.count; i++) {
        const wx = b.centerX + posAttr.getX(i);
        const wz = b.centerZ + posAttr.getZ(i);
        let bloomAmt = 0;
        for (let s = 0; s < sources.length; s++) {
          const src = sources[s];
          const d = Math.hypot(wx - src.x, wz - src.z);
          if (d < src.r) {
            const val = 1 - d / src.r;
            if (val > bloomAmt) bloomAmt = val;
          }
        }
        const target = id === 'sanctuary' ? SANCTUARY_BLOOM : i % 2 === 0 ? BLOOM_GRASS_A : BLOOM_GRASS_B;
        _colorA.copy(WITHERED_GRASS).lerp(target, Math.min(1, bloomAmt * 1.45));
        colAttr.setXYZ(i, _colorA.r, _colorA.g, _colorA.b);
      }
      colAttr.needsUpdate = true;
    });

    // Color foliage instances based on bloom sources
    for (let i = 0; i < this.foliageMeta.length; i++) {
      const m = this.foliageMeta[i];
      let bloom = 0;
      for (let s = 0; s < sources.length; s++) {
        const d = Math.hypot(m.x - sources[s].x, m.z - sources[s].z);
        if (d < sources[s].r) bloom = Math.max(bloom, 1 - d / sources[s].r);
      }
      if (m.isFlower && bloom > 0.25) {
        _colorB.setHex(i % 2 === 0 ? 0xffa8cb : 0xffe478);
      } else {
        _colorB.copy(WITHERED_GRASS).lerp(BLOOM_GRASS_B, Math.min(1, bloom * 1.4));
      }
      this.foliageMesh.setColorAt(i, _colorB);
    }
    if (this.foliageMesh.instanceColor) this.foliageMesh.instanceColor.needsUpdate = true;
  }

  private updateFoliageReaction(elapsed: number): void {
    // Grass & flowers react to player footsteps + wind sway
    for (let i = 0; i < this.foliageMeta.length; i++) {
      const m = this.foliageMeta[i];
      const dx = m.x - this.save.playerX;
      const dz = m.z - this.save.playerZ;
      const distSq = dx * dx + dz * dz;
      const sway = Math.sin(elapsed * 2.2 + m.phase) * 0.1;

      _dummy.position.set(m.x, getGroundHeightAt(m.x, m.z), m.z);
      if (distSq < 2.25) {
        const push = (1 - Math.sqrt(distSq) / 1.5) * 0.65;
        _dummy.rotation.set(dz * push, 0, -dx * push);
      } else {
        _dummy.rotation.set(sway * 0.5, 0, sway);
      }
      _dummy.scale.setScalar(m.scale);
      _dummy.updateMatrix();
      this.foliageMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.foliageMesh.instanceMatrix.needsUpdate = true;
  }

  private updateAmbientWorld(dt: number, elapsed: number): void {
    // Waterfall ripple
    this.landmarks.waterfallMesh.scale.x = 1 + Math.sin(elapsed * 6) * 0.06;

    // Trees sway gently in wind
    for (let i = 0; i < this.landmarks.swayingTrees.length; i++) {
      const canopy = this.landmarks.swayingTrees[i].getObjectByName('treeCanopy');
      if (canopy) {
        canopy.rotation.z = Math.sin(elapsed * 1.4 + i) * 0.035;
      }
    }

    // Clouds drift lazily
    for (const c of this.landmarks.clouds) {
      c.position.x = (c.userData.baseX as number) + Math.sin(elapsed * 0.12 + (c.userData.phase as number)) * 4.5;
    }

    // Butterflies flutter & follow player
    for (const b of this.butterflies) {
      const flap = Math.sin(elapsed * 15 + b.phase) * 0.85;
      b.wingL.rotation.y = flap;
      b.wingR.rotation.y = -flap;
      const targetX = b.followsPlayer ? this.save.playerX + Math.cos(elapsed * 0.9 + b.phase) * 1.8 : b.anchorX + Math.cos(elapsed * 0.7 + b.phase) * 2.5;
      const targetZ = b.followsPlayer ? this.save.playerZ + Math.sin(elapsed * 0.9 + b.phase) * 1.8 : b.anchorZ + Math.sin(elapsed * 0.7 + b.phase) * 2.5;
      b.group.position.x = THREE.MathUtils.damp(b.group.position.x, targetX, 3.2, dt);
      b.group.position.z = THREE.MathUtils.damp(b.group.position.z, targetZ, 3.2, dt);
      b.group.position.y = 1.45 + Math.sin(elapsed * 3.1 + b.phase) * 0.25;
      b.group.rotation.y = Math.atan2(targetX - b.group.position.x, targetZ - b.group.position.z);
    }

    // Spirits & Secret Cache orbs bob gently
    this.spiritVisuals.forEach((sv, idx) => {
      sv.body.position.y = 1.15 + Math.sin(elapsed * 2.2 + idx.length) * 0.14;
    });
    this.cacheVisuals.forEach((cv) => {
      if (cv.orbMesh.visible) {
        cv.orbMesh.rotation.y += dt * 1.8;
        cv.orbMesh.position.y = 1.12 + Math.sin(elapsed * 3.0) * 0.1;
      }
    });

    // Rain particles
    if (this.save.weather === 'rain') {
      this.rainMesh.visible = true;
      const count = this.rainPositions.length / 3;
      for (let i = 0; i < count; i++) {
        this.rainPositions[i * 3 + 1] -= 15 * dt;
        this.rainPositions[i * 3] -= 2.2 * dt;
        if (this.rainPositions[i * 3 + 1] < -2) {
          this.rainPositions[i * 3] = this.save.playerX + (Math.random() - 0.5) * 30;
          this.rainPositions[i * 3 + 1] = 14 + Math.random() * 4;
          this.rainPositions[i * 3 + 2] = this.save.playerZ + (Math.random() - 0.5) * 30;
        }
        _dummy.position.set(
          this.rainPositions[i * 3],
          this.rainPositions[i * 3 + 1],
          this.rainPositions[i * 3 + 2],
        );
        _dummy.rotation.set(0, 0, 0.15);
        _dummy.scale.setScalar(1);
        _dummy.updateMatrix();
        this.rainMesh.setMatrixAt(i, _dummy.matrix);
      }
      this.rainMesh.instanceMatrix.needsUpdate = true;
    } else {
      this.rainMesh.visible = false;
    }
  }

  private updateAtmosphereLighting(night: boolean): void {
    const t = this.save.timeOfDay;
    // Day warmth peak around t=0.25, night depth around t=0.75
    const sunElev = Math.sin(t * Math.PI * 2); // +1 noon, -1 midnight
    const dayFactor = THREE.MathUtils.clamp((sunElev + 0.25) / 1.25, 0, 1);

    const daySky = this.save.weather === 'rain' ? 0x7e9eb0 : 0x9bd2e8;
    const nightSky = 0x1a2640;
    _colorA.setHex(nightSky).lerp(_colorB.setHex(daySky), dayFactor);
    (this.scene.background as THREE.Color).copy(_colorA);
    this.fog.color.copy(_colorA);

    this.dirLight.intensity = 0.45 + dayFactor * 1.25;
    this.dirLight.color.setHex(night ? 0x8eb5ff : 0xfff0cc);
    this.hemiLight.intensity = 0.5 + dayFactor * 0.45;
    this.playerLight.intensity = night ? 2.1 : 0.7;
    this.gardener.lanternMat.emissiveIntensity = night ? 2.4 : 1.1;
  }

  private updateContextPrompt(elapsed: number): void {
    // Reset all plot rings first
    this.plotVisuals.forEach((v) => {
      const p = this.save.plots.find((pl) => pl.id === v.id);
      if (p?.harvestReady) {
        v.ringMat.color.setHex(0xffe484);
        v.ringMat.opacity = 0.48 + Math.sin(elapsed * 4) * 0.2;
      } else {
        v.ringMat.opacity = 0;
      }
    });

    const near = this.findNearestInteractiveAt(this.save.playerX, this.save.playerZ, 2.85);
    if (!near) {
      this.contextPrompt = null;
      this.contextActionLabel = null;
      return;
    }

    if (near.kind === 'plot') {
      const vis = this.plotVisuals.get(near.id);
      if (vis) {
        vis.ringMat.color.setHex(0x9bf7a8);
        vis.ringMat.opacity = 0.75;
      }
      const p = this.save.plots.find((pl) => pl.id === near.id);
      if (p) {
        if (p.harvestReady && p.speciesId) {
          this.contextPrompt = `Harvest ${PLANT_SPECIES[p.speciesId].name}`;
          this.contextActionLabel = 'Harvest';
        } else if (!p.speciesId) {
          this.contextPrompt = `Plant ${PLANT_SPECIES[this.selectedSpecies].name} Seed`;
          this.contextActionLabel = 'Plant Seed';
        } else if (!p.restored) {
          this.contextPrompt = `Water ${PLANT_SPECIES[p.speciesId].name} (${Math.round(p.growthProgress * 100)}%)`;
          this.contextActionLabel = 'Water';
        } else {
          this.contextPrompt = `${PLANT_SPECIES[p.speciesId].name} (Regrowing...)`;
          this.contextActionLabel = null;
        }
      }
    } else if (near.kind === 'weed') {
      this.contextPrompt = 'Snip Withered Briar (+Dew & Shards)';
      this.contextActionLabel = 'Snip Briar';
    } else if (near.kind === 'cache') {
      const c = this.save.caches.find((ch) => ch.id === near.id);
      this.contextPrompt = c ? `Inspect ${c.label}` : 'Discover Secret';
      this.contextActionLabel = 'Discover';
    } else if (near.kind === 'spirit') {
      const s = this.save.spirits.find((sp) => sp.id === near.id);
      this.contextPrompt = s ? `Speak with ${s.name}` : 'Awaken Spirit';
      this.contextActionLabel = 'Speak';
    } else if (near.kind === 'well') {
      this.contextPrompt = 'Drink from Dew Well (Restore Energy)';
      this.contextActionLabel = 'Drink Dew';
    } else if (near.kind === 'bridge_ruins') {
      this.contextPrompt = `Repair East Bridge (${ISLANDS.ruins.unlockShards} Light Shards)`;
      this.contextActionLabel = 'Repair Bridge';
    } else if (near.kind === 'bridge_sanctuary') {
      this.contextPrompt = `Repair West Bridge (${ISLANDS.sanctuary.unlockShards} Light Shards)`;
      this.contextActionLabel = 'Repair Bridge';
    }
  }

  private updateGameplayCamera(dt: number): void {
    this.camYaw = THREE.MathUtils.damp(this.camYaw, this.targetCamYaw, 8, dt);
    this.camZoom = THREE.MathUtils.damp(this.camZoom, this.targetCamZoom, 8, dt);

    const gy = getGroundHeightAt(this.save.playerX, this.save.playerZ);
    this.camFocus.x = THREE.MathUtils.damp(this.camFocus.x, this.save.playerX, 7.5, dt);
    this.camFocus.y = THREE.MathUtils.damp(this.camFocus.y, gy + 0.65, 7.5, dt);
    this.camFocus.z = THREE.MathUtils.damp(this.camFocus.z, this.save.playerZ, 7.5, dt);

    const pitch = 0.51; // ~29 deg elevated isometric vista showing island rim & sky horizon
    const horizDist = Math.cos(pitch) * this.camZoom;
    const vertDist = Math.sin(pitch) * this.camZoom;

    let shakeX = 0;
    let shakeY = 0;
    if (this.trauma > 0.001) {
      const mag = this.trauma * this.trauma * 0.45;
      shakeX = (Math.random() * 2 - 1) * mag;
      shakeY = (Math.random() * 2 - 1) * mag;
      this.trauma = Math.max(0, this.trauma - dt * 1.9);
    }

    this.camera.position.set(
      this.camFocus.x + Math.sin(this.camYaw) * horizDist + shakeX,
      this.camFocus.y + vertDist + shakeY,
      this.camFocus.z + Math.cos(this.camYaw) * horizDist,
    );
    this.camera.lookAt(this.camFocus);

    // Keep directional shadow frustum centered near player
    this.dirLight.position.set(this.camFocus.x + 18, 28, this.camFocus.z + 16);
    this.dirLight.target.position.copy(this.camFocus);
  }

  public getHudSnapshot(): HudSnapshot {
    const islandPercents: Record<IslandId, number> = {
      meadow: calculateIslandRestorationPercent(this.save, 'meadow'),
      ruins: calculateIslandRestorationPercent(this.save, 'ruins'),
      sanctuary: calculateIslandRestorationPercent(this.save, 'sanctuary'),
    };
    return {
      phase: this.phase,
      dew: this.save.dew,
      lightShards: this.save.lightShards,
      energy: Math.round(this.save.energy),
      maxEnergy: this.save.maxEnergy,
      comboCount: this.comboCount,
      comboTimer: this.comboTimer,
      comboMultiplier: calculateComboMultiplier(this.comboCount),
      activeTool: this.activeTool,
      selectedSpecies: this.selectedSpecies,
      unlockedSpecies: [...this.save.unlockedSpecies],
      seedCounts: { ...this.save.seedCounts },
      upgrades: { ...this.save.upgrades },
      unlockedIslands: [...this.save.unlockedIslands],
      currentIsland: this.currentIsland,
      restorationPercent: calculateTotalRestorationPercent(this.save),
      islandPercents,
      timeOfDay: this.save.timeOfDay,
      isNight: isNightTime(this.save.timeOfDay),
      weather: this.save.weather,
      tutorialStep: TUTORIAL_STEPS[this.save.tutorialIndex] ?? null,
      contextPrompt: this.contextPrompt,
      contextActionLabel: this.contextActionLabel,
      toastMessage: this.toastMessage,
      muted: this.audio.isMuted(),
      stats: { ...this.save.stats },
      claimedQuests: [...this.save.claimedQuests],
      sprinklersPlaced: this.save.sprinklers.length,
      maxSprinklers: this.save.upgrades.auto_sprinkler,
      playerX: this.save.playerX,
      playerZ: this.save.playerZ,
    };
  }

  private emitHud(): void {
    this.onHudUpdate(this.getHudSnapshot());
  }

  public dispose(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    document.removeEventListener('visibilitychange', this.handleVisibility);

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointerdown', this.handlePointerDown);
    canvas.removeEventListener('wheel', this.handleWheel);

    this.audio.dispose();
    this.renderer.dispose();
  }
}
