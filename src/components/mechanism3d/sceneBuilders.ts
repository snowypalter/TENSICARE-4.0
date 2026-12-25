import * as THREE from 'three';
import type { MedicationMechanism3DConfig } from '../../data/medicationMechanism3d';

export interface MechanismSceneController {
  root: THREE.Group;
  defaultCameraPos: THREE.Vector3;
  defaultTarget: THREE.Vector3;
  /**
   * Updates all procedural kinematics for the current frame.
   * @param elapsed Total elapsed simulation time (seconds)
   * @param delta Frame delta (seconds)
   * @param drugProgress Smoothly damped 0 (before drug) -> 1 (drug active)
   */
  update: (elapsed: number, delta: number, drugProgress: number) => void;
}

// Module-scoped math helpers to avoid per-frame GC allocations inside tick()
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
    grad.addColorStop(0, 'rgba(15, 23, 42, 0.34)');
    grad.addColorStop(0.55, 'rgba(15, 23, 42, 0.12)');
    grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStudioRingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(141, 165, 209, 0.24)';
    ctx.lineWidth = 2;
    [110, 175, 238].forEach((r) => {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.strokeStyle = 'rgba(141, 165, 209, 0.12)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 90, 256 + Math.sin(a) * 90);
      ctx.lineTo(256 + Math.cos(a) * 242, 256 + Math.sin(a) * 242);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy || 1, 8);
  return tex;
}

function addStudioFloor(root: THREE.Group, yLevel: number, maxAnisotropy: number) {
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = yLevel;
  root.add(shadowPlane);

  const ringMat = new THREE.MeshBasicMaterial({
    map: createStudioRingTexture(maxAnisotropy),
    transparent: true,
    depthWrite: false,
    opacity: 0.75,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const ringPlane = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 8.6), ringMat);
  ringPlane.rotation.x = -Math.PI / 2;
  ringPlane.position.y = yLevel + 0.025;
  root.add(ringPlane);
}

/** Biconcave red blood cell using LatheGeometry */
function createErythrocyteGeometry(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [];
  const steps = 14;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const r = t * 0.24;
    // Biconcave profile: thin center, thicker torus rim
    const y =
      0.042 * Math.sqrt(Math.max(0, 1 - t * t)) * (0.28 + 1.55 * t * t);
    pts.push(new THREE.Vector2(r, y));
  }
  for (let i = steps; i >= 0; i--) {
    const t = i / steps;
    const r = t * 0.24;
    const y =
      -0.042 * Math.sqrt(Math.max(0, 1 - t * t)) * (0.28 + 1.55 * t * t);
    pts.push(new THREE.Vector2(r, y));
  }
  return new THREE.LatheGeometry(pts, 20);
}

/** Composite 4-part transmembrane Ca2+ / ion channel */
function createIonChannelGroup(
  collarColor: number,
  subunitColor: number,
  gateColor: number
): { group: THREE.Group; gateRing: THREE.Mesh } {
  const group = new THREE.Group();

  const collarMat = new THREE.MeshStandardMaterial({
    color: collarColor,
    roughness: 0.35,
    metalness: 0.2,
  });
  const subunitMat = new THREE.MeshStandardMaterial({
    color: subunitColor,
    roughness: 0.65,
    metalness: 0.08,
  });
  const gateMat = new THREE.MeshStandardMaterial({
    color: gateColor,
    emissive: gateColor,
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.15,
  });

  // 1. Transmembrane collar
  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.31, 0.42, 16, 1, true),
    collarMat
  );
  collar.castShadow = true;
  group.add(collar);

  // 2-5. Four alpha-helix barrel subunits around the pore
  const helixGeo = new THREE.CapsuleGeometry(0.085, 0.32, 4, 10);
  for (let i = 0; i < 4; i++) {
    const angle = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const helix = new THREE.Mesh(helixGeo, subunitMat);
    helix.position.set(Math.cos(angle) * 0.2, 0, Math.sin(angle) * 0.2);
    helix.castShadow = true;
    group.add(helix);
  }

  // 6. Luminous pore iris gate ring
  const gateRing = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.045, 10, 20), gateMat);
  gateRing.rotation.x = Math.PI / 2;
  gateRing.position.y = 0.09;
  group.add(gateRing);

  return { group, gateRing };
}

/** Composite 4-part pharmaceutical drug ligand */
function createDrugMoleculeGroup(
  coreColor: number,
  accentColor: number,
  scale = 1
): THREE.Group {
  const group = new THREE.Group();

  const coreMat = new THREE.MeshPhysicalMaterial({
    color: coreColor,
    roughness: 0.22,
    metalness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.55,
    metalness: 0.35,
  });

  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.17, 1), coreMat);
  core.castShadow = true;
  group.add(core);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.032, 10, 24), ringMat);
  ring.rotation.x = Math.PI / 3;
  group.add(ring);

  const capA = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 14), ringMat);
  capA.position.set(0.18, 0.08, 0);
  group.add(capA);

  const capB = new THREE.Mesh(new THREE.SphereGeometry(0.065, 14, 14), coreMat);
  capB.position.set(-0.17, -0.08, 0.06);
  group.add(capB);

  group.scale.setScalar(scale);
  return group;
}

/** Composite 5-part Y-shaped receptor (AT1 or Beta-1) */
function createReceptorGroup(stalkColor: number, armColor: number): THREE.Group {
  const group = new THREE.Group();
  const stalkMat = new THREE.MeshStandardMaterial({
    color: stalkColor,
    roughness: 0.5,
    metalness: 0.15,
  });
  const armMat = new THREE.MeshStandardMaterial({
    color: armColor,
    roughness: 0.28,
    metalness: 0.28,
  });

  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.1, 16), stalkMat);
  baseDisc.position.y = 0.05;
  group.add(baseDisc);

  const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.34, 12), stalkMat);
  stalk.position.y = 0.24;
  stalk.castShadow = true;
  group.add(stalk);

  const armGeo = new THREE.CapsuleGeometry(0.06, 0.2, 4, 10);
  const armLeft = new THREE.Mesh(armGeo, armMat);
  armLeft.position.set(-0.12, 0.45, 0);
  armLeft.rotation.z = 0.48;
  group.add(armLeft);

  const armRight = new THREE.Mesh(armGeo, armMat);
  armRight.position.set(0.12, 0.45, 0);
  armRight.rotation.z = -0.48;
  group.add(armRight);

  const dockCleft = new THREE.Mesh(
    new THREE.TorusGeometry(0.13, 0.025, 8, 18, Math.PI),
    armMat
  );
  dockCleft.position.y = 0.42;
  dockCleft.rotation.z = Math.PI;
  group.add(dockCleft);

  return group;
}

/** Cutaway arterial vessel tube (smooth muscle outer wall + inner endothelial lining) */
function createArterialVesselGroup(length = 5.4, baseRadius = 1.02) {
  const group = new THREE.Group();

  const outerMat = new THREE.MeshStandardMaterial({
    color: 0xa44a55,
    roughness: 0.62,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const innerMat = new THREE.MeshStandardMaterial({
    color: 0xd9737d,
    roughness: 0.32,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const cutEdgeMat = new THREE.MeshStandardMaterial({
    color: 0xe6b5ba,
    roughness: 0.45,
    metalness: 0.0,
  });

  // Open cutaway (approx 235 degrees around so inside lumen is clearly visible)
  const thetaStart = Math.PI * 0.22;
  const thetaLength = Math.PI * 1.45;

  const outerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius + 0.16, baseRadius + 0.16, length, 32, 1, true, thetaStart, thetaLength),
    outerMat
  );
  outerWall.rotation.z = Math.PI / 2;
  outerWall.receiveShadow = true;
  outerWall.castShadow = true;
  group.add(outerWall);

  const innerWall = new THREE.Mesh(
    new THREE.CylinderGeometry(baseRadius, baseRadius, length + 0.02, 32, 1, true, thetaStart, thetaLength),
    innerMat
  );
  innerWall.rotation.z = Math.PI / 2;
  innerWall.receiveShadow = true;
  group.add(innerWall);

  // Muscular cuff rings around the outside so vasodilation/constriction reads unmistakably
  const cuffGeo = new THREE.TorusGeometry(baseRadius + 0.19, 0.045, 10, 32, thetaLength);
  [-1.7, 0, 1.7].forEach((xPos) => {
    const cuff = new THREE.Mesh(cuffGeo, cutEdgeMat);
    cuff.position.x = xPos;
    cuff.rotation.y = Math.PI / 2;
    cuff.rotation.z = -thetaStart + Math.PI / 2;
    group.add(cuff);
  });

  // End collar rings
  const endRingGeo = new THREE.RingGeometry(baseRadius, baseRadius + 0.16, 32, 1, thetaStart, thetaLength);
  [-length / 2, length / 2].forEach((xEnd) => {
    const cap = new THREE.Mesh(endRingGeo, cutEdgeMat);
    cap.position.x = xEnd;
    cap.rotation.y = xEnd > 0 ? Math.PI / 2 : -Math.PI / 2;
    group.add(cap);
  });

  return group;
}

// =====================================================================
// ARCHETYPE 1 & 2: CCB (Amlodipine & Nifedipine OROS)
// =====================================================================
function buildCcbScene(
  config: MedicationMechanism3DConfig,
  isOros: boolean,
  maxAnisotropy: number
): MechanismSceneController {
  const root = new THREE.Group();
  addStudioFloor(root, -1.65, maxAnisotropy);

  const vesselGroup = createArterialVesselGroup(5.6, 0.98);
  vesselGroup.position.y = isOros ? -0.35 : 0.05;
  root.add(vesselGroup);

  // Two L-type Ca2+ channels embedded along the lower/front cutaway wall
  const channelNodes: Array<{
    group: THREE.Group;
    gateRing: THREE.Mesh;
    basePos: THREE.Vector3;
  }> = [];

  [-1.25, 1.25].forEach((xPos) => {
    const ch = createIonChannelGroup(0x5c6b8a, 0x8da5d1, 0xe59d38);
    ch.group.position.set(xPos, (isOros ? -0.35 : 0.05) - 0.92, 0.34);
    ch.group.rotation.x = 0.34;
    root.add(ch.group);
    channelNodes.push({
      group: ch.group,
      gateRing: ch.gateRing,
      basePos: ch.group.position.clone(),
    });
  });

  // Drug ligands (Amlodipine or Nifedipine) that dock onto channels
  const drugMolecules = channelNodes.map((node, idx) => {
    const mol = createDrugMoleculeGroup(config.accentColor, 0x8da5d1, 1.05);
    mol.position.set(
      node.basePos.x + (idx === 0 ? -0.55 : 0.55),
      node.basePos.y + 1.45,
      1.35
    );
    root.add(mol);
    return mol;
  });

  // Calcium ions (Ca2+) glowing amber spheres
  const caGeo = new THREE.SphereGeometry(0.085, 14, 14);
  const caMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.2,
  });
  const caIons = Array.from({ length: 10 }, (_, i) => {
    const mesh = new THREE.Mesh(caGeo, caMat);
    mesh.castShadow = true;
    root.add(mesh);
    return { mesh, phase: i * 0.62, channelIdx: i % 2 };
  });

  // Flowing Red Blood Cells through arterial lumen
  const rbcGeo = createErythrocyteGeometry();
  const rbcMat = new THREE.MeshStandardMaterial({
    color: 0xc83e4b,
    roughness: 0.38,
    metalness: 0.05,
  });
  const rbcs = Array.from({ length: 12 }, (_, i) => {
    const mesh = new THREE.Mesh(rbcGeo, rbcMat);
    mesh.castShadow = true;
    root.add(mesh);
    return {
      mesh,
      offsetX: (i / 12) * 5.2 - 2.6,
      radialOffset: ((i % 3) - 1) * 0.24,
      zOffset: ((i % 4) - 1.5) * 0.16,
      spinPhase: i * 0.9,
    };
  });

  // Optional OROS Osmotic Tablet Assembly hovering above the vessel
  let orosGroup: THREE.Group | null = null;
  let orosParticles: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  if (isOros) {
    orosGroup = new THREE.Group();
    orosGroup.position.set(0, 1.65, 0.25);

    // Outer semi-permeable membrane shell (rose/cream biconvex cutaway)
    const shellMat = new THREE.MeshPhysicalMaterial({
      color: 0xc26576,
      roughness: 0.28,
      metalness: 0.05,
      clearcoat: 0.75,
    });
    const shellTop = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.68, 0.34, 28, 1, false, 0, Math.PI * 1.45),
      shellMat
    );
    shellTop.rotation.z = Math.PI / 2;
    shellTop.rotation.x = 0.3;
    shellTop.castShadow = true;
    orosGroup.add(shellTop);

    // Push layer (osmotic polymer compartment)
    const pushLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.26, 22, 1, false, Math.PI * 0.05, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0xe7e2de, roughness: 0.65 })
    );
    pushLayer.rotation.z = Math.PI / 2;
    pushLayer.position.set(-0.08, 0.02, 0);
    orosGroup.add(pushLayer);

    // Active Nifedipine drug compartment
    const activeLayer = new THREE.Mesh(
      new THREE.CylinderGeometry(0.56, 0.56, 0.26, 22, 1, false, -Math.PI * 0.95, Math.PI),
      new THREE.MeshStandardMaterial({ color: 0x2e7d67, roughness: 0.42 })
    );
    activeLayer.rotation.z = Math.PI / 2;
    activeLayer.position.set(0.08, -0.02, 0);
    orosGroup.add(activeLayer);

    // Laser-drilled micro-orifice collar on bottom
    const orifice = new THREE.Mesh(
      new THREE.TorusGeometry(0.09, 0.03, 10, 20),
      new THREE.MeshStandardMaterial({ color: 0x203253, roughness: 0.3, metalness: 0.4 })
    );
    orifice.position.set(0, -0.44, 0.22);
    orifice.rotation.x = Math.PI / 2;
    orosGroup.add(orifice);

    root.add(orosGroup);

    const microGeo = new THREE.SphereGeometry(0.055, 10, 10);
    const microMat = new THREE.MeshStandardMaterial({
      color: 0x2e7d67,
      emissive: 0x2e7d67,
      emissiveIntensity: 0.25,
      roughness: 0.25,
    });
    orosParticles = Array.from({ length: 6 }, (_, i) => {
      const m = new THREE.Mesh(microGeo, microMat);
      root.add(m);
      return { mesh: m, phase: i / 6 };
    });
  }

  return {
    root,
    defaultCameraPos: new THREE.Vector3(0.4, isOros ? 1.55 : 1.15, isOros ? 6.2 : 5.4),
    defaultTarget: new THREE.Vector3(0, isOros ? 0.2 : 0.0, 0),
    update(elapsed, _delta, drugProgress) {
      // Vessel constricts (0.68) before drug and dilates (1.10) when drug is active
      const lumenScale = THREE.MathUtils.lerp(0.68, 1.12, drugProgress);
      const vesselY = isOros ? -0.35 : 0.05;
      const pulseAmp = THREE.MathUtils.lerp(0.045, 0.02, drugProgress);
      const pulse = 1 + Math.sin(elapsed * 4.2) * pulseAmp;

      vesselGroup.scale.set(1, lumenScale * pulse, lumenScale * pulse);

      // Update channel positions & gate color
      channelNodes.forEach((node, idx) => {
        node.group.position.y = vesselY - 0.92 * lumenScale * pulse;
        node.group.position.z = 0.34 * lumenScale * pulse;

        const gateMat = node.gateRing.material as THREE.MeshStandardMaterial;
        _colorA.setHex(0xe59d38);
        _colorB.setHex(0x2e7d67);
        gateMat.color.copy(_colorA).lerp(_colorB, drugProgress);
        gateMat.emissive.copy(_colorA).lerp(_colorB, drugProgress);
        node.gateRing.scale.setScalar(THREE.MathUtils.lerp(1.12, 0.55, drugProgress));

        // Drug ligand glides from standby into channel binding mouth
        const mol = drugMolecules[idx];
        _vecA.set(
          node.basePos.x + (idx === 0 ? -0.65 : 0.65),
          vesselY + 1.4,
          1.45
        );
        _vecB.set(node.group.position.x, node.group.position.y + 0.24, node.group.position.z + 0.08);
        mol.position.lerpVectors(_vecA, _vecB, drugProgress);
        mol.position.y += Math.sin(elapsed * 2 + idx) * (1 - drugProgress) * 0.08;
        mol.rotation.y = elapsed * 0.9 + idx;
        mol.rotation.z = Math.sin(elapsed * 1.4 + idx) * 0.2;
      });

      // Ca2+ ions: before drug they pass downward into the vessel wall; after drug they bounce off the blocked channel!
      caIons.forEach((ion) => {
        const ch = channelNodes[ion.channelIdx].group.position;
        const cycle = (elapsed * 0.55 + ion.phase) % 1;
        if (drugProgress < 0.55) {
          // Entering through open channel
          ion.mesh.position.set(
            ch.x + Math.sin(cycle * 6 + ion.phase) * 0.06,
            ch.y + THREE.MathUtils.lerp(0.85, -0.45, cycle),
            ch.z + THREE.MathUtils.lerp(0.15, -0.05, cycle)
          );
        } else {
          // Repelled back outside channel mouth
          const bounce = Math.sin(cycle * Math.PI);
          ion.mesh.position.set(
            ch.x + Math.cos(ion.phase * 3) * 0.22,
            ch.y + 0.42 + bounce * 0.48,
            ch.z + 0.16 + bounce * 0.25
          );
        }
      });

      // Flowing erythrocytes: faster/tighter when constricted, wider & smoother when dilated
      const flowSpeed = THREE.MathUtils.lerp(1.65, 1.05, drugProgress);
      rbcs.forEach((rbc) => {
        const x = ((rbc.offsetX + elapsed * flowSpeed + 2.6) % 5.2) - 2.6;
        rbc.mesh.position.set(
          x,
          vesselY + rbc.radialOffset * lumenScale,
          rbc.zOffset * lumenScale
        );
        rbc.mesh.rotation.x = elapsed * 1.2 + rbc.spinPhase;
        rbc.mesh.rotation.z = elapsed * 0.8 + rbc.spinPhase;
      });

      // OROS tablet steady 24h osmotic emission
      if (orosGroup) {
        orosGroup.rotation.y = Math.sin(elapsed * 0.65) * 0.35;
        orosGroup.position.y = 1.68 + Math.sin(elapsed * 1.5) * 0.05;
        orosParticles.forEach((p) => {
          const t = (elapsed * 0.45 + p.phase) % 1;
          const targetIdx = p.phase > 0.5 ? 1 : 0;
          const targetCh = channelNodes[targetIdx].group.position;
          _vecA.set(0, 1.18, 0.45);
          _vecB.set(targetCh.x, targetCh.y + 0.3, targetCh.z);
          p.mesh.position.lerpVectors(_vecA, _vecB, t);
          p.mesh.visible = drugProgress > 0.25;
          p.mesh.scale.setScalar(THREE.MathUtils.lerp(0.5, 1.0, drugProgress));
        });
      }
    },
  };
}

// =====================================================================
// ARCHETYPE 3: ACE Inhibitor (Captopril, Lisinopril)
// =====================================================================
function buildAceInhibitorScene(
  config: MedicationMechanism3DConfig,
  maxAnisotropy: number
): MechanismSceneController {
  const root = new THREE.Group();
  addStudioFloor(root, -1.7, maxAnisotropy);

  // 1. Composite ACE Enzyme Catalytic Complex (upper-left focal)
  const enzymeGroup = new THREE.Group();
  enzymeGroup.position.set(-0.95, 0.55, 0);

  const enzymeMat = new THREE.MeshStandardMaterial({
    color: 0x5c6b8a,
    roughness: 0.48,
    metalness: 0.14,
  });
  const cleftMat = new THREE.MeshStandardMaterial({
    color: 0x8da5d1,
    roughness: 0.32,
    metalness: 0.22,
  });

  // Enzyme crescent lobes forming catalytic pocket
  const upperLobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 24, 24, 0, Math.PI * 2, 0, Math.PI * 0.65),
    enzymeMat
  );
  upperLobe.scale.set(1.2, 0.85, 0.95);
  upperLobe.position.y = 0.22;
  upperLobe.castShadow = true;
  enzymeGroup.add(upperLobe);

  const lowerLobe = new THREE.Mesh(
    new THREE.SphereGeometry(0.72, 24, 24, 0, Math.PI * 2, Math.PI * 0.35, Math.PI * 0.65),
    enzymeMat
  );
  lowerLobe.scale.set(1.15, 0.82, 0.95);
  lowerLobe.position.y = -0.22;
  lowerLobe.castShadow = true;
  enzymeGroup.add(lowerLobe);

  // Zinc cofactor inside catalytic mouth
  const zincCore = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.18, 1),
    cleftMat
  );
  zincCore.position.set(0.32, 0, 0.15);
  enzymeGroup.add(zincCore);

  // Active pocket rim
  const pocketRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.05, 10, 24),
    cleftMat
  );
  pocketRing.position.set(0.45, 0, 0.15);
  pocketRing.rotation.y = Math.PI / 2;
  enzymeGroup.add(pocketRing);
  root.add(enzymeGroup);

  // 2. ACE Inhibitor Drug Molecule (Captopril / Lisinopril)
  const drugMol = createDrugMoleculeGroup(config.secondaryColor, 0x8da5d1, 1.28);
  root.add(drugMol);

  // 3. Downstream Arterial Vessel Segment (right/lower side)
  const vesselGroup = createArterialVesselGroup(3.4, 0.86);
  vesselGroup.position.set(1.45, -0.35, 0);
  vesselGroup.rotation.y = -0.18;
  root.add(vesselGroup);

  // 4. Angiotensin I (10-bead chain) & Angiotensin II (active vasoconstrictor particles)
  const ang1Group = new THREE.Group();
  const ang1BeadMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.35,
    metalness: 0.12,
  });
  for (let i = 0; i < 6; i++) {
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 12), ang1BeadMat);
    bead.position.set(Math.cos(i * 0.7) * 0.12, (i - 2.5) * 0.11, Math.sin(i * 0.7) * 0.12);
    ang1Group.add(bead);
  }
  root.add(ang1Group);

  const ang2Mat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xb45309,
    emissiveIntensity: 0.25,
    roughness: 0.28,
  });
  const ang2Particles = Array.from({ length: 7 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), ang2Mat);
    m.castShadow = true;
    root.add(m);
    return { mesh: m, phase: i / 7 };
  });

  // Erythrocytes inside vessel
  const rbcGeo = createErythrocyteGeometry();
  const rbcMat = new THREE.MeshStandardMaterial({ color: 0xc83e4b, roughness: 0.36 });
  const rbcs = Array.from({ length: 8 }, (_, i) => {
    const m = new THREE.Mesh(rbcGeo, rbcMat);
    root.add(m);
    return { mesh: m, offset: i / 8 };
  });

  return {
    root,
    defaultCameraPos: new THREE.Vector3(0.3, 1.35, 5.75),
    defaultTarget: new THREE.Vector3(0.2, 0.05, 0),
    update(elapsed, _delta, drugProgress) {
      // Enzyme slight breathing motion
      enzymeGroup.rotation.y = Math.sin(elapsed * 0.6) * 0.18;
      enzymeGroup.position.y = 0.52 + Math.sin(elapsed * 1.1) * 0.05;

      // Drug molecule docks straight into the enzyme catalytic pocket (x = -0.45, y = 0.55)
      _vecA.set(-1.6, 1.75, 1.55);
      _vecB.set(-0.45, enzymeGroup.position.y, 0.18);
      drugMol.position.lerpVectors(_vecA, _vecB, drugProgress);
      drugMol.rotation.y = elapsed * 1.1;
      drugMol.rotation.x = elapsed * 0.6;

      // Angiotensin I tries to enter pocket; when ACE is blocked, Angiotensin I floats harmlessly away
      const ang1Cycle = (elapsed * 0.42) % 1;
      if (drugProgress < 0.5) {
        ang1Group.position.set(
          THREE.MathUtils.lerp(-2.3, -0.5, ang1Cycle),
          0.55 + Math.sin(ang1Cycle * Math.PI) * 0.2,
          0.15
        );
        ang1Group.scale.setScalar(1);
      } else {
        // Bounces away from occupied enzyme pocket
        ang1Group.position.set(
          -1.65 - Math.sin(ang1Cycle * Math.PI) * 0.45,
          0.95 + Math.cos(elapsed * 1.6) * 0.18,
          0.55
        );
      }
      ang1Group.rotation.z = elapsed * 0.9;

      // Angiotensin II formation & vessel constriction drops sharply when drugProgress -> 1
      const lumenScale = THREE.MathUtils.lerp(0.64, 1.1, drugProgress);
      const pulse = 1 + Math.sin(elapsed * 4) * 0.025;
      vesselGroup.scale.set(1, lumenScale * pulse, lumenScale * pulse);

      ang2Particles.forEach((p) => {
        const t = (elapsed * 0.48 + p.phase) % 1;
        p.mesh.position.set(
          THREE.MathUtils.lerp(-0.25, 2.35, t),
          THREE.MathUtils.lerp(0.55, -0.35 + Math.sin(t * 6) * 0.35, t),
          Math.cos(t * 5 + p.phase * 4) * 0.35
        );
        p.mesh.rotation.x = elapsed * 2;
        p.mesh.scale.setScalar(THREE.MathUtils.lerp(1.05, 0.01, drugProgress));
        p.mesh.visible = drugProgress < 0.92;
      });

      const flowSpeed = THREE.MathUtils.lerp(1.4, 0.9, drugProgress);
      rbcs.forEach((r, idx) => {
        const t = (r.offset + elapsed * flowSpeed * 0.35) % 1;
        const x = THREE.MathUtils.lerp(-0.1, 2.95, t);
        r.mesh.position.set(
          x,
          -0.35 + ((idx % 3) - 1) * 0.2 * lumenScale,
          ((idx % 2) - 0.5) * 0.22 * lumenScale
        );
        r.mesh.rotation.x = elapsed + idx;
        r.mesh.rotation.y = elapsed * 0.7;
      });
    },
  };
}

// =====================================================================
// ARCHETYPE 4: ARB (Valsartan, Candesartan)
// =====================================================================
function buildArbScene(
  config: MedicationMechanism3DConfig,
  maxAnisotropy: number
): MechanismSceneController {
  const root = new THREE.Group();
  addStudioFloor(root, -1.65, maxAnisotropy);

  const vesselGroup = createArterialVesselGroup(5.4, 0.96);
  vesselGroup.position.y = -0.05;
  root.add(vesselGroup);

  // Three Y-shaped AT1 Receptors along the smooth muscle wall
  const receptorNodes = [-1.5, 0, 1.5].map((x) => {
    const rec = createReceptorGroup(0x5c6b8a, 0x8da5d1);
    rec.position.set(x, -0.95, 0.32);
    rec.rotation.x = 0.28;
    root.add(rec);
    return rec;
  });

  // ARB antagonist shields that lock into AT1 receptor clefts
  const arbShields = receptorNodes.map((rec, i) => {
    const shield = createDrugMoleculeGroup(config.secondaryColor, 0xc26576, 0.95);
    shield.position.set(rec.position.x, 1.5, 1.2 + i * 0.1);
    root.add(shield);
    return shield;
  });

  // Angiotensin II ligands attempting to bind AT1 receptors
  const ang2Mat = new THREE.MeshStandardMaterial({
    color: 0xe59d38,
    emissive: 0xd97706,
    emissiveIntensity: 0.28,
    roughness: 0.25,
  });
  const ang2Ligands = Array.from({ length: 6 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11, 0), ang2Mat);
    m.castShadow = true;
    root.add(m);
    return { mesh: m, recIdx: i % 3, phase: i * 0.7 };
  });

  // Erythrocytes flowing through lumen
  const rbcGeo = createErythrocyteGeometry();
  const rbcMat = new THREE.MeshStandardMaterial({ color: 0xc83e4b, roughness: 0.36 });
  const rbcs = Array.from({ length: 10 }, (_, i) => {
    const m = new THREE.Mesh(rbcGeo, rbcMat);
    root.add(m);
    return { mesh: m, offset: i / 10, lane: (i % 3) - 1 };
  });

  return {
    root,
    defaultCameraPos: new THREE.Vector3(0.25, 1.25, 5.5),
    defaultTarget: new THREE.Vector3(0, 0, 0),
    update(elapsed, _delta, drugProgress) {
      const lumenScale = THREE.MathUtils.lerp(0.66, 1.12, drugProgress);
      const pulse = 1 + Math.sin(elapsed * 4) * THREE.MathUtils.lerp(0.04, 0.018, drugProgress);
      vesselGroup.scale.set(1, lumenScale * pulse, lumenScale * pulse);

      receptorNodes.forEach((rec, i) => {
        rec.position.y = -0.05 - 0.88 * lumenScale * pulse;
        rec.position.z = 0.32 * lumenScale * pulse;

        const shield = arbShields[i];
        _vecA.set(rec.position.x, 1.35 + Math.sin(elapsed * 1.4 + i) * 0.1, 1.35);
        _vecB.set(rec.position.x, rec.position.y + 0.44, rec.position.z + 0.12);
        shield.position.lerpVectors(_vecA, _vecB, drugProgress);
        shield.rotation.y = elapsed * 0.8 + i;
      });

      // Angiotensin II binds receptors when drugProgress < 0.5, and deflects when ARB occupies AT1
      ang2Ligands.forEach((lig) => {
        const rec = receptorNodes[lig.recIdx];
        const cycle = (elapsed * 0.65 + lig.phase) % 1;
        if (drugProgress < 0.5) {
          const approach = Math.sin(cycle * Math.PI);
          lig.mesh.position.set(
            rec.position.x + Math.cos(lig.phase) * 0.1,
            rec.position.y + 0.46 + (1 - approach) * 0.55,
            rec.position.z + 0.14 + (1 - approach) * 0.3
          );
        } else {
          // Deflected outward from occupied receptor
          const bounce = Math.sin(cycle * Math.PI);
          lig.mesh.position.set(
            rec.position.x + Math.cos(elapsed * 1.5 + lig.phase) * 0.35,
            rec.position.y + 0.78 + bounce * 0.55,
            rec.position.z + 0.45 + bounce * 0.35
          );
        }
        lig.mesh.rotation.x = elapsed * 1.5;
      });

      const flowSpeed = THREE.MathUtils.lerp(1.5, 0.95, drugProgress);
      rbcs.forEach((r, idx) => {
        const x = (((r.offset * 5.0 + elapsed * flowSpeed) % 5.0) - 2.5);
        r.mesh.position.set(
          x,
          -0.05 + r.lane * 0.22 * lumenScale,
          Math.sin(idx * 1.7) * 0.2 * lumenScale
        );
        r.mesh.rotation.x = elapsed + idx;
        r.mesh.rotation.z = elapsed * 0.7;
      });
    },
  };
}

// =====================================================================
// ARCHETYPE 5: Beta Blocker (Bisoprolol)
// =====================================================================
function buildBetaBlockerScene(
  config: MedicationMechanism3DConfig,
  maxAnisotropy: number
): MechanismSceneController {
  const root = new THREE.Group();
  addStudioFloor(root, -1.75, maxAnisotropy);

  // Composite 6-part stylized 3D cardiac assembly
  const heartGroup = new THREE.Group();
  heartGroup.position.set(0, 0.1, 0);

  const myocardiumMat = new THREE.MeshPhysicalMaterial({
    color: 0xb8404e,
    roughness: 0.42,
    metalness: 0.04,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
  });
  const vesselMat = new THREE.MeshStandardMaterial({
    color: 0x8f3443,
    roughness: 0.52,
    metalness: 0.06,
  });
  const nodeMat = new THREE.MeshStandardMaterial({
    color: 0x8da5d1,
    emissive: 0x5c6b8a,
    emissiveIntensity: 0.5,
    roughness: 0.25,
  });

  // Left & Right ventricular muscle lobes
  const leftVentricle = new THREE.Mesh(new THREE.SphereGeometry(0.95, 28, 24), myocardiumMat);
  leftVentricle.scale.set(0.92, 1.24, 0.88);
  leftVentricle.position.set(0.28, -0.15, 0);
  leftVentricle.rotation.z = -0.26;
  leftVentricle.castShadow = true;
  heartGroup.add(leftVentricle);

  const rightVentricle = new THREE.Mesh(new THREE.SphereGeometry(0.82, 24, 22), myocardiumMat);
  rightVentricle.scale.set(0.88, 1.12, 0.85);
  rightVentricle.position.set(-0.32, 0.02, 0.08);
  rightVentricle.rotation.z = 0.22;
  rightVentricle.castShadow = true;
  heartGroup.add(rightVentricle);

  // Aortic Arch (TubeGeometry)
  const aortaCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.1, 0.65, -0.05),
    new THREE.Vector3(0.12, 1.38, -0.05),
    new THREE.Vector3(-0.35, 1.58, -0.18),
    new THREE.Vector3(-0.55, 1.15, -0.35),
  ]);
  const aorta = new THREE.Mesh(new THREE.TubeGeometry(aortaCurve, 24, 0.21, 14, false), vesselMat);
  aorta.castShadow = true;
  heartGroup.add(aorta);

  // SA Node conduction pacemaker glow ring
  const saNodeRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.045, 10, 24), nodeMat);
  saNodeRing.position.set(-0.55, 0.62, 0.62);
  saNodeRing.rotation.y = -0.5;
  heartGroup.add(saNodeRing);

  // Two Beta-1 adrenergic receptors on front ventricular wall
  const betaReceptors = [
    { pos: new THREE.Vector3(0.45, 0.25, 0.86), rotZ: -0.35 },
    { pos: new THREE.Vector3(-0.08, -0.35, 0.92), rotZ: 0.15 },
  ].map((spec) => {
    const rec = createReceptorGroup(0x203253, 0x8da5d1);
    rec.position.copy(spec.pos);
    rec.rotation.x = Math.PI / 2.3;
    rec.rotation.z = spec.rotZ;
    rec.scale.setScalar(0.82);
    heartGroup.add(rec);
    return rec;
  });

  root.add(heartGroup);

  // Bisoprolol molecules shielding Beta-1 receptors
  const bisoprololMolecules = betaReceptors.map((rec, i) => {
    const mol = createDrugMoleculeGroup(config.secondaryColor, 0x8da5d1, 0.92);
    mol.position.set(rec.position.x + (i === 0 ? 1.4 : -1.4), 1.3, 1.85);
    root.add(mol);
    return mol;
  });

  // Adrenaline / Noradrenaline ligands firing rapidly in before state
  const adrenMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.38,
    roughness: 0.22,
  });
  const adrenalineLigands = Array.from({ length: 6 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.11, 0), adrenMat);
    m.castShadow = true;
    root.add(m);
    return { mesh: m, recIdx: i % 2, phase: i * 0.55 };
  });

  let beatPhase = 0;

  return {
    root,
    defaultCameraPos: new THREE.Vector3(0.25, 0.95, 5.2),
    defaultTarget: new THREE.Vector3(0, 0.15, 0),
    update(elapsed, delta, drugProgress) {
      // Heart rate smoothly slows from ~1.7 Hz (~102 bpm) to ~1.02 Hz (~61 bpm)
      const beatFreq = THREE.MathUtils.lerp(1.75, 1.02, drugProgress);
      beatPhase += delta * beatFreq * Math.PI * 2;
      const systolicWave = Math.pow(Math.max(0, Math.sin(beatPhase)), 3);
      const beatAmp = THREE.MathUtils.lerp(0.13, 0.065, drugProgress);

      const s = 1 + systolicWave * beatAmp;
      heartGroup.scale.set(s, 1 + systolicWave * beatAmp * 0.65, s);
      heartGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.24;

      // SA node conduction color calms from amber-bright to steady blue
      _colorA.setHex(0xf59e0b);
      _colorB.setHex(0x8da5d1);
      nodeMat.color.copy(_colorA).lerp(_colorB, drugProgress);
      nodeMat.emissive.copy(_colorA).lerp(_colorB, drugProgress);
      nodeMat.emissiveIntensity = 0.35 + systolicWave * 0.65;

      // Bisoprolol molecules dock onto Beta-1 receptors
      betaReceptors.forEach((rec, i) => {
        rec.getWorldPosition(_vecB);
        _vecA.set(i === 0 ? 1.85 : -1.85, 1.25 + Math.sin(elapsed + i) * 0.12, 1.9);
        // Offset along local receptor normal (+Z outward)
        _vecB.z += 0.36;
        bisoprololMolecules[i].position.lerpVectors(_vecA, _vecB, drugProgress);
        bisoprololMolecules[i].rotation.y = elapsed * 1.1;
      });

      // Adrenaline ligands strike receptors rapidly before drug, deflected calmly when shielded
      adrenalineLigands.forEach((lig) => {
        const rec = betaReceptors[lig.recIdx];
        rec.getWorldPosition(_vecB);
        const cycle = (elapsed * THREE.MathUtils.lerp(1.2, 0.65, drugProgress) + lig.phase) % 1;
        if (drugProgress < 0.5) {
          const hit = Math.sin(cycle * Math.PI);
          lig.mesh.position.set(
            _vecB.x + Math.sin(lig.phase * 4) * 0.12,
            _vecB.y + (1 - hit) * 0.45,
            _vecB.z + 0.35 + (1 - hit) * 0.65
          );
        } else {
          const bounce = Math.sin(cycle * Math.PI);
          lig.mesh.position.set(
            _vecB.x + Math.cos(elapsed + lig.phase) * 0.45,
            _vecB.y + 0.3 + bounce * 0.45,
            _vecB.z + 0.72 + bounce * 0.55
          );
        }
        lig.mesh.rotation.x = elapsed * 2.4;
      });
    },
  };
}

// =====================================================================
// ARCHETYPE 6: Diuretic (Hydrochlorothiazide / HCT)
// =====================================================================
function buildDiureticScene(
  config: MedicationMechanism3DConfig,
  maxAnisotropy: number
): MechanismSceneController {
  const root = new THREE.Group();
  addStudioFloor(root, -1.65, maxAnisotropy);

  // 1. Distal Convoluted Renal Tubule (Translucent cutaway front-facing)
  const tubuleMat = new THREE.MeshStandardMaterial({
    color: 0x5c6b8a,
    roughness: 0.38,
    metalness: 0.06,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const tubuleGroup = new THREE.Group();
  tubuleGroup.position.set(0, 0.55, 0);

  const tubuleMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.75, 0.75, 5.2, 28, 1, true, Math.PI * 0.18, Math.PI * 1.48),
    tubuleMat
  );
  tubuleMesh.rotation.z = Math.PI / 2;
  tubuleMesh.renderOrder = 2;
  tubuleGroup.add(tubuleMesh);
  root.add(tubuleGroup);

  // 2. Parallel Peritubular Blood Capillary directly beneath the tubule
  const capillaryGroup = createArterialVesselGroup(5.2, 0.58);
  capillaryGroup.position.set(0, -0.82, 0);
  root.add(capillaryGroup);

  // 3. Two Na+/Cl- Cotransporter channels bridging tubule -> capillary
  const cotransporters = [-1.15, 1.15].map((x) => {
    const ch = createIonChannelGroup(0x3b82f6, 0x8da5d1, 0xe59d38);
    ch.group.position.set(x, -0.15, 0.22);
    ch.group.scale.setScalar(0.85);
    root.add(ch.group);
    return ch;
  });

  // HCT Diuretic Molecules blocking the Na+/Cl- cotransporters
  const hctMolecules = cotransporters.map((ch, idx) => {
    const mol = createDrugMoleculeGroup(config.secondaryColor, 0x8da5d1, 0.92);
    mol.position.set(ch.group.position.x, 1.75, 1.15 + idx * 0.1);
    root.add(mol);
    return mol;
  });

  // Sodium (Na+) & Water (H2O) droplets
  const naMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xd97706,
    emissiveIntensity: 0.28,
    roughness: 0.25,
  });
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x60a5fa,
    roughness: 0.18,
    metalness: 0.1,
  });
  const solutes = Array.from({ length: 12 }, (_, i) => {
    const isWater = i % 2 === 1;
    const m = new THREE.Mesh(
      new THREE.SphereGeometry(isWater ? 0.08 : 0.095, 12, 12),
      isWater ? waterMat : naMat
    );
    m.castShadow = true;
    root.add(m);
    return {
      mesh: m,
      phase: i / 12,
      gateIdx: i % 2,
    };
  });

  // Erythrocytes inside peritubular capillary
  const rbcGeo = createErythrocyteGeometry();
  const rbcMat = new THREE.MeshStandardMaterial({ color: 0xc83e4b, roughness: 0.38 });
  const rbcs = Array.from({ length: 7 }, (_, i) => {
    const m = new THREE.Mesh(rbcGeo, rbcMat);
    m.scale.setScalar(0.75);
    root.add(m);
    return { mesh: m, offset: i / 7 };
  });

  return {
    root,
    defaultCameraPos: new THREE.Vector3(0.3, 1.35, 5.65),
    defaultTarget: new THREE.Vector3(0, -0.05, 0),
    update(elapsed, _delta, drugProgress) {
      // Capillary swells slightly when volume-overloaded (before), eases when diuretic excretes excess fluid (after)
      const capScale = THREE.MathUtils.lerp(1.16, 0.86, drugProgress);
      capillaryGroup.scale.set(1, capScale, capScale);

      cotransporters.forEach((ch, idx) => {
        const gateMat = ch.gateRing.material as THREE.MeshStandardMaterial;
        _colorA.setHex(0xe59d38);
        _colorB.setHex(0x2e7d67);
        gateMat.color.copy(_colorA).lerp(_colorB, drugProgress);
        gateMat.emissive.copy(_colorA).lerp(_colorB, drugProgress);

        const mol = hctMolecules[idx];
        _vecA.set(ch.group.position.x + (idx === 0 ? -0.45 : 0.45), 1.65, 1.25);
        _vecB.set(ch.group.position.x, ch.group.position.y + 0.25, ch.group.position.z + 0.06);
        mol.position.lerpVectors(_vecA, _vecB, drugProgress);
        mol.rotation.y = elapsed * 0.9 + idx;
      });

      // Solutes (Na+ & H2O):
      // Before drug: pulled downward through cotransporter into bloodstream
      // After drug: blocked from re-entering blood -> swept cleanly rightwards along urine tubule!
      solutes.forEach((s) => {
        const t = (elapsed * 0.42 + s.phase) % 1;
        const gateX = cotransporters[s.gateIdx].group.position.x;
        if (drugProgress < 0.5) {
          // Reabsorbed down into blood capillary
          const x = THREE.MathUtils.lerp(gateX - 0.85, gateX, Math.min(1, t * 2));
          const y = THREE.MathUtils.lerp(0.55, -0.78, Math.max(0, (t - 0.3) / 0.7));
          s.mesh.position.set(x, y, 0.18);
        } else {
          // Excreted forward along renal tubule toward urine output (+X)
          const x = THREE.MathUtils.lerp(-2.35, 2.55, t);
          const y = 0.55 + Math.sin(t * 9 + s.phase * 6) * 0.16;
          s.mesh.position.set(x, y, Math.cos(t * 7 + s.phase * 4) * 0.22);
        }
      });

      rbcs.forEach((r, idx) => {
        const x = ((r.offset * 4.8 + elapsed * 1.15) % 4.8) - 2.4;
        r.mesh.position.set(
          x,
          -0.82 + ((idx % 2) - 0.5) * 0.18 * capScale,
          ((idx % 3) - 1) * 0.12
        );
        r.mesh.rotation.x = elapsed + idx;
      });
    },
  };
}

// =====================================================================
// ARCHETYPE 7: Fixed-Dose Combination (Amlodipine + Valsartan FDC)
// =====================================================================
function buildFdcDualScene(
  config: MedicationMechanism3DConfig,
  maxAnisotropy: number
): MechanismSceneController {
  const root = new THREE.Group();
  addStudioFloor(root, -1.65, maxAnisotropy);

  const vesselGroup = createArterialVesselGroup(5.6, 0.98);
  vesselGroup.position.y = -0.15;
  root.add(vesselGroup);

  // Left site: L-type Ca2+ Channel (CCB Amlodipine target)
  const caChannel = createIonChannelGroup(0x3b82f6, 0x8da5d1, 0xe59d38);
  caChannel.group.position.set(-1.35, -1.05, 0.34);
  caChannel.group.rotation.x = 0.32;
  root.add(caChannel.group);

  // Right site: AT1 Receptor (ARB Valsartan target)
  const at1Receptor = createReceptorGroup(0x5c6b8a, 0x8da5d1);
  at1Receptor.position.set(1.35, -1.05, 0.34);
  at1Receptor.rotation.x = 0.32;
  root.add(at1Receptor);

  // Dual-layer FDC Tablet hovering above, splitting its 2 agents cleanly
  const fdcTabletGroup = new THREE.Group();
  fdcTabletGroup.position.set(0, 1.55, 0.3);

  const ccbLayer = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 0.42, 6, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x3b82f6, roughness: 0.25, clearcoat: 0.8 })
  );
  ccbLayer.rotation.z = Math.PI / 2;
  ccbLayer.position.x = -0.22;
  ccbLayer.castShadow = true;
  fdcTabletGroup.add(ccbLayer);

  const arbLayer = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.28, 0.42, 6, 16),
    new THREE.MeshPhysicalMaterial({ color: 0x2e7d67, roughness: 0.25, clearcoat: 0.8 })
  );
  arbLayer.rotation.z = Math.PI / 2;
  arbLayer.position.x = 0.22;
  arbLayer.castShadow = true;
  fdcTabletGroup.add(arbLayer);
  root.add(fdcTabletGroup);

  // Two active drug molecules (blue Amlodipine -> Ca2+ channel; emerald Valsartan -> AT1 receptor)
  const ccbMol = createDrugMoleculeGroup(0x3b82f6, 0x8da5d1, 0.98);
  const arbMol = createDrugMoleculeGroup(config.secondaryColor, 0xe7e2de, 0.98);
  root.add(ccbMol);
  root.add(arbMol);

  // Ca2+ & Angiotensin II antagonist targets
  const stressorMat = new THREE.MeshStandardMaterial({
    color: 0xe59d38,
    emissive: 0xd97706,
    emissiveIntensity: 0.3,
    roughness: 0.25,
  });
  const stressors = Array.from({ length: 8 }, (_, i) => {
    const isLeft = i < 4;
    const m = new THREE.Mesh(
      isLeft ? new THREE.SphereGeometry(0.085, 12, 12) : new THREE.DodecahedronGeometry(0.1, 0),
      stressorMat
    );
    root.add(m);
    return { mesh: m, isLeft, phase: i * 0.6 };
  });

  const rbcGeo = createErythrocyteGeometry();
  const rbcMat = new THREE.MeshStandardMaterial({ color: 0xc83e4b, roughness: 0.35 });
  const rbcs = Array.from({ length: 10 }, (_, i) => {
    const m = new THREE.Mesh(rbcGeo, rbcMat);
    root.add(m);
    return { mesh: m, offset: i / 10, lane: (i % 3) - 1 };
  });

  return {
    root,
    defaultCameraPos: new THREE.Vector3(0.25, 1.45, 6.0),
    defaultTarget: new THREE.Vector3(0, 0.15, 0),
    update(elapsed, _delta, drugProgress) {
      const lumenScale = THREE.MathUtils.lerp(0.64, 1.15, drugProgress);
      const pulse = 1 + Math.sin(elapsed * 4) * THREE.MathUtils.lerp(0.04, 0.016, drugProgress);
      vesselGroup.scale.set(1, lumenScale * pulse, lumenScale * pulse);

      fdcTabletGroup.rotation.y = Math.sin(elapsed * 0.7) * 0.35;
      fdcTabletGroup.position.y = 1.62 + Math.sin(elapsed * 1.4) * 0.06;

      // Update channel & receptor Y along vessel wall
      caChannel.group.position.y = -0.15 - 0.9 * lumenScale * pulse;
      caChannel.group.position.z = 0.34 * lumenScale * pulse;
      at1Receptor.position.y = -0.15 - 0.88 * lumenScale * pulse;
      at1Receptor.position.z = 0.34 * lumenScale * pulse;

      const gateMat = caChannel.gateRing.material as THREE.MeshStandardMaterial;
      _colorA.setHex(0xe59d38);
      _colorB.setHex(0x3b82f6);
      gateMat.color.copy(_colorA).lerp(_colorB, drugProgress);
      gateMat.emissive.copy(_colorA).lerp(_colorB, drugProgress);

      // Glide both agents from FDC tablet to their two separate receptor/channel targets
      _vecA.set(-0.55, 1.25, 0.5);
      _vecB.set(caChannel.group.position.x, caChannel.group.position.y + 0.25, caChannel.group.position.z + 0.08);
      ccbMol.position.lerpVectors(_vecA, _vecB, drugProgress);
      ccbMol.rotation.y = elapsed;

      _vecA.set(0.55, 1.25, 0.5);
      _vecB.set(at1Receptor.position.x, at1Receptor.position.y + 0.44, at1Receptor.position.z + 0.12);
      arbMol.position.lerpVectors(_vecA, _vecB, drugProgress);
      arbMol.rotation.y = -elapsed;

      // Stressors enter/bind before drug, bounce away symmetrically once dual blockade engages
      stressors.forEach((st) => {
        const anchor = st.isLeft ? caChannel.group.position : at1Receptor.position;
        const cycle = (elapsed * 0.62 + st.phase) % 1;
        if (drugProgress < 0.5) {
          st.mesh.position.set(
            anchor.x + Math.sin(cycle * 5) * 0.08,
            anchor.y + THREE.MathUtils.lerp(0.85, st.isLeft ? -0.25 : 0.42, cycle),
            anchor.z + 0.14
          );
        } else {
          const bounce = Math.sin(cycle * Math.PI);
          st.mesh.position.set(
            anchor.x + Math.cos(st.phase * 3) * 0.28,
            anchor.y + 0.55 + bounce * 0.52,
            anchor.z + 0.3 + bounce * 0.28
          );
        }
      });

      const flowSpeed = THREE.MathUtils.lerp(1.55, 0.92, drugProgress);
      rbcs.forEach((r, idx) => {
        const x = (((r.offset * 5.2 + elapsed * flowSpeed) % 5.2) - 2.6);
        r.mesh.position.set(
          x,
          -0.15 + r.lane * 0.24 * lumenScale,
          Math.cos(idx * 1.4) * 0.2 * lumenScale
        );
        r.mesh.rotation.x = elapsed + idx;
      });
    },
  };
}

export function buildMechanismScene(
  config: MedicationMechanism3DConfig,
  maxAnisotropy: number
): MechanismSceneController {
  switch (config.archetype) {
    case 'ccb-oros-osmotic':
      return buildCcbScene(config, true, maxAnisotropy);
    case 'ccb-calcium-channel':
      return buildCcbScene(config, false, maxAnisotropy);
    case 'ace-enzyme-inhibitor':
      return buildAceInhibitorScene(config, maxAnisotropy);
    case 'arb-at1-receptor':
      return buildArbScene(config, maxAnisotropy);
    case 'beta-blocker-heart':
      return buildBetaBlockerScene(config, maxAnisotropy);
    case 'diuretic-renal-tubule':
      return buildDiureticScene(config, maxAnisotropy);
    case 'fdc-dual-synergy':
      return buildFdcDualScene(config, maxAnisotropy);
  }
}
