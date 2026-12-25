import * as THREE from 'three';

export type Logo3DFinish = 'titanium' | 'pearl' | 'silver';
export type Logo3DLayout = 'emblem' | 'lockup';

interface FinishPalette {
  primaryColor: number;
  primaryMetal: number;
  primaryRough: number;
  primaryClearcoat: number;
  secondaryColor: number;
  secondaryMetal: number;
  secondaryRough: number;
  secondaryClearcoat: number;
  accentColor: number;
  accentMetal: number;
  accentRough: number;
  pulseColor: number;
  pulseEmissive: number;
  wordmarkColor: number;
  wordmarkMetal: number;
  wordmarkRough: number;
  ringColor: number;
  particleColor: number;
}

const FINISH_PALETTES: Record<Logo3DFinish, FinishPalette> = {
  titanium: {
    primaryColor: 0x3b598f,
    primaryMetal: 0.72,
    primaryRough: 0.22,
    primaryClearcoat: 0.92,
    secondaryColor: 0xa6bce0,
    secondaryMetal: 0.45,
    secondaryRough: 0.22,
    secondaryClearcoat: 0.9,
    accentColor: 0xdce6f7,
    accentMetal: 0.9,
    accentRough: 0.16,
    pulseColor: 0xf4f8ff,
    pulseEmissive: 0x89b9ff,
    wordmarkColor: 0xf0f4fa,
    wordmarkMetal: 0.52,
    wordmarkRough: 0.2,
    ringColor: 0x8da5d1,
    particleColor: 0xdce6f7,
  },
  pearl: {
    primaryColor: 0xedf1f6,
    primaryMetal: 0.12,
    primaryRough: 0.22,
    primaryClearcoat: 1.0,
    secondaryColor: 0x627aa3,
    secondaryMetal: 0.38,
    secondaryRough: 0.28,
    secondaryClearcoat: 0.75,
    accentColor: 0xd9cfc7,
    accentMetal: 0.82,
    accentRough: 0.2,
    pulseColor: 0xffffff,
    pulseEmissive: 0x6fa8ff,
    wordmarkColor: 0xf5f6f3,
    wordmarkMetal: 0.22,
    wordmarkRough: 0.24,
    ringColor: 0xc9d6ea,
    particleColor: 0xf5f6f3,
  },
  silver: {
    primaryColor: 0xd0d9e8,
    primaryMetal: 0.94,
    primaryRough: 0.16,
    primaryClearcoat: 0.65,
    secondaryColor: 0x263552,
    secondaryMetal: 0.68,
    secondaryRough: 0.24,
    secondaryClearcoat: 0.85,
    accentColor: 0xf2f6fc,
    accentMetal: 0.96,
    accentRough: 0.12,
    pulseColor: 0xf5fbff,
    pulseEmissive: 0x99ccff,
    wordmarkColor: 0xe6edf7,
    wordmarkMetal: 0.92,
    wordmarkRough: 0.16,
    ringColor: 0xaabddb,
    particleColor: 0xe8f1fc,
  },
};

const EMBLEM_CX = 155;
const EMBLEM_CY = 150;
const EMBLEM_SCALE = 0.0175;

function toEmblemX(x: number): number {
  return (x - EMBLEM_CX) * EMBLEM_SCALE;
}

function toEmblemY(y: number): number {
  return -(y - EMBLEM_CY) * EMBLEM_SCALE;
}

function toEmblemVec2(x: number, y: number): THREE.Vector2 {
  return new THREE.Vector2(toEmblemX(x), toEmblemY(y));
}

function toEmblemVec3(x: number, y: number, z = 0): THREE.Vector3 {
  return new THREE.Vector3(toEmblemX(x), toEmblemY(y), z);
}

/** Wordmark coordinate mapping (from BrandMark.tsx viewBox "-4 -10 664 168") */
const WM_CX = 328;
const WM_CY = 74;
const WM_SCALE = 0.0086;

function toWmVec3(x: number, y: number, z = 0): THREE.Vector3 {
  return new THREE.Vector3((x - WM_CX) * WM_SCALE, -(y - WM_CY) * WM_SCALE, z);
}

function sampleCubicPath(
  segments: Array<[number, number, number, number, number, number, number, number]>,
  samplesPerSegment = 18,
  z = 0
): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  for (let s = 0; s < segments.length; s++) {
    const [x0, y0, x1, y1, x2, y2, x3, y3] = segments[s];
    const curve = new THREE.CubicBezierCurve3(
      toWmVec3(x0, y0, z),
      toWmVec3(x1, y1, z),
      toWmVec3(x2, y2, z),
      toWmVec3(x3, y3, z)
    );
    const sub = curve.getPoints(samplesPerSegment);
    if (s > 0) sub.shift();
    pts.push(...sub);
  }
  return pts;
}

/** Exact cursive stroke geometry matching TensiCareWordmark in BrandMark.tsx */
const WORDMARK_STROKES: Array<{
  radius: number;
  points: THREE.Vector3[];
}> = [
  // T crossbar
  {
    radius: 0.036,
    points: sampleCubicPath([[14, 24, 82, 12, 162, 2, 238, 0]], 20, 0),
  },
  // T stem
  {
    radius: 0.038,
    points: sampleCubicPath([[150, 2, 122, 42, 96, 90, 71, 134]], 18, 0.01),
  },
  // e-n-s-i connected cursive flow
  {
    radius: 0.033,
    points: sampleCubicPath(
      [
        // e
        [127, 92, 148, 88, 164, 74, 159, 64],
        [159, 64, 154, 56, 135, 66, 130, 84],
        [130, 84, 125, 101, 139, 108, 166, 94],
        // n
        [166, 94, 180, 82, 191, 68, 194, 63],
        [194, 63, 187, 78, 181, 92, 178, 101],
        [178, 101, 188, 83, 207, 67, 215, 69],
        [215, 69, 221, 71, 211, 92, 213, 101],
        [213, 101, 216, 108, 232, 96, 250, 83],
        // s
        [250, 83, 261, 72, 269, 62, 271, 58],
        [271, 58, 266, 68, 273, 82, 269, 96],
        [269, 96, 265, 109, 249, 120, 245, 115],
        [245, 115, 241, 110, 259, 97, 298, 84],
        // i
        [298, 84, 308, 77, 316, 69, 318, 65],
        [318, 65, 311, 81, 305, 94, 310, 101],
        [310, 101, 316, 108, 338, 95, 366, 78],
      ],
      10,
      0
    ),
  },
  // C
  {
    radius: 0.038,
    points: sampleCubicPath(
      [
        [455, 22, 470, 4, 468, -4, 452, 0],
        [452, 0, 428, 6, 382, 54, 366, 94],
        [366, 94, 352, 130, 370, 144, 396, 130],
        [396, 130, 422, 116, 454, 84, 471, 62],
      ],
      14,
      0.012
    ),
  },
  // a-r-e connected cursive flow
  {
    radius: 0.033,
    points: sampleCubicPath(
      [
        // a
        [488, 74, 484, 65, 468, 69, 459, 83],
        [459, 83, 452, 95, 457, 104, 469, 97],
        [469, 97, 479, 91, 489, 77, 492, 69],
        [492, 69, 487, 82, 486, 95, 493, 97],
        [493, 97, 500, 99, 519, 86, 534, 74],
        // r
        [534, 74, 542, 66, 547, 57, 544, 54],
        [544, 54, 540, 51, 533, 58, 537, 65],
        [537, 65, 540, 70, 547, 68, 549, 70],
        [549, 70, 542, 83, 534, 97, 539, 102],
        [539, 102, 545, 106, 565, 89, 583, 76],
        // e
        [583, 76, 596, 74, 609, 64, 606, 57],
        [606, 57, 602, 51, 583, 61, 577, 81],
        [577, 81, 572, 99, 587, 108, 614, 91],
        [614, 91, 625, 84, 635, 76, 641, 70],
      ],
      10,
      0
    ),
  },
];

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.22, 'rgba(210, 232, 255, 0.85)');
  grad.addColorStop(0.55, 'rgba(137, 185, 255, 0.28)');
  grad.addColorStop(1, 'rgba(137, 185, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(10, 18, 34, 0.55)');
  grad.addColorStop(0.45, 'rgba(16, 28, 52, 0.22)');
  grad.addColorStop(1, 'rgba(16, 28, 52, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic calm heartbeat pulse wave (~68 bpm double beat: lub-dub) */
function heartbeatFactor(tSec: number): number {
  const period = 0.92;
  const p = (tSec % period) / period;
  const lub = Math.exp(-Math.pow((p - 0.14) / 0.045, 2));
  const dub = 0.65 * Math.exp(-Math.pow((p - 0.29) / 0.038, 2));
  return lub + dub;
}

function makeExtrudeOptions(depth = 0.22): THREE.ExtrudeGeometryOptions {
  return {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.07,
    bevelSize: 0.042,
    bevelSegments: 5,
    curveSegments: 32,
  };
}

function centerMeshZ(geo: THREE.BufferGeometry): void {
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    const cz = (geo.boundingBox.min.z + geo.boundingBox.max.z) / 2;
    geo.translate(0, 0, -cz);
  }
}

export interface TensiCareLogo3DRig {
  root: THREE.Group;
  emblemGroup: THREE.Group;
  wordmarkGroup: THREE.Group;
  setFinish: (finish: Logo3DFinish) => void;
  setLayout: (layout: Logo3DLayout) => void;
  update: (
    elapsedSec: number,
    opts?: {
      playing?: boolean;
      turntable?: boolean;
      pointerX?: number;
      pointerY?: number;
      introProgress?: number; // 0..1 cinematic assemble animation
      reducedMotion?: boolean;
    }
  ) => void;
  dispose: () => void;
}

export function buildTensiCareLogo3D(
  initialFinish: Logo3DFinish = 'titanium',
  initialLayout: Logo3DLayout = 'emblem'
): TensiCareLogo3DRig {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const palette = FINISH_PALETTES[initialFinish];

  const primaryMat = new THREE.MeshPhysicalMaterial({
    color: palette.primaryColor,
    metalness: palette.primaryMetal,
    roughness: palette.primaryRough,
    clearcoat: palette.primaryClearcoat,
    clearcoatRoughness: 0.1,
    envMapIntensity: 1.25,
  });
  const secondaryMat = new THREE.MeshPhysicalMaterial({
    color: palette.secondaryColor,
    metalness: palette.secondaryMetal,
    roughness: palette.secondaryRough,
    clearcoat: palette.secondaryClearcoat,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.15,
  });
  const accentMat = new THREE.MeshPhysicalMaterial({
    color: palette.accentColor,
    metalness: palette.accentMetal,
    roughness: palette.accentRough,
    clearcoat: 0.8,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.35,
  });
  const pulseMat = new THREE.MeshPhysicalMaterial({
    color: palette.pulseColor,
    emissive: palette.pulseEmissive,
    emissiveIntensity: 0.9,
    metalness: 0.25,
    roughness: 0.12,
    clearcoat: 1.0,
  });
  const wordmarkMat = new THREE.MeshPhysicalMaterial({
    color: palette.wordmarkColor,
    metalness: palette.wordmarkMetal,
    roughness: palette.wordmarkRough,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.3,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: palette.ringColor,
    metalness: 0.82,
    roughness: 0.26,
    transparent: true,
    opacity: 0.42,
  });
  const particleMat = new THREE.MeshStandardMaterial({
    color: palette.particleColor,
    emissive: palette.pulseEmissive,
    emissiveIntensity: 0.45,
    metalness: 0.2,
    roughness: 0.25,
    transparent: true,
    opacity: 0.82,
  });

  materials.push(primaryMat, secondaryMat, accentMat, pulseMat, wordmarkMat, ringMat, particleMat);

  const root = new THREE.Group();
  const emblemGroup = new THREE.Group();
  const wordmarkGroup = new THREE.Group();
  root.add(emblemGroup, wordmarkGroup);

  // Subtle radial contact shadow underneath emblem
  const shadowTex = createContactShadowTexture();
  textures.push(shadowTex);
  const shadowGeo = new THREE.PlaneGeometry(5.6, 5.6);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.6,
  });
  geometries.push(shadowGeo);
  materials.push(shadowMat);
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.rotation.x = -Math.PI / 2;
  shadowMesh.position.y = -2.85;
  emblemGroup.add(shadowMesh);

  // === 1. TOP CENTER FIGURE ===
  const topGroup = new THREE.Group();
  const topHeadGeo = new THREE.SphereGeometry(16.5 * EMBLEM_SCALE, 32, 24);
  topHeadGeo.scale(1, 1, 0.72);
  geometries.push(topHeadGeo);
  const topHead = new THREE.Mesh(topHeadGeo, primaryMat);
  topHead.position.copy(toEmblemVec3(155, 50, 0.04));
  topHead.castShadow = true;

  const topShoulderShape = new THREE.Shape();
  topShoulderShape.moveTo(toEmblemX(91), toEmblemY(107));
  topShoulderShape.bezierCurveTo(
    toEmblemX(119), toEmblemY(67),
    toEmblemX(191), toEmblemY(67),
    toEmblemX(220), toEmblemY(106)
  );
  topShoulderShape.bezierCurveTo(
    toEmblemX(216), toEmblemY(109),
    toEmblemX(214), toEmblemY(111),
    toEmblemX(213), toEmblemY(111)
  );
  topShoulderShape.bezierCurveTo(
    toEmblemX(193), toEmblemY(101),
    toEmblemX(169), toEmblemY(108),
    toEmblemX(156), toEmblemY(132)
  );
  topShoulderShape.bezierCurveTo(
    toEmblemX(143), toEmblemY(106),
    toEmblemX(116), toEmblemY(101),
    toEmblemX(91), toEmblemY(107)
  );
  topShoulderShape.closePath();
  const topShoulderGeo = new THREE.ExtrudeGeometry(topShoulderShape, makeExtrudeOptions(0.24));
  centerMeshZ(topShoulderGeo);
  geometries.push(topShoulderGeo);
  const topShoulder = new THREE.Mesh(topShoulderGeo, primaryMat);
  topShoulder.position.z = 0.04;
  topShoulder.castShadow = true;
  topGroup.add(topHead, topShoulder);
  emblemGroup.add(topGroup);

  // === 2. LEFT FIGURE (Outer + Inner Embrace Ribbons) ===
  const leftGroup = new THREE.Group();
  const leftHeadGeo = new THREE.SphereGeometry(14.5 * EMBLEM_SCALE, 30, 22);
  leftHeadGeo.scale(1, 1, 0.7);
  geometries.push(leftHeadGeo);
  const leftHead = new THREE.Mesh(leftHeadGeo, secondaryMat);
  leftHead.position.copy(toEmblemVec3(57, 89, -0.02));
  leftHead.castShadow = true;

  const leftOuterShape = new THREE.Shape();
  leftOuterShape.moveTo(toEmblemX(111), toEmblemY(129));
  leftOuterShape.bezierCurveTo(
    toEmblemX(82), toEmblemY(115),
    toEmblemX(58), toEmblemY(125),
    toEmblemX(50), toEmblemY(152)
  );
  leftOuterShape.bezierCurveTo(
    toEmblemX(44), toEmblemY(174),
    toEmblemX(52), toEmblemY(199),
    toEmblemX(67), toEmblemY(223)
  );
  leftOuterShape.bezierCurveTo(
    toEmblemX(42), toEmblemY(205),
    toEmblemX(26), toEmblemY(178),
    toEmblemX(28), toEmblemY(149)
  );
  leftOuterShape.bezierCurveTo(
    toEmblemX(30), toEmblemY(115),
    toEmblemX(62), toEmblemY(99),
    toEmblemX(88), toEmblemY(111)
  );
  leftOuterShape.bezierCurveTo(
    toEmblemX(98), toEmblemY(115),
    toEmblemX(106), toEmblemY(122),
    toEmblemX(111), toEmblemY(129)
  );
  leftOuterShape.closePath();
  const leftOuterGeo = new THREE.ExtrudeGeometry(leftOuterShape, makeExtrudeOptions(0.2));
  centerMeshZ(leftOuterGeo);
  geometries.push(leftOuterGeo);
  const leftOuter = new THREE.Mesh(leftOuterGeo, secondaryMat);
  leftOuter.position.z = -0.04;
  leftOuter.castShadow = true;

  const leftInnerShape = new THREE.Shape();
  leftInnerShape.moveTo(toEmblemX(76), toEmblemY(127));
  leftInnerShape.bezierCurveTo(
    toEmblemX(64), toEmblemY(148),
    toEmblemX(63), toEmblemY(174),
    toEmblemX(79), toEmblemY(199)
  );
  leftInnerShape.bezierCurveTo(
    toEmblemX(95), toEmblemY(222),
    toEmblemX(121), toEmblemY(237),
    toEmblemX(146), toEmblemY(254)
  );
  leftInnerShape.bezierCurveTo(
    toEmblemX(122), toEmblemY(243),
    toEmblemX(96), toEmblemY(232),
    toEmblemX(78), toEmblemY(214)
  );
  leftInnerShape.bezierCurveTo(
    toEmblemX(57), toEmblemY(193),
    toEmblemX(52), toEmblemY(162),
    toEmblemX(66), toEmblemY(133)
  );
  leftInnerShape.bezierCurveTo(
    toEmblemX(69), toEmblemY(129),
    toEmblemX(73), toEmblemY(127),
    toEmblemX(76), toEmblemY(127)
  );
  leftInnerShape.closePath();
  const leftInnerGeo = new THREE.ExtrudeGeometry(leftInnerShape, makeExtrudeOptions(0.22));
  centerMeshZ(leftInnerGeo);
  geometries.push(leftInnerGeo);
  const leftInner = new THREE.Mesh(leftInnerGeo, secondaryMat);
  leftInner.position.z = 0.06;
  leftInner.castShadow = true;

  leftGroup.add(leftHead, leftOuter, leftInner);
  emblemGroup.add(leftGroup);

  // === 3. RIGHT FIGURE (Outer + Inner Embrace Ribbons) ===
  const rightGroup = new THREE.Group();
  const rightHeadGeo = new THREE.SphereGeometry(14.5 * EMBLEM_SCALE, 30, 22);
  rightHeadGeo.scale(1, 1, 0.7);
  geometries.push(rightHeadGeo);
  const rightHead = new THREE.Mesh(rightHeadGeo, secondaryMat);
  rightHead.position.copy(toEmblemVec3(253, 91, -0.02));
  rightHead.castShadow = true;

  const rightOuterShape = new THREE.Shape();
  rightOuterShape.moveTo(toEmblemX(199), toEmblemY(130));
  rightOuterShape.bezierCurveTo(
    toEmblemX(228), toEmblemY(116),
    toEmblemX(252), toEmblemY(126),
    toEmblemX(260), toEmblemY(153)
  );
  rightOuterShape.bezierCurveTo(
    toEmblemX(266), toEmblemY(175),
    toEmblemX(258), toEmblemY(200),
    toEmblemX(243), toEmblemY(224)
  );
  rightOuterShape.bezierCurveTo(
    toEmblemX(268), toEmblemY(206),
    toEmblemX(284), toEmblemY(179),
    toEmblemX(282), toEmblemY(150)
  );
  rightOuterShape.bezierCurveTo(
    toEmblemX(280), toEmblemY(116),
    toEmblemX(248), toEmblemY(100),
    toEmblemX(222), toEmblemY(112)
  );
  rightOuterShape.bezierCurveTo(
    toEmblemX(212), toEmblemY(116),
    toEmblemX(204), toEmblemY(123),
    toEmblemX(199), toEmblemY(130)
  );
  rightOuterShape.closePath();
  const rightOuterGeo = new THREE.ExtrudeGeometry(rightOuterShape, makeExtrudeOptions(0.2));
  centerMeshZ(rightOuterGeo);
  geometries.push(rightOuterGeo);
  const rightOuter = new THREE.Mesh(rightOuterGeo, secondaryMat);
  rightOuter.position.z = -0.04;
  rightOuter.castShadow = true;

  const rightInnerShape = new THREE.Shape();
  rightInnerShape.moveTo(toEmblemX(234), toEmblemY(127));
  rightInnerShape.bezierCurveTo(
    toEmblemX(246), toEmblemY(148),
    toEmblemX(247), toEmblemY(174),
    toEmblemX(231), toEmblemY(199)
  );
  rightInnerShape.bezierCurveTo(
    toEmblemX(215), toEmblemY(222),
    toEmblemX(189), toEmblemY(237),
    toEmblemX(164), toEmblemY(254)
  );
  rightInnerShape.bezierCurveTo(
    toEmblemX(188), toEmblemY(243),
    toEmblemX(214), toEmblemY(232),
    toEmblemX(232), toEmblemY(214)
  );
  rightInnerShape.bezierCurveTo(
    toEmblemX(253), toEmblemY(193),
    toEmblemX(258), toEmblemY(162),
    toEmblemX(244), toEmblemY(133)
  );
  rightInnerShape.bezierCurveTo(
    toEmblemX(241), toEmblemY(129),
    toEmblemX(237), toEmblemY(127),
    toEmblemX(234), toEmblemY(127)
  );
  rightInnerShape.closePath();
  const rightInnerGeo = new THREE.ExtrudeGeometry(rightInnerShape, makeExtrudeOptions(0.22));
  centerMeshZ(rightInnerGeo);
  geometries.push(rightInnerGeo);
  const rightInner = new THREE.Mesh(rightInnerGeo, primaryMat);
  rightInner.position.z = 0.06;
  rightInner.castShadow = true;

  rightGroup.add(rightHead, rightOuter, rightInner);
  emblemGroup.add(rightGroup);

  // === 4. OUTER ORBITAL ARCS WITH SPHERICAL ENDPOINTS ===
  const orbitalGroup = new THREE.Group();
  const topArcCurve = new THREE.CubicBezierCurve3(
    toEmblemVec3(106, 24, 0.12),
    toEmblemVec3(155, 4, 0.24),
    toEmblemVec3(228, 15, 0.2),
    toEmblemVec3(273, 74, 0.06)
  );
  const topArcGeo = new THREE.TubeGeometry(topArcCurve, 48, 0.044, 14, false);
  geometries.push(topArcGeo);
  const topArcMesh = new THREE.Mesh(topArcGeo, accentMat);
  const topDotGeo = new THREE.SphereGeometry(0.11, 20, 20);
  geometries.push(topDotGeo);
  const topDot = new THREE.Mesh(topDotGeo, accentMat);
  topDot.position.copy(toEmblemVec3(274, 75, 0.06));

  const botArcCurve = new THREE.CubicBezierCurve3(
    toEmblemVec3(75, 250, -0.06),
    toEmblemVec3(128, 295, -0.22),
    toEmblemVec3(198, 292, -0.18),
    toEmblemVec3(245, 246, -0.04)
  );
  const botArcGeo = new THREE.TubeGeometry(botArcCurve, 48, 0.044, 14, false);
  geometries.push(botArcGeo);
  const botArcMesh = new THREE.Mesh(botArcGeo, accentMat);
  const botDot = new THREE.Mesh(topDotGeo, accentMat);
  botDot.position.copy(toEmblemVec3(75, 250, -0.06));

  // Fine architectural tilted halo ring
  const haloGeo = new THREE.TorusGeometry(2.68, 0.015, 12, 96);
  geometries.push(haloGeo);
  const haloRing = new THREE.Mesh(haloGeo, ringMat);
  haloRing.rotation.set(Math.PI * 0.44, -0.25, 0.2);

  orbitalGroup.add(topArcMesh, topDot, botArcMesh, botDot, haloRing);
  emblemGroup.add(orbitalGroup);

  // === 5. LUMINOUS 3D ECG HEARTBEAT PULSE WAVE ===
  const pulseRawPoints: Array<[number, number]> = [
    [99, 178],
    [130, 178],
    [134, 182],
    [139, 170],
    [145, 181],
    [154, 145],
    [161, 208],
    [166, 173],
    [172, 178],
    [211, 178],
  ];
  const pulseVecs = pulseRawPoints.map(([x, y]) => toEmblemVec3(x, y, 0.28));
  // Build crisp piecewise tube segments so peaks stay sharp like a real ECG trace
  const pulseGroup = new THREE.Group();
  const pulseLineCurve = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 0; i < pulseVecs.length - 1; i++) {
    pulseLineCurve.add(new THREE.LineCurve3(pulseVecs[i], pulseVecs[i + 1]));
  }
  const pulseTubeGeo = new THREE.TubeGeometry(pulseLineCurve, 96, 0.048, 12, false);
  geometries.push(pulseTubeGeo);
  const pulseMesh = new THREE.Mesh(pulseTubeGeo, pulseMat);
  pulseGroup.add(pulseMesh);

  // Rounded endcaps on the ECG trace
  const capGeo = new THREE.SphereGeometry(0.052, 12, 12);
  geometries.push(capGeo);
  const capL = new THREE.Mesh(capGeo, pulseMat);
  capL.position.copy(pulseVecs[0]);
  const capR = new THREE.Mesh(capGeo, pulseMat);
  capR.position.copy(pulseVecs[pulseVecs.length - 1]);
  pulseGroup.add(capL, capR);

  // Traveling glowing plasma bead along ECG curve
  const glowTex = createGlowSpriteTexture();
  textures.push(glowTex);
  const beadGeo = new THREE.SphereGeometry(0.09, 16, 16);
  geometries.push(beadGeo);
  const beadMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  materials.push(beadMat);
  const pulseBead = new THREE.Mesh(beadGeo, beadMat);
  const beadSpriteMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0xb7d4ff,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(beadSpriteMat);
  const beadGlow = new THREE.Sprite(beadSpriteMat);
  beadGlow.scale.set(0.68, 0.68, 1);
  pulseBead.add(beadGlow);
  pulseGroup.add(pulseBead);

  // Subtle ambient backlight halo sprite centered behind emblem heart
  const centerAuraMat = new THREE.SpriteMaterial({
    map: glowTex,
    color: 0x6c96db,
    transparent: true,
    opacity: 0.24,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  materials.push(centerAuraMat);
  const centerAura = new THREE.Sprite(centerAuraMat);
  centerAura.position.set(0, -0.1, -0.65);
  centerAura.scale.set(4.8, 4.8, 1);
  emblemGroup.add(centerAura);

  emblemGroup.add(pulseGroup);

  // === 6. FLOATING ARTERIAL MICRO-ORBS (InstancedMesh) ===
  const particleCount = 26;
  const particleGeo = new THREE.SphereGeometry(0.055, 12, 12);
  geometries.push(particleGeo);
  const particles = new THREE.InstancedMesh(particleGeo, particleMat, particleCount);
  particles.frustumCulled = false;

  const particleSeeds = Array.from({ length: particleCount }, (_, i) => {
    const angle = (i / particleCount) * Math.PI * 2;
    const radius = 2.65 + (i % 5) * 0.28;
    const speed = 0.18 + (i % 4) * 0.05;
    const yAmp = 0.45 + (i % 3) * 0.38;
    const yPhase = i * 1.17;
    const scale = 0.45 + ((i * 7) % 10) * 0.085;
    return { angle, radius, speed, yAmp, yPhase, scale };
  });
  emblemGroup.add(particles);

  // === 7. EXACT 3D CURSIVE "TensiCare" WORDMARK ===
  for (const stroke of WORDMARK_STROKES) {
    const curve = new THREE.CatmullRomCurve3(stroke.points, false, 'centripetal', 0.25);
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(40, stroke.points.length * 2), stroke.radius, 12, false);
    geometries.push(tubeGeo);
    const mesh = new THREE.Mesh(tubeGeo, wordmarkMat);
    mesh.castShadow = true;
    wordmarkGroup.add(mesh);
  }
  // Dot over 'i'
  const iDotGeo = new THREE.SphereGeometry(0.056, 16, 16);
  geometries.push(iDotGeo);
  const iDot = new THREE.Mesh(iDotGeo, wordmarkMat);
  iDot.position.copy(toWmVec3(328, 40, 0.05));
  wordmarkGroup.add(iDot);

  // Pre-allocated math helpers (zero GC in loop)
  const _dummyObj = new THREE.Object3D();
  const _tempVec = new THREE.Vector3();

  let currentLayout: Logo3DLayout = initialLayout;

  function applyLayout(layout: Logo3DLayout): void {
    currentLayout = layout;
    if (layout === 'emblem') {
      wordmarkGroup.visible = false;
      emblemGroup.position.set(0, 0.08, 0);
      emblemGroup.scale.setScalar(1.0);
      shadowMesh.position.y = -2.85;
    } else {
      wordmarkGroup.visible = true;
      emblemGroup.position.set(0, 0.62, 0);
      emblemGroup.scale.setScalar(0.76);
      wordmarkGroup.position.set(0, -1.9, 0.16);
      wordmarkGroup.scale.setScalar(0.98);
      shadowMesh.position.y = -3.15;
    }
  }

  function applyFinish(finish: Logo3DFinish): void {
    const p = FINISH_PALETTES[finish];
    primaryMat.color.setHex(p.primaryColor);
    primaryMat.metalness = p.primaryMetal;
    primaryMat.roughness = p.primaryRough;
    primaryMat.clearcoat = p.primaryClearcoat;

    secondaryMat.color.setHex(p.secondaryColor);
    secondaryMat.metalness = p.secondaryMetal;
    secondaryMat.roughness = p.secondaryRough;
    secondaryMat.clearcoat = p.secondaryClearcoat;

    accentMat.color.setHex(p.accentColor);
    accentMat.metalness = p.accentMetal;
    accentMat.roughness = p.accentRough;

    pulseMat.color.setHex(p.pulseColor);
    pulseMat.emissive.setHex(p.pulseEmissive);

    wordmarkMat.color.setHex(p.wordmarkColor);
    wordmarkMat.metalness = p.wordmarkMetal;
    wordmarkMat.roughness = p.wordmarkRough;

    ringMat.color.setHex(p.ringColor);
    particleMat.color.setHex(p.particleColor);
    particleMat.emissive.setHex(p.pulseEmissive);
  }

  applyLayout(initialLayout);

  function easeOutCubic(x: number): number {
    return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  }

  function update(
    elapsedSec: number,
    opts?: {
      playing?: boolean;
      turntable?: boolean;
      pointerX?: number;
      pointerY?: number;
      introProgress?: number;
      reducedMotion?: boolean;
    }
  ): void {
    const playing = opts?.playing ?? true;
    const turntable = opts?.turntable ?? false;
    const pointerX = opts?.pointerX ?? 0;
    const pointerY = opts?.pointerY ?? 0;
    const intro = opts?.introProgress ?? 1;
    const reduced = opts?.reducedMotion ?? false;

    const t = reduced ? 0.35 : elapsedSec;
    const beat = reduced ? 0.25 : heartbeatFactor(t);

    // Choreographed assemble motion when introProgress < 1
    const eTop = easeOutCubic(intro / 0.55);
    const eSides = easeOutCubic((intro - 0.1) / 0.55);
    const eOrbit = easeOutCubic((intro - 0.25) / 0.55);
    const ePulse = easeOutCubic((intro - 0.42) / 0.45);
    const eWm = easeOutCubic((intro - 0.52) / 0.48);

    topGroup.position.set(0, (1 - eTop) * 0.9, (1 - eTop) * -1.1);
    topGroup.scale.setScalar((0.86 + 0.14 * eTop) * (1 + beat * 0.025));

    leftGroup.position.set(-(1 - eSides) * 1.15, 0, (1 - eSides) * -0.8);
    leftGroup.scale.setScalar((0.88 + 0.12 * eSides) * (1 + beat * 0.018));

    rightGroup.position.set((1 - eSides) * 1.15, 0, (1 - eSides) * -0.8);
    rightGroup.scale.setScalar((0.88 + 0.12 * eSides) * (1 + beat * 0.018));

    orbitalGroup.scale.setScalar(0.6 + 0.4 * eOrbit);
    orbitalGroup.rotation.z = reduced ? 0 : Math.sin(t * 0.45) * 0.09 + (1 - eOrbit) * -0.8;
    haloRing.rotation.z = 0.2 + (reduced ? 0 : t * 0.22);

    pulseGroup.scale.set(ePulse, 0.9 + 0.1 * ePulse + beat * 0.06, 1 + beat * 0.1);
    pulseMat.emissiveIntensity = 0.65 + beat * 1.15;
    centerAuraMat.opacity = 0.16 + beat * 0.2;
    const auraScale = 4.5 + beat * 0.7;
    centerAura.scale.set(auraScale, auraScale, 1);

    // Traveling luminous plasma bead along ECG path
    const beadU = reduced ? 0.5 : (t / 1.35) % 1;
    pulseLineCurve.getPointAt(beadU, _tempVec);
    pulseBead.position.copy(_tempVec);
    const beadEdgeFade = Math.sin(beadU * Math.PI);
    beadSpriteMat.opacity = (0.35 + beadEdgeFade * 0.65) * ePulse;
    const bs = 0.52 + beadEdgeFade * 0.32 + beat * 0.18;
    beadGlow.scale.set(bs, bs, 1);

    // Subtle wordmark settle
    if (currentLayout === 'lockup') {
      wordmarkGroup.position.set(0, -1.9 - (1 - eWm) * 0.4, 0.16 + (1 - eWm) * -0.4);
      wordmarkGroup.scale.setScalar(0.88 + 0.1 * eWm);
    }

    // Overall sculptural rotation & floating breath
    if (playing && !reduced) {
      if (turntable) {
        root.rotation.y = t * 0.62 + pointerX * 0.35;
        root.rotation.x = Math.sin(t * 0.45) * 0.09 + pointerY * 0.18;
      } else {
        // Serene gallery hover: swings cleanly between ±24° so logo always stays legible
        root.rotation.y = Math.sin(t * 0.65) * 0.42 + pointerX * 0.38;
        root.rotation.x = Math.cos(t * 0.48) * 0.08 + pointerY * 0.22;
      }
      root.position.y = Math.sin(t * 0.9) * 0.1;
    } else if (!reduced) {
      root.rotation.y = pointerX * 0.45;
      root.rotation.x = pointerY * 0.25;
    }

    // Orbiting plasma micro-orbs
    for (let i = 0; i < particleCount; i++) {
      const s = particleSeeds[i];
      const ang = s.angle + t * s.speed;
      const rx = Math.cos(ang) * s.radius;
      const rz = Math.sin(ang) * s.radius * 0.55;
      const ry = Math.sin(ang * 1.4 + s.yPhase) * s.yAmp;
      _dummyObj.position.set(rx, ry, rz);
      const ps = s.scale * (0.85 + 0.15 * Math.sin(t * 2 + s.yPhase)) * eOrbit;
      _dummyObj.scale.setScalar(ps);
      _dummyObj.updateMatrix();
      particles.setMatrixAt(i, _dummyObj.matrix);
    }
    particles.instanceMatrix.needsUpdate = true;
  }

  // Initial pose
  update(0.35, { playing: true, introProgress: 1 });

  function dispose(): void {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  }

  return {
    root,
    emblemGroup,
    wordmarkGroup,
    setFinish: applyFinish,
    setLayout: applyLayout,
    update,
    dispose,
  };
}
