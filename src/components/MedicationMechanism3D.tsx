import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { MedicationMonograph } from '../types';
import {
  resolveMedicationMechanism3D,
  type MedicationMechanism3DConfig,
} from '../data/medicationMechanism3d';
import { buildMechanismScene } from './mechanism3d/sceneBuilders';

interface MedicationMechanism3DProps {
  medication: Pick<MedicationMonograph, 'id' | 'name' | 'genericName' | 'category'>;
}

type SimulationMode = 'before' | 'after';

function detectSoftwareWebGL(): { supported: boolean; isSoftwareGl: boolean } {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl =
      probeCanvas.getContext('webgl2') ||
      (probeCanvas.getContext('webgl') as WebGLRenderingContext | null);
    if (!gl) {
      return { supported: false, isSoftwareGl: true };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    const isSoftware = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return { supported: true, isSoftwareGl: isSoftware };
  } catch {
    return { supported: false, isSoftwareGl: true };
  }
}

function disposeObjectTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      mats.forEach((mat) => {
        if (!mat) return;
        const stdMat = mat as THREE.MeshStandardMaterial;
        stdMat.map?.dispose();
        stdMat.normalMap?.dispose();
        stdMat.roughnessMap?.dispose();
        stdMat.emissiveMap?.dispose();
        mat.dispose();
      });
    }
  });
}

const MechanismFallbackVisual: React.FC<{
  config: MedicationMechanism3DConfig;
  mode: SimulationMode;
}> = ({ config, mode }) => {
  const isActive = mode === 'after';
  const lumenHeight = isActive ? 88 : 50;
  const lumenY = 100 - lumenHeight / 2;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 bg-[#EFF3FA] dark:bg-[#0D1524]">
      <svg
        viewBox="0 0 360 200"
        className="w-full max-w-[360px] h-auto"
        role="img"
        aria-label={`Diagram mekanisme ${config.drugName} (${isActive ? 'Obat Bekerja' : 'Sebelum Obat'})`}
      >
        <rect x="24" y={lumenY - 14} width="312" height={lumenHeight + 28} rx="18" fill="#A44A55" />
        <rect x="24" y={lumenY} width="312" height={lumenHeight} rx="12" fill="#E899A1" opacity="0.55" />
        {[72, 136, 200, 268].map((cx, i) => (
          <ellipse
            key={cx}
            cx={cx}
            cy={100 + (i % 2 === 0 ? -7 : 8)}
            rx="16"
            ry="7"
            fill="#C83E4B"
          />
        ))}
        <rect x="115" y={lumenY + lumenHeight - 4} width="36" height="22" rx="6" fill="#5C6B8A" />
        <rect x="210" y={lumenY + lumenHeight - 4} width="36" height="22" rx="6" fill="#5C6B8A" />
        {isActive && (
          <>
            <circle cx="133" cy={lumenY + lumenHeight - 6} r="10" fill="#2E7D67" />
            <circle cx="228" cy={lumenY + lumenHeight - 6} r="10" fill="#2E7D67" />
          </>
        )}
        <circle cx={isActive ? 133 : 133} cy={isActive ? lumenY + lumenHeight - 28 : 102} r="6" fill="#E59D38" />
        <circle cx={isActive ? 228 : 228} cy={isActive ? lumenY + lumenHeight - 26 : 104} r="6" fill="#E59D38" />
      </svg>
      <p className="text-xs font-medium text-[#5C6B8A] dark:text-[#8DA5D1] mt-2 text-center">
        Mode diagram 2D aktif (dukungan WebGL perangkat terbatas)
      </p>
    </div>
  );
};

export const MedicationMechanism3D: React.FC<MedicationMechanism3DProps> = ({
  medication,
}) => {
  const config = useMemo(
    () =>
      resolveMedicationMechanism3D({
        id: medication.id,
        name: medication.name,
        genericName: medication.genericName,
        category: medication.category,
      }),
    [medication.id, medication.name, medication.genericName, medication.category]
  );

  const [mode, setMode] = useState<SimulationMode>('after');
  const [isPlaying, setIsPlaying] = useState<boolean>(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
    return true;
  });
  const [autoRotate, setAutoRotate] = useState<boolean>(false);
  const [dockExpanded, setDockExpanded] = useState<boolean>(true);
  const [webglFailed, setWebglFailed] = useState<boolean>(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<SimulationMode>(mode);
  const isPlayingRef = useRef<boolean>(isPlaying);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const resetSignalRef = useRef<number>(0);

  // Sync UI state refs without re-creating the WebGL context
  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  // Reset phase to active drug demonstration whenever switching medication
  useEffect(() => {
    setMode('after');
    modeRef.current = 'after';
  }, [medication.id]);

  // Mount & manage WebGL scene per medication
  useEffect(() => {
    const mountEl = canvasMountRef.current;
    if (!mountEl) return;

    const probe = detectSoftwareWebGL();
    if (!probe.supported) {
      setWebglFailed(true);
      return;
    }

    setWebglFailed(false);
    const isSoftwareGl = probe.isSoftwareGl;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const isDarkTheme = () =>
      document.documentElement.classList.contains('dark');
    const getStudioBgHex = () => (isDarkTheme() ? 0x0d1524 : 0xeff3fa);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(mountEl.clientWidth, 320);
    const height = Math.max(mountEl.clientHeight, 260);
    renderer.setSize(width, height);
    renderer.domElement.className = 'block w-full h-full';
    renderer.domElement.setAttribute(
      'aria-label',
      `Visual cara kerja obat ${config.drugName}`
    );

    mountEl.innerHTML = '';
    mountEl.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const initialBgHex = getStudioBgHex();
    scene.background = new THREE.Color(initialBgHex);
    scene.fog = new THREE.FogExp2(initialBgHex, 0.042);

    // Mandatory studio environment reflection (RoomEnvironment via PMREMGenerator)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // 3-point warm/cool studio lighting rig (identical intensities across GPU & software GL)
    const hemiLight = new THREE.HemisphereLight(0xdce8fa, 0x3b4459, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e8, 1.45);
    keyLight.position.set(4.5, 6.2, 4.8);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 22;
    const d = 4.5;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x8da5d1, 0.72);
    rimLight.position.set(-4.5, 3.2, -4.5);
    scene.add(rimLight);

    // Build clinical mechanism scene for this drug
    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();
    const controller = buildMechanismScene(config, maxAnisotropy);
    scene.add(controller.root);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);
    camera.position.copy(controller.defaultCameraPos);
    camera.lookAt(controller.defaultTarget);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(controller.defaultTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 9.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI * 0.62;
    controls.update();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Track theme switching cleanly
    const themeObserver = new MutationObserver(() => {
      const nextBg = getStudioBgHex();
      if (scene.background instanceof THREE.Color) {
        scene.background.setHex(nextBg);
      }
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(nextBg);
      }
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(Math.round(entry.contentRect.width), 280);
        const h = Math.max(Math.round(entry.contentRect.height), 240);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(mountEl);

    let lastSeenReset = resetSignalRef.current;
    let isResettingCam = false;
    controls.addEventListener('start', () => {
      isResettingCam = false;
    });

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let simElapsed = 0;
    let drugProgress = modeRef.current === 'after' ? 1 : 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;

      const now = performance.now();
      const rawDelta = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;

      const targetProgress = modeRef.current === 'after' ? 1 : 0;
      drugProgress = THREE.MathUtils.damp(
        drugProgress,
        targetProgress,
        4.2,
        Math.max(rawDelta, 0.016)
      );

      if (isPlayingRef.current) {
        simElapsed += rawDelta;
      }

      if (resetSignalRef.current !== lastSeenReset) {
        lastSeenReset = resetSignalRef.current;
        isResettingCam = true;
      }

      if (isResettingCam) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          controller.defaultCameraPos.x,
          5.5,
          Math.max(rawDelta, 0.016)
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          controller.defaultCameraPos.y,
          5.5,
          Math.max(rawDelta, 0.016)
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          controller.defaultCameraPos.z,
          5.5,
          Math.max(rawDelta, 0.016)
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          controller.defaultTarget.x,
          5.5,
          Math.max(rawDelta, 0.016)
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          controller.defaultTarget.y,
          5.5,
          Math.max(rawDelta, 0.016)
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          controller.defaultTarget.z,
          5.5,
          Math.max(rawDelta, 0.016)
        );

        if (
          camera.position.distanceToSquared(controller.defaultCameraPos) <
          0.0025
        ) {
          camera.position.copy(controller.defaultCameraPos);
          controls.target.copy(controller.defaultTarget);
          isResettingCam = false;
        }
      }

      controls.autoRotate = !isSoftwareGl && autoRotateRef.current;
      controls.autoRotateSpeed = 1.4;
      controls.update();

      controller.update(simElapsed, rawDelta, drugProgress);
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    // Start simulation loop
    if (isSoftwareGl) {
      frameId = window.setTimeout(tick, 16);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      themeObserver.disconnect();
      resizeObserver.disconnect();
      controls.dispose();
      disposeObjectTree(scene);
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mountEl) {
        mountEl.removeChild(renderer.domElement);
      }
    };
  }, [config]);

  const activePhase = mode === 'after' ? config.after : config.before;

  return (
    <section
      aria-label={`Visual Cara Kerja ${config.drugName}`}
      className="rounded-3xl bg-[#F5F6F3] dark:bg-[#1E293D]/70 border border-[#2F3A55]/12 dark:border-white/12 p-4 sm:p-6 space-y-4"
    >
      {/* Clean Header Strip */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#5C6B8A] dark:text-[#8DA5D1]">
            <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Cara Kerja Obat</span>
            <span aria-hidden="true">·</span>
            <span>{config.categoryLabel}</span>
          </div>
          <h2 className="text-base sm:text-lg font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
            {config.sceneTitle}
          </h2>
        </div>

        <p className="text-xs text-[#6E6F73] dark:text-[#A6B2C7] flex items-center gap-1.5 shrink-0">
          <Orbit className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1]" aria-hidden="true" />
          <span>Seret untuk memutar tampilan</span>
        </p>
      </div>

      {/* Two-Zone Educational Simulation Layout: Interactive 3D Stage + Companion Clinical Deck */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Zone 1: Unobstructed 3D Interactive Stage with Collapsible Bottom Dock */}
        <div className="xl:col-span-7 relative rounded-2xl overflow-hidden border border-[#2F3A55]/15 dark:border-white/12 bg-[#EFF3FA] dark:bg-[#0D1524] min-h-[330px] sm:min-h-[390px]">
          {webglFailed ? (
            <MechanismFallbackVisual config={config} mode={mode} />
          ) : (
            <div
              ref={canvasMountRef}
              className="w-full h-[330px] sm:h-[390px] cursor-grab active:cursor-grabbing"
            />
          )}

          {/* Minimal Top-Left Anatomical Spec Readout (no backdrop-filter, no pulse dots) */}
          <div className="pointer-events-none absolute top-3 left-3 max-w-[calc(100%-1.5rem)] rounded-xl bg-white/92 dark:bg-[#161E2E]/95 border border-[#2F3A55]/12 dark:border-white/12 px-3 py-1.5 shadow-xs">
            <p className="text-[0.6875rem] font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-tight">
              {config.drugName} — {config.activeAgentLabel}
            </p>
            <p className="text-[0.65625rem] text-[#5C6B8A] dark:text-[#8DA5D1] leading-tight mt-0.5 truncate">
              Target: {config.targetSite}
            </p>
          </div>

          {/* Unified Collapsible Bottom Control Dock (Zero Center Occlusion, no backdrop-blur) */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-1.5rem)] max-w-[540px] flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockExpanded((prev) => !prev)}
              className="mb-1.5 inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white/95 dark:bg-[#161E2E]/95 border border-[#2F3A55]/15 dark:border-white/15 text-[0.6875rem] font-semibold text-[#2F3A55] dark:text-[#EBF0F7] shadow-xs cursor-pointer"
            >
              {dockExpanded ? (
                <>
                  <ChevronDown className="w-3 h-3" aria-hidden="true" />
                  <span>Sembunyikan Kontrol</span>
                </>
              ) : (
                <>
                  <ChevronUp className="w-3 h-3" aria-hidden="true" />
                  <span>Tampilkan Kontrol 3D</span>
                </>
              )}
            </button>

            {dockExpanded && (
              <div className="w-full rounded-2xl bg-white/96 dark:bg-[#161E2E]/96 border border-[#2F3A55]/15 dark:border-white/15 p-2 shadow-md flex flex-wrap items-center justify-between gap-2">
                {/* Phase Comparison Switch */}
                <div
                  role="group"
                  aria-label="Pilih fase simulasi obat"
                  className="inline-flex rounded-xl bg-[#F5F6F3] dark:bg-[#0E1420] p-1 border border-[#2F3A55]/10 dark:border-white/10"
                >
                  <button
                    type="button"
                    onClick={() => setMode('before')}
                    aria-pressed={mode === 'before'}
                    className={`px-2.5 sm:px-3 min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      mode === 'before'
                        ? 'bg-[#2F3A55] text-white dark:bg-[#C26576] dark:text-white'
                        : 'text-[#5C6B8A] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-white'
                    }`}
                  >
                    Sebelum Obat
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('after')}
                    aria-pressed={mode === 'after'}
                    className={`px-2.5 sm:px-3 min-h-[36px] rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      mode === 'after'
                        ? 'bg-[#2E7D67] text-white'
                        : 'text-[#5C6B8A] dark:text-[#A6B2C7] hover:text-[#2F3A55] dark:hover:text-white'
                    }`}
                  >
                    Obat Bekerja
                  </button>
                </div>

                {/* Playback & Camera Controls */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsPlaying((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-2.5 min-h-[36px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#26334B] text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] border border-[#2F3A55]/10 dark:border-white/10 cursor-pointer"
                    aria-label={isPlaying ? 'Jeda animasi 3D' : 'Putar animasi 3D'}
                  >
                    {isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Jeda</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Putar</span>
                      </>
                    )}
                  </button>

                  {!webglFailed && (
                    <>
                      <button
                        type="button"
                        onClick={() => setAutoRotate((prev) => !prev)}
                        aria-pressed={autoRotate}
                        className={`inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-xl text-xs font-semibold border cursor-pointer ${
                          autoRotate
                            ? 'bg-[#2F3A55] text-white border-[#2F3A55] dark:bg-[#8DA5D1] dark:text-[#0E1420]'
                            : 'bg-[#F5F6F3] dark:bg-[#1E293D] text-[#2F3A55] dark:text-[#EBF0F7] border-[#2F3A55]/10 dark:border-white/10'
                        }`}
                        title="Putar kamera otomatis"
                      >
                        <Orbit className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Putar</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          resetSignalRef.current += 1;
                          setAutoRotate(false);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 min-h-[36px] rounded-xl bg-[#F5F6F3] dark:bg-[#1E293D] hover:bg-[#E7E2DE] dark:hover:bg-[#26334B] text-xs font-semibold text-[#2F3A55] dark:text-[#EBF0F7] border border-[#2F3A55]/10 dark:border-white/10 cursor-pointer"
                        title="Kembalikan sudut kamera awal"
                      >
                        <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                        <span className="hidden sm:inline">Reset</span>
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Zone 2: Companion Clinical Mechanism Readout & Legend */}
        <div className="xl:col-span-5 flex flex-col justify-between gap-3.5">
          {/* Active Physiological Phase Card (dual-coded with icon + explicit status label) */}
          <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold">
              {mode === 'after' ? (
                <CheckCircle2
                  className="w-4 h-4 text-[#2E7D67] dark:text-[#57B89A] shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <AlertTriangle
                  className="w-4 h-4 text-[#C84B4B] dark:text-[#E3848E] shrink-0"
                  aria-hidden="true"
                />
              )}
              <span
                className={
                  mode === 'after'
                    ? 'text-[#2E7D67] dark:text-[#57B89A]'
                    : 'text-[#B23B45] dark:text-[#E3848E]'
                }
              >
                {activePhase.statusLabel}
              </span>
            </div>

            <h3 className="text-[0.9375rem] sm:text-base font-bold text-[#2F3A55] dark:text-[#EBF0F7] leading-snug">
              {activePhase.headline}
            </h3>

            <p className="text-xs sm:text-[0.84375rem] text-[#6E6F73] dark:text-[#A6B2C7] leading-relaxed">
              {activePhase.description}
            </p>

            <div className="pt-2 border-t border-[#2F3A55]/10 dark:border-white/10 grid grid-cols-1 gap-1.5 text-xs">
              <div className="flex items-start gap-2">
                <Activity
                  className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="text-[#2F3A55] dark:text-[#DCE6F7]">
                  <strong className="font-semibold">Kondisi Target:</strong>{' '}
                  {activePhase.physiologicalMetric}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck
                  className="w-3.5 h-3.5 text-[#5C6B8A] dark:text-[#8DA5D1] shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span className="text-[#2F3A55] dark:text-[#DCE6F7]">
                  <strong className="font-semibold">Respons Tubuh:</strong>{' '}
                  {activePhase.organResponse}
                </span>
              </div>
            </div>
          </div>

          {/* 3D Component Legend */}
          <div className="rounded-2xl bg-white dark:bg-[#161E2E] border border-[#2F3A55]/12 dark:border-white/12 p-4 space-y-2.5">
            <p className="text-xs font-bold text-[#2F3A55] dark:text-[#EBF0F7]">
              Legenda Komponen 3D
            </p>
            <ul className="space-y-2">
              {config.legend.map((item) => (
                <li key={item.label} className="flex items-start gap-2.5 text-xs">
                  <svg
                    viewBox="0 0 12 12"
                    className="w-3 h-3 shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    <rect
                      x="0.5"
                      y="0.5"
                      width="11"
                      height="11"
                      rx="2.5"
                      fill={item.color}
                      stroke="rgba(15,23,42,0.18)"
                    />
                  </svg>
                  <div className="leading-snug">
                    <span className="font-semibold text-[#2F3A55] dark:text-[#EBF0F7]">
                      {item.label}
                    </span>
                    <span className="text-[#6E6F73] dark:text-[#A6B2C7]">
                      {' '}
                      — {item.role}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {/* Clinical Takeaway */}
          <p className="text-xs text-[#5C6B8A] dark:text-[#9CB3DF] leading-relaxed px-1">
            <strong className="text-[#2F3A55] dark:text-[#EBF0F7]">
              Poin Penting:
            </strong>{' '}
            {config.clinicalTakeaway}
          </p>
        </div>
      </div>
    </section>
  );
};
