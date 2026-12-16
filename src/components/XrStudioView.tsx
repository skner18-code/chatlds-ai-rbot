import {useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {Play, Rocket, RotateCw, Square} from 'lucide-react';
import {BarVideoBackdrop} from './BarVideoBackdrop.tsx';
import {AiFlameStarLogo, StarSparkle} from './BrandLogos.tsx';
import {CHATLD_MATRIX_IMAGE_URL} from '../data/mediaAssets.ts';
import {
  GENIE_WORLD_PRESETS,
  type GenieStatusSnapshot,
  GenieWorldClient,
} from '../genieClient.ts';
import {
  type AbiName,
  PIPELINE_STAGES,
  type PipelineStageId,
  type TdlibBuildConfig,
  getSelectedAbis,
} from '../tdlibConfig.ts';

interface XrStudioViewProps {
  config: TdlibBuildConfig;
}

function detectSoftwareGl(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (!dbg) return false;
    const rendererStr = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software/i.test(rendererStr);
  } catch {
    return true;
  }
}

export function XrStudioView({config}: XrStudioViewProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const genieRef = useRef<GenieWorldClient | null>(null);
  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const simulatingRef = useRef(false);
  const simProgressRef = useRef(0);
  const configRef = useRef(config);
  configRef.current = config;

  const [selectedStage, setSelectedStage] = useState<PipelineStageId>('tdlib');
  const [simStatus, setSimStatus] = useState('Listo para simular pipeline 3D.');
  const [presetIdx, setPresetIdx] = useState(0);
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [genieSnapshot, setGenieSnapshot] = useState<GenieStatusSnapshot>({
    state: 'idle',
    remainingSeconds: 120,
    message: 'En espera — Lanza Genie 4 para abrir portal WebRTC',
  });

  useEffect(() => {
    const client = new GenieWorldClient((snap) => {
      setGenieSnapshot(snap);
      if (
        snap.state === 'live' &&
        videoPreviewRef.current &&
        client.videoElement.srcObject &&
        videoPreviewRef.current.srcObject !== client.videoElement.srcObject
      ) {
        videoPreviewRef.current.srcObject = client.videoElement.srcObject;
        void videoPreviewRef.current.play().catch(() => {});
      }
    });
    genieRef.current = client;
    return () => {
      client.dispose();
      genieRef.current = null;
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const width = Math.max(320, container.clientWidth);
    const height = Math.max(260, container.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b111e);
    scene.fog = new THREE.Fog(0x0b111e, 5.5, 13);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 40);
    camera.position.set(0, 1.55, 3.3);
    camera.lookAt(0, 0.55, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0f172a, 1.8);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff4e6, 2.2);
    key.position.set(2.5, 4, 2.2);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0x2aabee, 1.3);
    rim.position.set(-2.5, 2.2, -2);
    scene.add(rim);

    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T) => {
      geometries.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T) => {
      materials.push(m);
      return m;
    };

    // Floor disc + grid ring
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x111827, roughness: 0.78, metalness: 0.15})
    );
    const floor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(3.2, 3.4, 0.08, 36)), floorMat);
    floor.position.y = -0.04;
    scene.add(floor);

    const stationGroups = new Map<PipelineStageId, THREE.Group>();
    const stationRings = new Map<PipelineStageId, THREE.Mesh>();
    const abiBlades = new Map<AbiName, THREE.Mesh>();
    const stageOrder: PipelineStageId[] = ['env', 'sdk', 'openssl', 'tdlib', 'artifacts'];
    const stageColors: Record<PipelineStageId, number> = {
      env: 0x38bdf8,
      sdk: 0x34d399,
      openssl: 0xf59e0b,
      tdlib: 0x2aabee,
      artifacts: 0xec4899,
    };

    const baseGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.27, 0.08, 24));
    const ringGeo = trackGeo(new THREE.TorusGeometry(0.245, 0.014, 10, 28));
    const shadowGeo = trackGeo(new THREE.CircleGeometry(0.32, 24));
    const shadowMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x020617,
        transparent: true,
        opacity: 0.48,
        depthWrite: false,
      })
    );
    const darkMetal = trackMat(
      new THREE.MeshStandardMaterial({color: 0x334155, metalness: 0.55, roughness: 0.3})
    );

    stageOrder.forEach((id, idx) => {
      const x = (idx - 2) * 0.95;
      const z = Math.abs(idx - 2) * 0.18;
      const group = new THREE.Group();
      group.position.set(x, 0, z);

      const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = 0.006;
      group.add(shadowDisc);

      const plinth = new THREE.Mesh(baseGeo, darkMetal);
      plinth.position.y = 0.04;
      group.add(plinth);

      const ringMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: stageColors[id],
          emissive: stageColors[id],
          emissiveIntensity: id === 'tdlib' ? 0.9 : 0.3,
          roughness: 0.25,
          metalness: 0.4,
        })
      );
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.082;
      group.add(ring);
      stationRings.set(id, ring);

      const core = new THREE.Group();
      core.position.y = 0.21;
      const accentMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: stageColors[id],
          emissive: stageColors[id],
          emissiveIntensity: 0.3,
          roughness: 0.22,
          metalness: 0.35,
        })
      );

      if (id === 'tdlib') {
        const stator = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 8)),
          darkMetal
        );
        core.add(stator);
        const abis: AbiName[] = ['arm64-v8a', 'armeabi-v7a', 'x86', 'x86_64'];
        const bladeGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.16, 0.03));
        abis.forEach((abi, aIdx) => {
          const ang = (aIdx / 4) * Math.PI * 2 + Math.PI / 4;
          const bMat = trackMat(
            new THREE.MeshStandardMaterial({
              color: 0x2aabee,
              emissive: 0x2aabee,
              emissiveIntensity: 0.4,
              roughness: 0.25,
            })
          );
          const blade = new THREE.Mesh(bladeGeo, bMat);
          blade.position.set(Math.cos(ang) * 0.16, 0, Math.sin(ang) * 0.16);
          blade.rotation.y = -ang;
          core.add(blade);
          abiBlades.set(abi, blade);
        });
      } else if (id === 'openssl') {
        const pillar = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.05, 0.08, 0.14, 12)),
          darkMetal
        );
        pillar.position.y = -0.06;
        const knot = new THREE.Mesh(
          trackGeo(new THREE.TorusKnotGeometry(0.095, 0.026, 48, 8)),
          accentMat
        );
        knot.position.y = 0.08;
        const gimbal = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.16, 0.014, 10, 24)),
          darkMetal
        );
        gimbal.position.y = 0.08;
        core.add(pillar, knot, gimbal);
      } else {
        const body = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.11, 0.14, 0.22, 12)),
          darkMetal
        );
        const cap = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.08, 0)), accentMat);
        cap.position.y = 0.17;
        core.add(body, cap);
      }

      group.add(core);
      stationGroups.set(id, core);
      scene.add(group);
    });

    // Conduit tubes
    const conduitMat = trackMat(
      new THREE.MeshStandardMaterial({color: 0x475569, roughness: 0.4, metalness: 0.5})
    );
    for (let i = 0; i < 4; i++) {
      const xA = (i - 2) * 0.95;
      const zA = Math.abs(i - 2) * 0.18;
      const xB = (i - 1) * 0.95;
      const zB = Math.abs(i - 1) * 0.18;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(xA, 0.18, zA),
        new THREE.Vector3((xA + xB) / 2, 0.29, (zA + zB) / 2),
        new THREE.Vector3(xB, 0.18, zB),
      ]);
      const tube = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 14, 0.014, 8, false)), conduitMat);
      scene.add(tube);
    }

    let rafId = 0;
    let disposed = false;
    let lastTime = performance.now();

    const syncConfigVisuals = () => {
      const selected = getSelectedAbis(configRef.current);
      for (const [abi, blade] of abiBlades.entries()) {
        const active = selected.includes(abi);
        blade.scale.setScalar(active ? 1 : 0.45);
      }
    };

    const drawFrame = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;

      syncConfigVisuals();

      if (simulatingRef.current) {
        simProgressRef.current += dt / 4.5;
        const idx = Math.min(4, Math.floor(simProgressRef.current * 5));
        const activeId = stageOrder[idx];
        for (const [id, ring] of stationRings.entries()) {
          const mat = ring.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = id === activeId ? 1.15 : 0.25;
        }
        if (simProgressRef.current >= 1) {
          simulatingRef.current = false;
          simProgressRef.current = 1;
          setSelectedStage('artifacts');
          setSimStatus('Simulación completada: tdlib/tdlib.zip y tdlib-debug.zip listos.');
        }
      }

      for (const core of stationGroups.values()) {
        core.rotation.y += dt * (simulatingRef.current ? 1.7 : 0.45);
      }

      renderer.render(scene, camera);
      if (!isSoftwareGl) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    // Render initial frame immediately (and run interval-paced loop on software WebGL)
    syncConfigVisuals();
    renderer.render(scene, camera);

    let swTimer: number | null = null;
    if (isSoftwareGl) {
      swTimer = window.setInterval(() => {
        if (!disposed) drawFrame(performance.now());
      }, 120);
    } else {
      rafId = requestAnimationFrame(drawFrame);
    }

    const handleResize = () => {
      if (!container || disposed) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(260, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      window.removeEventListener('resize', handleResize);
      if (rafId) cancelAnimationFrame(rafId);
      if (swTimer !== null) clearInterval(swTimer);
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const currentStage =
    PIPELINE_STAGES.find((s) => s.id === selectedStage) ?? PIPELINE_STAGES[3];
  const currentPreset = GENIE_WORLD_PRESETS[presetIdx];

  return (
    <main className="flex-1 min-h-0 overflow-y-auto bg-transparent p-4 lg:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="telemetry-bar rounded-xl px-4 py-4 border border-cyan-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <BarVideoBackdrop opacityClass="opacity-35" />

          <div className="relative z-10 flex items-center gap-3.5 min-w-0">
            <img
              src={CHATLD_MATRIX_IMAGE_URL}
              alt="ChaTLD XR Matrix"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-lg border border-cyan-400/70 shadow-[0_0_14px_rgba(0,229,255,0.3)] object-contain bg-[#040911] shrink-0"
            />
            <div className="space-y-1 min-w-0">
              <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <span>Estudio XR 3D y Portal Genie 4</span>
                <StarSparkle size={14} color="#67E8F9" />
              </h1>
              <p className="text-sm text-slate-200">
                Visualizador espacial de las 5 estaciones de compilación TDLib Android y stream WebRTC Genie 4.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              simulatingRef.current = true;
              simProgressRef.current = 0;
              setSimStatus('Simulando flujo de compilación TDLib en 3D...');
            }}
            className="telemetry-btn-primary relative z-10 min-h-[40px] px-4 py-2 rounded-md text-xs font-mono font-semibold flex items-center gap-2 whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4" aria-hidden="true" />
            <span>Simular pipeline 3D</span>
            <StarSparkle size={11} color="#03101B" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Three.js Canvas */}
          <div className="telemetry-card lg:col-span-8 bg-[#0A1322]/86 rounded-xl overflow-hidden">
            {webglUnavailable ? (
              <div
                data-testid="xr-pipeline-fallback"
                className="w-full h-[360px] sm:h-[420px] bg-[#0B111E] flex flex-col items-center justify-center p-6 text-center gap-3"
              >
                <p className="font-display text-base font-semibold text-[#00E5FF]">
                  Vista espacial 3D en modo compatibilidad
                </p>
                <p className="text-xs text-slate-300 max-w-md">
                  Tu navegador actual no expuso un contexto WebGL activo. Puedes seguir inspeccionando las 5 etapas del pipeline TDLib y el portal Genie 4.
                </p>
              </div>
            ) : (
              <div
                ref={mountRef}
                data-testid="xr-pipeline-canvas"
                className="w-full h-[360px] sm:h-[420px] bg-[#0B111E]"
              />
            )}
            <div className="p-4 border-t border-cyan-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-white">
                  {currentStage.title} · <code className="font-mono text-sky-300">{currentStage.script}</code>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{simStatus}</p>
              </div>
              <div className="flex items-center gap-1.5 flex-wrap">
                {PIPELINE_STAGES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setSelectedStage(st.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-mono ${
                      selectedStage === st.id
                        ? 'telemetry-btn-primary font-semibold'
                        : 'telemetry-btn'
                    }`}
                  >
                    {st.id}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Genie 4 World Portal */}
          <aside className="telemetry-card lg:col-span-4 bg-[#0A1322]/86 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
                <AiFlameStarLogo size={20} />
                <span>Portal Genie 4 WebRTC</span>
                <StarSparkle size={11} color="#FDE047" />
              </h2>
              <span className="font-mono text-xs text-cyan-300 tabular-nums">
                {genieSnapshot.remainingSeconds}s
              </span>
            </div>

            <div>
              <label htmlFor="genie-preset-select" className="block text-xs font-medium text-slate-300 mb-1">
                Escenario interactivo
              </label>
              <select
                id="genie-preset-select"
                value={presetIdx}
                onChange={(e) => setPresetIdx(Number(e.target.value))}
                className="w-full h-10 px-3 rounded-lg bg-[#050C17] border border-cyan-500/35 text-sm text-white focus:outline-none focus:border-cyan-300"
              >
                {GENIE_WORLD_PRESETS.map((preset, idx) => (
                  <option key={preset.id} value={idx}>
                    {preset.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={genieSnapshot.state === 'connecting'}
              onClick={() => {
                const client = genieRef.current;
                if (!client) return;
                if (genieSnapshot.state === 'live' || genieSnapshot.state === 'connecting') {
                  void client.stop();
                } else {
                  void client.start(currentPreset.prompt);
                }
              }}
              className="telemetry-btn-primary w-full min-h-[42px] px-4 py-2 rounded-md disabled:opacity-60 text-sm font-mono font-semibold flex items-center justify-center gap-2"
            >
              {genieSnapshot.state === 'live' ? (
                <>
                  <Square className="w-4 h-4" aria-hidden="true" />
                  <span>Detener Genie 4</span>
                </>
              ) : genieSnapshot.state === 'connecting' ? (
                <>
                  <RotateCw className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Conectando WebRTC...</span>
                </>
              ) : (
                <>
                  <Rocket className="w-4 h-4" aria-hidden="true" />
                  <span>Lanzar Genie 4</span>
                  <StarSparkle size={11} color="#03101B" />
                </>
              )}
            </button>

            <p className="text-xs text-slate-300 leading-relaxed">{genieSnapshot.message}</p>

            {genieSnapshot.state === 'live' && (
              <video
                ref={videoPreviewRef}
                playsInline
                autoPlay
                muted
                className="w-full aspect-video rounded-lg bg-black border border-slate-800 object-cover"
              />
            )}

            <div className="space-y-2 border-t border-slate-800 pt-3">
              <div className="text-xs font-medium text-slate-400">
                Dirección de escena (E / Q / R / Espacio)
              </div>
              <div className="grid grid-cols-1 gap-2">
                {currentPreset.steerActions.map((act) => (
                  <button
                    key={act.keyHint}
                    type="button"
                    disabled={genieSnapshot.state !== 'live'}
                    onClick={() => void genieRef.current?.steerWorld(act.steerPrompt)}
                    className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0B111E] border border-slate-800 hover:border-slate-700 disabled:opacity-45 text-xs text-slate-200 text-left whitespace-nowrap"
                  >
                    [{act.keyHint}] {act.label}
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
