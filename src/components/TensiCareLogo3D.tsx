import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { TensiCareEmblem } from './BrandMark';
import {
  buildTensiCareLogo3D,
  type Logo3DFinish,
  type Logo3DLayout,
  type TensiCareLogo3DRig,
} from './logo3d/buildTensiCareLogo3D';

export interface TensiCareLogo3DProps {
  finish?: Logo3DFinish;
  layout?: Logo3DLayout;
  playing?: boolean;
  turntable?: boolean;
  orbitControls?: boolean;
  transparent?: boolean;
  introTrigger?: number;
  className?: string;
  /** Optional debug/export handle exposed on window for deterministic headless recording */
  exportHandle?: boolean;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const TensiCareLogo3D: React.FC<TensiCareLogo3DProps> = ({
  finish = 'titanium',
  layout = 'emblem',
  playing = true,
  turntable = false,
  orbitControls = false,
  transparent = true,
  introTrigger = 0,
  className = '',
  exportHandle = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rigRef = useRef<TensiCareLogo3DRig | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);
  const [webglReady, setWebglReady] = useState(false);

  const propsRef = useRef({ finish, layout, playing, turntable, orbitControls });
  propsRef.current = { finish, layout, playing, turntable, orbitControls };

  const introStartRef = useRef<number | null>(null);
  const prevTriggerRef = useRef(introTrigger);

  useEffect(() => {
    if (introTrigger !== prevTriggerRef.current) {
      prevTriggerRef.current = introTrigger;
      introStartRef.current = performance.now();
    }
  }, [introTrigger]);

  useEffect(() => {
    rigRef.current?.setFinish(finish);
  }, [finish]);

  useEffect(() => {
    rigRef.current?.setLayout(layout);
  }, [layout]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: transparent,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: exportHandle || isSoftwareGl || !orbitControls,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl && !transparent;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    if (!transparent) {
      renderer.setClearColor(0x161f33, 1);
    } else {
      renderer.setClearColor(0x000000, 0);
    }

    const width = Math.max(container.clientWidth, 64);
    const height = Math.max(container.clientHeight, 64);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    if (!transparent) {
      scene.background = new THREE.Color(0x161f33);
      scene.fog = new THREE.FogExp2(0x161f33, 0.032);
    }

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    const isLockup = propsRef.current.layout === 'lockup';
    camera.position.set(
      0,
      orbitControls && isLockup ? 0.25 : 0.05,
      isLockup ? (orbitControls ? 14.2 : 12.2) : 10.2
    );

    // Mandatory studio environment map for realistic PBR metal & clearcoat highlights
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Balanced warm/cool 3-point studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdce8ff, 0x1c2740, 0.92);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.45);
    keyLight.position.set(5.5, 6.5, 7.5);
    if (renderer.shadowMap.enabled) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 26;
      const d = 5.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x9bbcff, 1.15);
    fillLight.position.set(-6, 1.5, 4.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xcfe2ff, 2.1);
    rimLight.position.set(-1.5, 4.8, -7);
    scene.add(rimLight);

    const rig = buildTensiCareLogo3D(propsRef.current.finish, propsRef.current.layout);
    rigRef.current = rig;
    scene.add(rig.root);

    let controls: OrbitControls | null = null;
    if (orbitControls) {
      controls = new OrbitControls(camera, renderer.domElement);
      controls.enablePan = false;
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.06;
      controls.minDistance = 5.8;
      controls.maxDistance = 19;
      controls.target.set(0, isLockup ? -0.95 : -0.1, 0);
      controls.update();
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Subtle pointer tilt for non-orbit hero crest
    const pointerTarget = { x: 0, y: 0 };
    const pointerCurrent = { x: 0, y: 0 };
    const onPointerMove = (e: PointerEvent) => {
      if (orbitControls) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1);
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1);
    };
    const onPointerLeave = () => {
      pointerTarget.x = 0;
      pointerTarget.y = 0;
    };
    container.addEventListener('pointermove', onPointerMove, { passive: true });
    container.addEventListener('pointerleave', onPointerLeave, { passive: true });

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 60);
      const h = Math.max(Math.floor(entry.contentRect.height), 60);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    // Optional deterministic export hook for rendering MP4 video
    if (exportHandle) {
      (window as unknown as Record<string, unknown>).__tensicareLogo3D = {
        renderFrame: (timeSec: number, introProgress: number, layoutMode?: Logo3DLayout, finishMode?: Logo3DFinish) => {
          if (layoutMode) rig.setLayout(layoutMode);
          if (finishMode) rig.setFinish(finishMode);
          const targetZ = (layoutMode ?? propsRef.current.layout) === 'lockup' ? 9.8 : 10.2;
          camera.position.set(Math.sin(timeSec * 0.45) * 0.7, 0.18 + Math.sin(timeSec * 0.35) * 0.2, targetZ);
          camera.lookAt(0, (layoutMode ?? propsRef.current.layout) === 'lockup' ? -0.35 : 0.05, 0);
          rig.update(timeSec, {
            playing: true,
            turntable: true,
            introProgress,
            reducedMotion: false,
          });
          renderer.render(scene, camera);
        },
        getCanvasDataUrl: () => {
          return renderer.domElement.toDataURL('image/png');
        },
      };
    }

    let disposed = false;
    let frameId = 0;
    const startTime = performance.now();
    let lastTime = startTime;
    let elapsedAnim = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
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

    let markedReady = false;
    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      const { playing: isPlaying, turntable: isTurntable, layout: curLayout } = propsRef.current;
      if (isPlaying && !prefersReduced) {
        elapsedAnim += dt;
      }

      pointerCurrent.x = THREE.MathUtils.damp(pointerCurrent.x, pointerTarget.x, 5, dt);
      pointerCurrent.y = THREE.MathUtils.damp(pointerCurrent.y, pointerTarget.y, 5, dt);

      // Smoothly adapt camera distance when switching Emblem <-> Lockup
      if (!orbitControls) {
        const targetZ = curLayout === 'lockup' ? 12.2 : 10.2;
        camera.position.z = THREE.MathUtils.damp(camera.position.z, targetZ, 4, dt);
      }

      let introProgress = 1;
      if (introStartRef.current !== null) {
        const sinceIntro = (now - introStartRef.current) / 1000;
        if (sinceIntro < 2.1) {
          introProgress = sinceIntro / 2.1;
        } else {
          introStartRef.current = null;
          introProgress = 1;
        }
      }

      rig.update(elapsedAnim, {
        playing: isPlaying,
        turntable: isTurntable,
        pointerX: pointerCurrent.x,
        pointerY: pointerCurrent.y,
        introProgress,
        reducedMotion: prefersReduced,
      });

      if (controls) {
        controls.update();
      }

      renderer.render(scene, camera);

      if (!markedReady) {
        markedReady = true;
        setWebglReady(true);
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerleave', onPointerLeave);
      resizeObserver.disconnect();
      controls?.dispose();
      rig.dispose();
      envTarget.dispose();
      renderer.dispose();
      rigRef.current = null;
      if (exportHandle) {
        delete (window as unknown as Record<string, unknown>).__tensicareLogo3D;
      }
    };
  }, [orbitControls, transparent, exportHandle]);

  if (webglFailed) {
    return (
      <div className={`flex items-center justify-center ${className}`}>
        <TensiCareEmblem variant="light" size={72} />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full select-none ${orbitControls ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
      aria-label="Logo TensiCare"
    >
      {/* Zero-flash crisp emblem placeholder visible until the first WebGL frame paints */}
      {!webglReady && !orbitControls && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-2">
          <TensiCareEmblem variant="light" size={56} className="w-full h-full opacity-95" />
        </div>
      )}
      <div
        ref={mountRef}
        className={`w-full h-full ${webglReady ? 'opacity-100' : 'opacity-0'}`}
      />
    </div>
  );
};
