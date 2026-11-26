import * as THREE from 'three';
import { ISLANDS, PLANT_SPECIES, getGroundHeightAt } from './logic';
import {
  GardenPlotState,
  IslandId,
  PlantSpeciesId,
  SecretCacheState,
  SpiritState,
  SprinklerState,
  WeedState,
} from './types';

export interface ProceduralTextures {
  grassBump: THREE.CanvasTexture;
  stoneBump: THREE.CanvasTexture;
  shadowDisc: THREE.CanvasTexture;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // Tileable grass/soil micro-relief bump texture
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 128;
  gCanvas.height = 128;
  const gCtx = gCanvas.getContext('2d')!;
  gCtx.fillStyle = '#808080';
  gCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 128;
    const y = (i * 137) % 128;
    const v = 100 + ((i * 29) % 55);
    gCtx.fillStyle = `rgb(${v},${v},${v})`;
    gCtx.fillRect(x, y, 2, 4);
  }
  const grassBump = new THREE.CanvasTexture(gCanvas);
  grassBump.wrapS = THREE.RepeatWrapping;
  grassBump.wrapT = THREE.RepeatWrapping;
  grassBump.repeat.set(6, 6);
  grassBump.anisotropy = maxAnisotropy;

  // Stone micro-relief
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 128;
  sCanvas.height = 128;
  const sCtx = sCanvas.getContext('2d')!;
  sCtx.fillStyle = '#7c7c7c';
  sCtx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 420; i++) {
    const x = (i * 53) % 128;
    const y = (i * 97) % 128;
    const w = 4 + (i % 7);
    const h = 3 + (i % 5);
    const v = 90 + ((i * 31) % 70);
    sCtx.fillStyle = `rgb(${v},${v},${v})`;
    sCtx.fillRect(x, y, w, h);
  }
  const stoneBump = new THREE.CanvasTexture(sCanvas);
  stoneBump.wrapS = THREE.RepeatWrapping;
  stoneBump.wrapT = THREE.RepeatWrapping;
  stoneBump.repeat.set(3, 3);
  stoneBump.anisotropy = maxAnisotropy;

  // Soft radial contact shadow disc
  const shCanvas = document.createElement('canvas');
  shCanvas.width = 64;
  shCanvas.height = 64;
  const shCtx = shCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(12, 18, 14, 0.72)');
  grad.addColorStop(0.6, 'rgba(12, 18, 14, 0.3)');
  grad.addColorStop(1, 'rgba(12, 18, 14, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 64, 64);
  const shadowDisc = new THREE.CanvasTexture(shCanvas);

  return { grassBump, stoneBump, shadowDisc };
}

export interface IslandMeshBundle {
  id: IslandId;
  group: THREE.Group;
  grassGeo: THREE.BufferGeometry;
  grassBasePos: Float32Array;
  grassColors: Float32Array;
  centerX: number;
  centerZ: number;
  radius: number;
}

export function buildIslandMesh(
  id: IslandId,
  textures: ProceduralTextures,
): IslandMeshBundle {
  const def = ISLANDS[id];
  const group = new THREE.Group();
  group.position.set(def.centerX, 0, def.centerZ);

  // 1. Subdivided top meadow plateau for dynamic Light Bloom vertex coloring
  const radialSegs = 48;
  const ringSegs = 24;
  const topGeo = new THREE.CylinderGeometry(def.radius, def.radius * 0.96, 0.7, radialSegs, 1, false);
  // Let's build a dedicated high-detail top cap disc with radial rings for smooth Light Bloom gradients
  topGeo.dispose();

  const capGeo = buildSubdividedCapGeometry(def.radius, radialSegs, ringSegs, def.centerX, def.centerZ);
  const grassMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0.02,
    bumpMap: textures.grassBump,
    bumpScale: 0.04,
  });
  const capMesh = new THREE.Mesh(capGeo, grassMat);
  capMesh.receiveShadow = true;
  group.add(capMesh);

  // 2. Rim grass overhang collar
  const rimGeo = new THREE.CylinderGeometry(def.radius * 1.01, def.radius * 0.94, 0.95, 28, 1);
  const rimMat = new THREE.MeshStandardMaterial({
    color: id === 'sanctuary' ? 0x4f6d63 : 0x5c7c57,
    roughness: 0.9,
    metalness: 0.0,
    flatShading: true,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.y = -0.46;
  rimMesh.receiveShadow = true;
  group.add(rimMesh);

  // 3. Sculpted tapered rocky island underside (multi-tier low-poly stone spires)
  const rockMat = new THREE.MeshStandardMaterial({
    color: id === 'ruins' ? 0x6f685e : id === 'sanctuary' ? 0x545968 : 0x67615a,
    roughness: 0.92,
    metalness: 0.05,
    flatShading: true,
    bumpMap: textures.stoneBump,
    bumpScale: 0.06,
  });

  const mainConeGeo = new THREE.ConeGeometry(def.radius * 0.92, def.radius * 0.95, 11, 2);
  mainConeGeo.rotateX(Math.PI);
  // Organic vertex perturbation on rock underside
  const rPos = mainConeGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i);
    const vy = rPos.getY(i);
    const vz = rPos.getZ(i);
    const n = Math.sin(vx * 0.6 + vy * 0.5) * Math.cos(vz * 0.6) * 0.9;
    rPos.setXYZ(i, vx + n * 0.45, vy, vz + n * 0.45);
  }
  mainConeGeo.computeVertexNormals();
  const mainCone = new THREE.Mesh(mainConeGeo, rockMat);
  mainCone.position.y = -def.radius * 0.48 - 0.85;
  group.add(mainCone);

  // Secondary hanging rock spires around rim
  for (let i = 0; i < 6; i++) {
    const angle = (i / 6) * Math.PI * 2 + 0.35;
    const dist = def.radius * 0.52;
    const spireH = 4.5 + (i % 3) * 2.2;
    const spireGeo = new THREE.ConeGeometry(2.4 + (i % 2) * 0.9, spireH, 6);
    spireGeo.rotateX(Math.PI);
    const spire = new THREE.Mesh(spireGeo, rockMat);
    spire.position.set(Math.cos(angle) * dist, -spireH * 0.5 - 0.9, Math.sin(angle) * dist);
    group.add(spire);
  }

  // Natural perimeter rocks / mossy boulders
  const boulderMat = new THREE.MeshStandardMaterial({
    color: 0x7c7a74,
    roughness: 0.86,
    metalness: 0.04,
    flatShading: true,
  });
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + (id === 'meadow' ? 0.2 : 0.7);
    // Keep bridge openings clear on east (0 rad) and west (PI rad)
    const cos = Math.cos(angle);
    if (Math.abs(cos) > 0.88 && Math.abs(Math.sin(angle)) < 0.42) continue;
    const r = def.radius - 1.1;
    const bx = Math.cos(angle) * r;
    const bz = Math.sin(angle) * r;
    const bGeo = new THREE.DodecahedronGeometry(0.75 + (i % 3) * 0.25, 0);
    const bMesh = new THREE.Mesh(bGeo, boulderMat);
    bMesh.position.set(bx, getGroundHeightAt(def.centerX + bx, def.centerZ + bz) + 0.2, bz);
    bMesh.rotation.set(i * 0.5, i * 1.1, 0);
    bMesh.scale.set(1.2, 0.75, 1.0);
    bMesh.castShadow = true;
    bMesh.receiveShadow = true;
    group.add(bMesh);
  }

  return {
    id,
    group,
    grassGeo: capGeo,
    grassBasePos: capGeo.attributes.position.array as Float32Array,
    grassColors: capGeo.attributes.color.array as Float32Array,
    centerX: def.centerX,
    centerZ: def.centerZ,
    radius: def.radius,
  };
}

function buildSubdividedCapGeometry(
  radius: number,
  radialSegs: number,
  ringSegs: number,
  worldOffsetX: number,
  worldOffsetZ: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Center vertex
  const cY = getGroundHeightAt(worldOffsetX, worldOffsetZ);
  positions.push(0, cY, 0);
  colors.push(0.45, 0.44, 0.42);
  uvs.push(0.5, 0.5);

  for (let r = 1; r <= ringSegs; r++) {
    const frac = r / ringSegs;
    const rad = frac * radius;
    for (let s = 0; s < radialSegs; s++) {
      const theta = (s / radialSegs) * Math.PI * 2;
      const x = Math.cos(theta) * rad;
      const z = Math.sin(theta) * rad;
      const y = getGroundHeightAt(worldOffsetX + x, worldOffsetZ + z);
      positions.push(x, y, z);
      colors.push(0.45, 0.44, 0.42);
      uvs.push(0.5 + (x / radius) * 0.5, 0.5 + (z / radius) * 0.5);
    }
  }

  // Center fan
  for (let s = 0; s < radialSegs; s++) {
    const next = (s + 1) % radialSegs;
    indices.push(0, 1 + next, 1 + s);
  }

  // Rings
  for (let r = 1; r < ringSegs; r++) {
    const rowStart = 1 + (r - 1) * radialSegs;
    const nextRowStart = 1 + r * radialSegs;
    for (let s = 0; s < radialSegs; s++) {
      const next = (s + 1) % radialSegs;
      const a = rowStart + s;
      const b = rowStart + next;
      const c = nextRowStart + s;
      const d = nextRowStart + next;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export interface GardenerRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftFoot: THREE.Mesh;
  rightFoot: THREE.Mesh;
  toolArm: THREE.Group;
  hatGroup: THREE.Group;
  lanternMat: THREE.MeshStandardMaterial;
  shadowDisc: THREE.Mesh;
}

export function buildGardenerCharacter(textures: ProceduralTextures): GardenerRig {
  const root = new THREE.Group();

  // Contact shadow disc grounded at y = 0.02
  const shadowGeo = new THREE.CircleGeometry(0.65, 20);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.shadowDisc,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
  shadowDisc.position.y = 0.025;
  root.add(shadowDisc);

  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Boots (left & right)
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x5c3c28, roughness: 0.8, metalness: 0.05 });
  const bootGeo = new THREE.CapsuleGeometry(0.11, 0.12, 4, 8);
  const leftFoot = new THREE.Mesh(bootGeo, bootMat);
  leftFoot.position.set(-0.15, 0.14, 0.04);
  leftFoot.rotation.x = Math.PI / 2;
  leftFoot.castShadow = true;
  bodyGroup.add(leftFoot);

  const rightFoot = new THREE.Mesh(bootGeo, bootMat);
  rightFoot.position.set(0.15, 0.14, -0.04);
  rightFoot.rotation.x = Math.PI / 2;
  rightFoot.castShadow = true;
  bodyGroup.add(rightFoot);

  // Tunic / Cloak (Lathe profile)
  const cloakPts = [
    new THREE.Vector2(0.01, 0.16),
    new THREE.Vector2(0.36, 0.18),
    new THREE.Vector2(0.32, 0.48),
    new THREE.Vector2(0.22, 0.72),
    new THREE.Vector2(0.01, 0.76),
  ];
  const cloakGeo = new THREE.LatheGeometry(cloakPts, 14);
  const cloakMat = new THREE.MeshStandardMaterial({ color: 0x457d58, roughness: 0.75, metalness: 0.04 });
  const cloak = new THREE.Mesh(cloakGeo, cloakMat);
  cloak.castShadow = true;
  bodyGroup.add(cloak);

  // Cozy cream scarf collar
  const scarfGeo = new THREE.TorusGeometry(0.2, 0.065, 8, 14);
  scarfGeo.rotateX(Math.PI / 2);
  const scarfMat = new THREE.MeshStandardMaterial({ color: 0xf0e4c8, roughness: 0.85 });
  const scarf = new THREE.Mesh(scarfGeo, scarfMat);
  scarf.position.y = 0.73;
  bodyGroup.add(scarf);

  // Head
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4cfa8, roughness: 0.7 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 14, 12), skinMat);
  head.position.y = 0.94;
  head.castShadow = true;
  bodyGroup.add(head);

  // Eyes (facing +Z)
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x202722, roughness: 0.25 });
  const eyeGeo = new THREE.SphereGeometry(0.032, 8, 8);
  const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
  eyeL.position.set(-0.08, 0.95, 0.19);
  const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
  eyeR.position.set(0.08, 0.95, 0.19);
  bodyGroup.add(eyeL, eyeR);

  // Woven Sunhat (Lathe brim + crown + leaf emblem)
  const hatGroup = new THREE.Group();
  hatGroup.position.y = 1.07;
  const hatPts = [
    new THREE.Vector2(0.01, 0.28),
    new THREE.Vector2(0.19, 0.22),
    new THREE.Vector2(0.24, 0.04),
    new THREE.Vector2(0.52, -0.02),
    new THREE.Vector2(0.56, -0.06),
  ];
  const hatGeo = new THREE.LatheGeometry(hatPts, 16);
  const hatMat = new THREE.MeshStandardMaterial({
    color: 0xd9b36c,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const hatMesh = new THREE.Mesh(hatGeo, hatMat);
  hatMesh.castShadow = true;
  hatGroup.add(hatMesh);

  // Hat band + leaf feather
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.23, 0.028, 6, 16),
    new THREE.MeshStandardMaterial({ color: 0x9b543b, roughness: 0.6 }),
  );
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.04;
  hatGroup.add(band);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.08, 0.12, 0, 0.24);
  leafShape.quadraticCurveTo(-0.08, 0.12, 0, 0);
  const leafGeo = new THREE.ExtrudeGeometry(leafShape, { depth: 0.015, bevelEnabled: false });
  const leafMesh = new THREE.Mesh(
    leafGeo,
    new THREE.MeshStandardMaterial({ color: 0x7be078, roughness: 0.55 }),
  );
  leafMesh.position.set(0.2, 0.05, 0.05);
  leafMesh.rotation.set(0.2, 0.4, -0.5);
  hatGroup.add(leafMesh);
  bodyGroup.add(hatGroup);

  // Backpack satchel + glowing lantern charm
  const packMat = new THREE.MeshStandardMaterial({ color: 0x8b5a36, roughness: 0.78 });
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.18), packMat);
  pack.position.set(0, 0.54, -0.24);
  pack.castShadow = true;
  bodyGroup.add(pack);

  const lanternMat = new THREE.MeshStandardMaterial({
    color: 0xffdf7a,
    emissive: 0xffb336,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), lanternMat);
  lantern.position.set(0.15, 0.4, -0.34);
  bodyGroup.add(lantern);

  // Right arm holding copper/silver watering can
  const toolArm = new THREE.Group();
  toolArm.position.set(0.3, 0.62, 0.05);

  const armMesh = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.06, 0.18, 4, 8),
    cloakMat,
  );
  armMesh.position.set(0.04, -0.08, 0.08);
  armMesh.rotation.x = -0.6;
  toolArm.add(armMesh);

  const canMat = new THREE.MeshStandardMaterial({
    color: 0x9fc2c9,
    metalness: 0.65,
    roughness: 0.28,
  });
  const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.19, 10), canMat);
  canBody.position.set(0.06, -0.18, 0.24);
  toolArm.add(canBody);

  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.035, 0.18, 8), canMat);
  spout.position.set(0.06, -0.13, 0.37);
  spout.rotation.x = 0.85;
  toolArm.add(spout);

  bodyGroup.add(toolArm);

  return {
    root,
    bodyGroup,
    leftFoot,
    rightFoot,
    toolArm,
    hatGroup,
    lanternMat,
    shadowDisc,
  };
}

export interface PlotVisual {
  id: string;
  group: THREE.Group;
  soilMesh: THREE.Mesh;
  soilMat: THREE.MeshStandardMaterial;
  plantContainer: THREE.Group;
  ringMesh: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  currentSpecies: PlantSpeciesId | null;
  currentStage: string;
}

export function buildPlotVisual(plot: GardenPlotState): PlotVisual {
  const group = new THREE.Group();
  const y = getGroundHeightAt(plot.x, plot.z);
  group.position.set(plot.x, y, plot.z);

  // Outer stone curb ring (8 segments)
  const curbGeo = new THREE.TorusGeometry(0.95, 0.11, 6, 14);
  curbGeo.rotateX(Math.PI / 2);
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x8b8679,
    roughness: 0.88,
    flatShading: true,
  });
  const curb = new THREE.Mesh(curbGeo, curbMat);
  curb.position.y = 0.05;
  curb.receiveShadow = true;
  group.add(curb);

  // Soil disc inside
  const soilGeo = new THREE.CylinderGeometry(0.88, 0.9, 0.12, 14);
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x6c594b,
    roughness: 0.95,
  });
  const soilMesh = new THREE.Mesh(soilGeo, soilMat);
  soilMesh.position.y = 0.04;
  soilMesh.receiveShadow = true;
  group.add(soilMesh);

  // Subtle highlight ring for hover / proximity / harvest ready
  const ringGeo = new THREE.RingGeometry(1.06, 1.22, 24);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xffe484,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.06;
  group.add(ringMesh);

  const plantContainer = new THREE.Group();
  plantContainer.position.y = 0.1;
  group.add(plantContainer);

  return {
    id: plot.id,
    group,
    soilMesh,
    soilMat,
    plantContainer,
    ringMesh,
    ringMat,
    currentSpecies: null,
    currentStage: 'empty',
  };
}

export function populatePlantMesh(
  container: THREE.Group,
  speciesId: PlantSpeciesId,
  stage: 'empty' | 'seed' | 'sprout' | 'bud' | 'bloomed',
): void {
  while (container.children.length > 0) {
    const child = container.children[0];
    container.remove(child);
  }
  if (stage === 'empty') return;

  const spec = PLANT_SPECIES[speciesId];
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x52a858, roughness: 0.7 });
  const petalMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.petalColor),
    emissive: new THREE.Color(spec.glowColor),
    emissiveIntensity: stage === 'bloomed' ? 0.45 : 0.12,
    roughness: 0.45,
  });

  if (stage === 'seed') {
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x563f2e, roughness: 0.95 }),
    );
    const seedTip = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 6), petalMat);
    seedTip.position.y = 0.2;
    container.add(mound, seedTip);
    return;
  }

  if (stage === 'sprout') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.35, 6), stemMat);
    stem.position.y = 0.17;
    const leafGeo = new THREE.SphereGeometry(0.14, 8, 6);
    leafGeo.scale(1.4, 0.35, 0.8);
    const l1 = new THREE.Mesh(leafGeo, stemMat);
    l1.position.set(-0.14, 0.28, 0);
    l1.rotation.z = 0.4;
    const l2 = new THREE.Mesh(leafGeo, stemMat);
    l2.position.set(0.14, 0.3, 0);
    l2.rotation.z = -0.4;
    container.add(stem, l1, l2);
    return;
  }

  if (stage === 'bud') {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.65, 7), stemMat);
    stem.position.y = 0.32;
    const leafGeo = new THREE.SphereGeometry(0.18, 8, 6);
    leafGeo.scale(1.5, 0.35, 0.8);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, stemMat);
      leaf.position.set(Math.cos(a) * 0.18, 0.28, Math.sin(a) * 0.18);
      leaf.rotation.y = -a;
      leaf.rotation.z = -0.35;
      container.add(leaf);
    }
    const bud = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2, 0), petalMat);
    bud.position.y = 0.68;
    bud.scale.set(0.85, 1.25, 0.85);
    container.add(stem, bud);
    return;
  }

  // Full luminous bloom! Custom composite geometry per species
  if (speciesId === 'starcap') {
    // 3 glowing bioluminescent mushrooms
    const offsets = [
      { x: 0, z: 0, h: 0.72, r: 0.42 },
      { x: -0.3, z: 0.22, h: 0.46, r: 0.26 },
      { x: 0.28, z: -0.18, h: 0.52, r: 0.29 },
    ];
    const stalkMat = new THREE.MeshStandardMaterial({ color: 0xe9efe6, roughness: 0.6 });
    offsets.forEach((o) => {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(o.r * 0.22, o.r * 0.3, o.h, 8), stalkMat);
      stalk.position.set(o.x, o.h * 0.5, o.z);
      stalk.castShadow = true;
      const cap = new THREE.Mesh(
        new THREE.SphereGeometry(o.r, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58),
        petalMat,
      );
      cap.position.set(o.x, o.h - 0.04, o.z);
      cap.castShadow = true;
      container.add(stalk, cap);
    });
    return;
  }

  if (speciesId === 'dewfern') {
    // 6 arching emerald fern fronds + luminous dew core
    const frondGeo = new THREE.ConeGeometry(0.16, 0.85, 5);
    frondGeo.translate(0, 0.42, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(frondGeo, stemMat);
      frond.position.y = 0.05;
      frond.rotation.y = a;
      frond.rotation.x = 0.68;
      frond.scale.set(1, 1, 0.35);
      frond.castShadow = true;
      container.add(frond);
    }
    const dewCore = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), petalMat);
    dewCore.position.y = 0.35;
    container.add(dewCore);
    return;
  }

  // Sunbell / Moonpetal / CrystalLotus / EmberBloom: multi-petal flower on curved stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 0.92, 8), stemMat);
  stem.position.y = 0.46;
  stem.castShadow = true;
  container.add(stem);

  const leafGeo = new THREE.SphereGeometry(0.22, 8, 6);
  leafGeo.scale(1.6, 0.3, 0.85);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    const leaf = new THREE.Mesh(leafGeo, stemMat);
    leaf.position.set(Math.cos(a) * 0.22, 0.28 + i * 0.06, Math.sin(a) * 0.22);
    leaf.rotation.y = -a;
    leaf.rotation.z = -0.3;
    container.add(leaf);
  }

  const head = new THREE.Group();
  head.position.y = 0.92;
  const petalCount = speciesId === 'crystallotus' ? 8 : 6;
  const petalGeo =
    speciesId === 'crystallotus'
      ? new THREE.OctahedronGeometry(0.22, 0)
      : new THREE.SphereGeometry(0.21, 8, 6);
  petalGeo.scale(0.65, 0.28, 1.45);
  petalGeo.translate(0, 0, 0.22);

  for (let i = 0; i < petalCount; i++) {
    const a = (i / petalCount) * Math.PI * 2;
    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.rotation.y = a;
    petal.rotation.x = speciesId === 'sunbell' ? 0.32 : -0.24;
    petal.castShadow = true;
    head.add(petal);
  }

  const centerMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: new THREE.Color(spec.glowColor),
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });
  const centerOrb = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), centerMat);
  centerOrb.position.y = 0.05;
  head.add(centerOrb);
  container.add(head);
}

export interface WeedVisual {
  id: string;
  group: THREE.Group;
}

export function buildWeedVisual(weed: WeedState): WeedVisual {
  const group = new THREE.Group();
  const y = getGroundHeightAt(weed.x, weed.z);
  group.position.set(weed.x, y, weed.z);

  const thornMat = new THREE.MeshStandardMaterial({
    color: 0x4b3f4f,
    roughness: 0.9,
    flatShading: true,
  });
  const wiltedLeafMat = new THREE.MeshStandardMaterial({
    color: 0x6f5a55,
    roughness: 0.85,
  });

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.72 + (i % 2) * 0.22, 5), thornMat);
    spike.position.set(Math.cos(a) * 0.22, 0.3, Math.sin(a) * 0.22);
    spike.rotation.z = Math.cos(a) * -0.42;
    spike.rotation.x = Math.sin(a) * 0.42;
    spike.castShadow = true;
    group.add(spike);
  }
  const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), wiltedLeafMat);
  core.position.y = 0.22;
  group.add(core);

  return { id: weed.id, group };
}

export interface CacheVisual {
  id: string;
  group: THREE.Group;
  orbMesh: THREE.Mesh;
}

export function buildCacheVisual(cache: SecretCacheState): CacheVisual {
  const group = new THREE.Group();
  const y = getGroundHeightAt(cache.x, cache.z);
  group.position.set(cache.x, y, cache.z);

  const baseMat = new THREE.MeshStandardMaterial({
    color: cache.kind === 'hollow_tree' ? 0x6e4e37 : 0x7b7870,
    roughness: 0.85,
    flatShading: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: 0xd4a448,
    metalness: 0.55,
    roughness: 0.35,
  });

  if (cache.kind === 'ruin_chest') {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.55, 0.65), baseMat);
    box.position.y = 0.28;
    box.castShadow = true;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.95, 8, 1, false, 0, Math.PI), trimMat);
    lid.rotation.z = Math.PI / 2;
    lid.position.y = 0.55;
    group.add(box, lid);
  } else {
    const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 0.65, 7), baseMat);
    pedestal.position.y = 0.32;
    pedestal.castShadow = true;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 6, 12), trimMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.66;
    group.add(pedestal, ring);
  }

  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x9ef7ff,
    emissive: 0x5de3ff,
    emissiveIntensity: 1.1,
    roughness: 0.2,
  });
  const orbMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), orbMat);
  orbMesh.position.y = 1.15;
  group.add(orbMesh);

  return { id: cache.id, group, orbMesh };
}

export interface SpiritVisual {
  id: string;
  group: THREE.Group;
  body: THREE.Group;
  haloMat: THREE.MeshStandardMaterial;
}

export function buildSpiritVisual(spirit: SpiritState): SpiritVisual {
  const group = new THREE.Group();
  const y = getGroundHeightAt(spirit.x, spirit.z);
  group.position.set(spirit.x, y, spirit.z);

  // Mossy stone pedestal
  const stone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.65, 0.85, 0.4, 8),
    new THREE.MeshStandardMaterial({ color: 0x777e73, roughness: 0.9, flatShading: true }),
  );
  stone.position.y = 0.2;
  group.add(stone);

  const body = new THREE.Group();
  body.position.y = 1.15;

  const cloak = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.95, 8),
    new THREE.MeshStandardMaterial({ color: 0xcbe5d0, roughness: 0.55 }),
  );
  cloak.castShadow = true;
  body.add(cloak);

  const mask = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xf6eedb, roughness: 0.45 }),
  );
  mask.position.y = 0.52;
  body.add(mask);

  const haloMat = new THREE.MeshStandardMaterial({
    color: 0xffe48f,
    emissive: 0xffc64d,
    emissiveIntensity: 0.9,
    roughness: 0.25,
  });
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.04, 6, 16), haloMat);
  halo.position.set(0, 0.62, -0.08);
  body.add(halo);

  group.add(body);
  return { id: spirit.id, group, body, haloMat };
}

export function buildSprinklerVisual(sp: SprinklerState): THREE.Group {
  const group = new THREE.Group();
  const y = getGroundHeightAt(sp.x, sp.z);
  group.position.set(sp.x, y, sp.z);

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x795338, roughness: 0.8 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9b05b, metalness: 0.72, roughness: 0.28 });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 0.55, 8), woodMat);
  post.position.y = 0.27;
  post.castShadow = true;

  const head = new THREE.Group();
  head.name = 'sprinklerHead';
  head.position.y = 0.58;
  const hub = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), brassMat);
  const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 6), brassMat);
  arm1.rotation.z = Math.PI / 2;
  const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.58, 6), brassMat);
  arm2.rotation.x = Math.PI / 2;
  head.add(hub, arm1, arm2);

  group.add(post, head);
  return group;
}

export function buildTreeGroup(
  x: number,
  z: number,
  variant: 'blossom' | 'pine' | 'crystal',
  scale = 1,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(x, getGroundHeightAt(x, z), z);
  group.scale.setScalar(scale);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6f4d36, roughness: 0.9, flatShading: true });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.42, 2.2, 7), trunkMat);
  trunk.position.y = 1.1;
  trunk.castShadow = true;
  group.add(trunk);

  const canopy = new THREE.Group();
  canopy.position.y = 2.1;
  canopy.name = 'treeCanopy';

  if (variant === 'pine') {
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x458b5c, roughness: 0.8, flatShading: true });
    for (let i = 0; i < 3; i++) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.5 - i * 0.35, 1.45, 7), foliageMat);
      cone.position.y = i * 0.95;
      cone.castShadow = true;
      canopy.add(cone);
    }
  } else {
    const color = variant === 'crystal' ? 0x7cb6d9 : 0xf4b4c6;
    const crownMat = new THREE.MeshStandardMaterial({
      color,
      emissive: variant === 'crystal' ? 0x2b5a78 : 0x000000,
      emissiveIntensity: variant === 'crystal' ? 0.35 : 0,
      roughness: 0.72,
      flatShading: true,
    });
    const puffs = [
      { x: 0, y: 0.65, z: 0, r: 1.25 },
      { x: -0.75, y: 0.25, z: 0.45, r: 0.88 },
      { x: 0.78, y: 0.3, z: -0.4, r: 0.92 },
    ];
    puffs.forEach((p) => {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(p.r, 1), crownMat);
      puff.position.set(p.x, p.y, p.z);
      puff.castShadow = true;
      canopy.add(puff);
    });
  }

  group.add(canopy);
  return group;
}

export function buildLandmarks(
  scene: THREE.Scene,
): {
  waterfallMesh: THREE.Mesh;
  shrineFlameMat: THREE.MeshStandardMaterial;
  eastBridgeGroup: THREE.Group;
  westBridgeGroup: THREE.Group;
  swayingTrees: THREE.Group[];
  clouds: THREE.Group[];
} {
  const swayingTrees: THREE.Group[] = [];

  // 1. Meadow Lantern Shrine at (0, -7.5)
  const shrine = new THREE.Group();
  shrine.position.set(0, getGroundHeightAt(0, -7.5), -7.5);
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x898477, roughness: 0.88, flatShading: true });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.65, 0.45, 8), stoneMat);
  base.position.y = 0.22;
  base.receiveShadow = true;
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.2, 0.32), stoneMat);
  pillarL.position.set(-0.85, 1.3, 0);
  pillarL.castShadow = true;
  const pillarR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.2, 0.32), stoneMat);
  pillarR.position.set(0.85, 1.3, 0);
  pillarR.castShadow = true;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.3, 0.7), stoneMat);
  roof.position.y = 2.45;
  roof.castShadow = true;
  const shrineFlameMat = new THREE.MeshStandardMaterial({
    color: 0xffe484,
    emissive: 0xffb838,
    emissiveIntensity: 1.5,
    roughness: 0.2,
  });
  const lanternOrb = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), shrineFlameMat);
  lanternOrb.position.y = 1.75;
  shrine.add(base, pillarL, pillarR, roof, lanternOrb);
  scene.add(shrine);

  // 2. Meadow Dew Well at (-7.5, 2.5)
  const well = new THREE.Group();
  well.position.set(-7.5, getGroundHeightAt(-7.5, 2.5), 2.5);
  const wellRim = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.2, 0.7, 10, 1, true), stoneMat);
  wellRim.position.y = 0.35;
  wellRim.castShadow = true;
  const wellWater = new THREE.Mesh(
    new THREE.CircleGeometry(0.98, 12),
    new THREE.MeshStandardMaterial({ color: 0x58b8d6, roughness: 0.15, metalness: 0.2 }),
  );
  wellWater.rotation.x = -Math.PI / 2;
  wellWater.position.y = 0.45;
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x745036, roughness: 0.85 });
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 6), woodMat);
  postL.position.set(-0.95, 1.0, 0);
  const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.5, 6), woodMat);
  postR.position.set(0.95, 1.0, 0);
  const wellRoof = new THREE.Mesh(new THREE.ConeGeometry(1.35, 0.75, 4), woodMat);
  wellRoof.rotation.y = Math.PI / 4;
  wellRoof.position.y = 2.0;
  wellRoof.castShadow = true;
  well.add(wellRim, wellWater, postL, postR, wellRoof);
  scene.add(well);

  // 3. Meadow Waterfall at (0, -15.2)
  const wfGroup = new THREE.Group();
  wfGroup.position.set(0, 0, -15.2);
  const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), stoneMat);
  cliff.position.set(0, 1.35, -0.3);
  cliff.scale.set(1.25, 1.2, 0.85);
  cliff.castShadow = true;
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x6dd5f2,
    emissive: 0x1b5c78,
    emissiveIntensity: 0.35,
    roughness: 0.12,
    metalness: 0.1,
    transparent: true,
    opacity: 0.86,
  });
  const waterfallMesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.5, 0.35), waterMat);
  waterfallMesh.position.set(0, -1.6, 0.9);
  const pool = new THREE.Mesh(new THREE.CylinderGeometry(2.0, 2.0, 0.12, 16), waterMat);
  pool.position.set(0, 0.08, 1.15);
  wfGroup.add(cliff, waterfallMesh, pool);
  scene.add(wfGroup);

  // 4. Ruins Archway & Columns
  const ruinsArch = new THREE.Group();
  ruinsArch.position.set(34, getGroundHeightAt(34, -11.5), -11.5);
  const colL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 3.4, 8), stoneMat);
  colL.position.set(-1.3, 1.7, 0);
  colL.castShadow = true;
  const colR = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 3.4, 8), stoneMat);
  colR.position.set(1.3, 1.7, 0);
  colR.castShadow = true;
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.55, 0.95), stoneMat);
  lintel.position.y = 3.5;
  lintel.castShadow = true;
  ruinsArch.add(colL, colR, lintel);
  scene.add(ruinsArch);

  const fallenCol = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.45, 2.3, 8), stoneMat);
  fallenCol.position.set(26.5, 0.4, 5.5);
  fallenCol.rotation.set(0.15, 0.6, Math.PI / 2);
  fallenCol.castShadow = true;
  scene.add(fallenCol);

  const monolith = new THREE.Mesh(new THREE.BoxGeometry(1.1, 3.1, 0.9), stoneMat);
  monolith.position.set(42.5, 1.4, 4.5);
  monolith.rotation.y = -0.35;
  monolith.castShadow = true;
  scene.add(monolith);

  // 5. Sanctuary Crystal Cave Archway at (-34, -11.5)
  const caveGroup = new THREE.Group();
  caveGroup.position.set(-34, getGroundHeightAt(-34, -11.5), -11.5);
  const caveMat = new THREE.MeshStandardMaterial({ color: 0x4b4f62, roughness: 0.88, flatShading: true });
  const caveDome = new THREE.Mesh(new THREE.DodecahedronGeometry(2.3, 1), caveMat);
  caveDome.position.set(0, 1.6, -0.4);
  caveDome.scale.set(1.3, 1.05, 0.9);
  caveDome.castShadow = true;
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x8ef2ff,
    emissive: 0x3ec8e8,
    emissiveIntensity: 0.85,
    roughness: 0.18,
    metalness: 0.25,
  });
  for (let i = 0; i < 4; i++) {
    const crys = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.3 + i * 0.2, 5), crystalMat);
    crys.position.set(-1.3 + i * 0.85, 0.65, 1.15);
    crys.rotation.z = (i - 1.5) * 0.22;
    caveGroup.add(crys);
  }
  caveGroup.add(caveDome);
  scene.add(caveGroup);

  const glowRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.05, 0), caveMat);
  glowRock.position.set(-26.5, 0.7, 6.2);
  glowRock.castShadow = true;
  scene.add(glowRock);

  // 6. Trees across islands
  const treeSpecs: Array<{ x: number; z: number; v: 'blossom' | 'pine' | 'crystal'; s: number }> = [
    { x: -10.5, z: -8.5, v: 'blossom', s: 1.18 },
    { x: 10.2, z: -9.5, v: 'blossom', s: 1.05 },
    { x: -9.2, z: 9.8, v: 'pine', s: 1.1 },
    { x: 9.8, z: 8.8, v: 'pine', s: 0.98 },
    { x: 39.5, z: -9.5, v: 'blossom', s: 0.95 },
    { x: -42.5, z: 3.5, v: 'crystal', s: 1.15 },
    { x: -29.5, z: -9.5, v: 'crystal', s: 0.95 },
  ];
  treeSpecs.forEach((t) => {
    const tree = buildTreeGroup(t.x, t.z, t.v, t.s);
    swayingTrees.push(tree);
    scene.add(tree);
  });

  // 7. Sky Bridges (East to Ruins, West to Sanctuary) + Bridge Pedestals
  [15.2, -15.2].forEach((bx) => {
    const ped = new THREE.Group();
    ped.position.set(bx, getGroundHeightAt(bx, -1), -1);
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.15, 7), stoneMat);
    pillar.position.y = 0.58;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({
        color: bx > 0 ? 0xffd966 : 0x8ef2ff,
        emissive: bx > 0 ? 0xffb838 : 0x3ec8e8,
        emissiveIntensity: 0.95,
      }),
    );
    gem.position.y = 1.42;
    ped.add(pillar, gem);
    scene.add(ped);
  });

  const eastBridgeGroup = buildBridge(18.5, -1, 7.6);
  scene.add(eastBridgeGroup);

  const westBridgeGroup = buildBridge(-18.5, -1, 7.6);
  scene.add(westBridgeGroup);

  // 8. Soft Drifting Clouds around archipelago
  const clouds: THREE.Group[] = [];
  const cloudMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.95,
    metalness: 0,
  });
  const cloudPositions = [
    [-22, -6, 18],
    [16, -7, 22],
    [48, -5, -16],
    [-48, -4, 15],
    [4, -8, -26],
  ];
  cloudPositions.forEach(([cx, cy, cz], idx) => {
    const c = new THREE.Group();
    c.position.set(cx, cy, cz);
    for (let k = 0; k < 3; k++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8 + k * 0.45, 1), cloudMat);
      puff.position.set((k - 1) * 1.9, (k % 2) * 0.35, 0);
      puff.scale.set(1.3, 0.68, 1.0);
      c.add(puff);
    }
    c.userData.baseX = cx;
    c.userData.phase = idx * 1.7;
    clouds.push(c);
    scene.add(c);
  });

  return {
    waterfallMesh,
    shrineFlameMat,
    eastBridgeGroup,
    westBridgeGroup,
    swayingTrees,
    clouds,
  };
}

function buildBridge(centerX: number, centerZ: number, span: number): THREE.Group {
  const group = new THREE.Group();
  group.position.set(centerX, 0, centerZ);
  const plankMat = new THREE.MeshStandardMaterial({ color: 0x8f6642, roughness: 0.82 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x8d897c, roughness: 0.88 });

  const count = 11;
  for (let i = 0; i < count; i++) {
    const frac = i / (count - 1);
    const lx = (frac - 0.5) * span;
    const ly = 0.08 + Math.sin(frac * Math.PI) * 0.45;
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 2.3), plankMat);
    plank.position.set(lx, ly, 0);
    plank.castShadow = true;
    plank.receiveShadow = true;
    group.add(plank);
  }

  // Stone posts at both ends
  [-span * 0.48, span * 0.48].forEach((px) => {
    [-1.15, 1.15].forEach((pz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.9, 6), stoneMat);
      post.position.set(px, 0.45, pz);
      group.add(post);
    });
  });

  return group;
}

export interface ButterflyAgent {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  anchorX: number;
  anchorZ: number;
  phase: number;
  followsPlayer: boolean;
}

export function buildButterflies(scene: THREE.Scene): ButterflyAgent[] {
  const agents: ButterflyAgent[] = [];
  const colors = [0xffdf7a, 0xff9ec7, 0x9be7ff, 0xc3b4ff, 0xffe094, 0xa8f5c7];
  const wingGeo = new THREE.PlaneGeometry(0.22, 0.28);
  wingGeo.translate(0.11, 0, 0);

  for (let i = 0; i < 8; i++) {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: colors[i % colors.length],
      emissive: colors[i % colors.length],
      emissiveIntensity: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.4,
    });
    const wingL = new THREE.Mesh(wingGeo, mat);
    const wingR = new THREE.Mesh(wingGeo, mat);
    wingR.scale.x = -1;
    group.add(wingL, wingR);

    const anchorX = i < 3 ? 0 : i < 6 ? 34 : -34;
    const anchorZ = (i - 4) * 2.2;
    group.position.set(anchorX, 1.4, anchorZ);
    scene.add(group);
    agents.push({
      group,
      wingL,
      wingR,
      anchorX,
      anchorZ,
      phase: i * 1.3,
      followsPlayer: i < 3,
    });
  }
  return agents;
}

export interface PooledParticleSystem {
  mesh: THREE.InstancedMesh;
  emit: (x: number, y: number, z: number, colorHex: number, count: number, speed?: number) => void;
  update: (dt: number) => void;
}

export function createPooledParticles(scene: THREE.Scene): PooledParticleSystem {
  const MAX = 180;
  const geo = new THREE.OctahedronGeometry(0.09, 0);
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const mesh = new THREE.InstancedMesh(geo, mat, MAX);
  mesh.frustumCulled = false;

  const pos = new Float32Array(MAX * 3);
  const vel = new Float32Array(MAX * 3);
  const life = new Float32Array(MAX);
  const maxLife = new Float32Array(MAX);
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();
  let cursor = 0;

  // Initialize hidden
  for (let i = 0; i < MAX; i++) {
    dummy.scale.setScalar(0);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    mesh.setColorAt(i, tmpColor.setHex(0xffffff));
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  function emit(x: number, y: number, z: number, colorHex: number, count: number, speed = 2.6) {
    tmpColor.setHex(colorHex);
    for (let i = 0; i < count; i++) {
      const idx = cursor;
      cursor = (cursor + 1) % MAX;
      const angle = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.75) * speed;
      pos[idx * 3] = x + (Math.random() - 0.5) * 0.35;
      pos[idx * 3 + 1] = y;
      pos[idx * 3 + 2] = z + (Math.random() - 0.5) * 0.35;
      vel[idx * 3] = Math.cos(angle) * spd;
      vel[idx * 3 + 1] = (0.7 + Math.random() * 0.9) * speed;
      vel[idx * 3 + 2] = Math.sin(angle) * spd;
      maxLife[idx] = 0.5 + Math.random() * 0.45;
      life[idx] = maxLife[idx];
      mesh.setColorAt(idx, tmpColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  function update(dt: number) {
    let anyActive = false;
    for (let i = 0; i < MAX; i++) {
      if (life[i] <= 0) continue;
      anyActive = true;
      life[i] -= dt;
      if (life[i] <= 0) {
        dummy.scale.setScalar(0);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
        continue;
      }
      vel[i * 3 + 1] -= 4.8 * dt;
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;

      const s = Math.max(0.01, life[i] / maxLife[i]);
      dummy.position.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      dummy.rotation.set(life[i] * 5, life[i] * 3, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    if (anyActive) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  return { mesh, emit, update };
}
