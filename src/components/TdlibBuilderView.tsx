import {useState} from 'react';
import {Check, Copy, Cpu, Play, Send} from 'lucide-react';
import {BarVideoBackdrop} from './BarVideoBackdrop.tsx';
import {AiFlameStarLogo, AndroidEnvelopeLogo, StarSparkle} from './BrandLogos.tsx';
import {CHATLD_MATRIX_IMAGE_URL} from '../data/mediaAssets.ts';
import {callNodeMonitorApi} from '../services/nodeMonitorClient.ts';
import {
  type AbiName,
  type OpenSslVersion,
  PIPELINE_STAGES,
  type TdlibBuildConfig,
  type TdlibInterface,
  generateBuildCommands,
  getArtifactSummary,
  getSelectedAbis,
} from '../tdlibConfig.ts';

interface TdlibBuilderViewProps {
  config: TdlibBuildConfig;
  onChangeConfig: (next: TdlibBuildConfig) => void;
  onPublishScriptToChannel: (summary: string, command: string) => void;
}

const INTERFACES: TdlibInterface[] = ['Java', 'JSON', 'JSONJava'];
const SSL_VERSIONS: OpenSslVersion[] = ['1.1.1', '3.0', '3.3'];
const ALL_ABIS: AbiName[] = ['arm64-v8a', 'armeabi-v7a', 'x86', 'x86_64'];

export function TdlibBuilderView({
  config,
  onChangeConfig,
  onPublishScriptToChannel,
}: TdlibBuilderViewProps) {
  const [copied, setCopied] = useState(false);
  const [auditing, setAuditing] = useState(false);
  const [auditResult, setAuditResult] = useState<string | null>(null);
  const [dispatchStatus, setDispatchStatus] = useState<string | null>(null);
  const [selectedStageId, setSelectedStageId] = useState(PIPELINE_STAGES[3].id);

  const command = generateBuildCommands(config);
  const summary = getArtifactSummary(config);
  const selectedAbis = getSelectedAbis(config);
  const activeStage =
    PIPELINE_STAGES.find((s) => s.id === selectedStageId) ?? PIPELINE_STAGES[3];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const handleAiAudit = async () => {
    if (auditing) return;
    setAuditing(true);
    setAuditResult('Analizando configuración TDLib Android con Gemini...');
    try {
      const resp = await fetch('/api/tdlib/analyze', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          command,
          configSummary: `Interface=${config.tdlibInterface}, STL=${config.stl}, OpenSSL=${config.openSslVersion} (shared=${config.sharedOpenSsl}), MinAPI=${config.minApi}, ABIs=${selectedAbis.join(',') || 'all'}, Docker=${config.useDocker}, EstSize=${summary.estimatedMb}MB`,
        }),
      });
      const data = (await resp.json()) as {analysis?: string; error?: string};
      if (!resp.ok || !data.analysis) {
        throw new Error(data.error || 'No se pudo completar la auditoría.');
      }
      setAuditResult(data.analysis);
    } catch (err) {
      setAuditResult(err instanceof Error ? err.message : 'Error al auditar script.');
    } finally {
      setAuditing(false);
    }
  };

  const handleDispatchToCluster = async () => {
    setDispatchStatus('Enviando compilación al Monitor de Nodos (POST /api)...');
    try {
      const targetNode = config.useDocker ? 'docker-ci-runner-04' : 'ndk-arm64-builder-01';
      const resp = await callNodeMonitorApi({
        action: 'dispatch_build',
        nodeId: targetNode,
        tdlibCommand: command,
        abiTarget: selectedAbis.join(' · ') || 'todas las ABIs',
      });
      setDispatchStatus(resp.message);
    } catch (err) {
      setDispatchStatus(err instanceof Error ? err.message : 'Error enviando a POST /api');
    }
  };

  const applyJsonJavaSharedPreset = () => {
    onChangeConfig({
      ...config,
      useDocker: false,
      skipSdk: false,
      skipOpenSsl: false,
      openSslVersion: '1.1.1',
      sharedOpenSsl: true,
      stl: 'c++_shared',
      tdlibInterface: 'JSONJava',
      minApi: 24,
      abis: {
        'arm64-v8a': true,
        'armeabi-v7a': false,
        x86: false,
        x86_64: false,
      },
    });
  };

  const applyJavaStaticPreset = () => {
    onChangeConfig({
      ...config,
      useDocker: false,
      skipSdk: false,
      skipOpenSsl: false,
      openSslVersion: '1.1.1',
      sharedOpenSsl: false,
      stl: 'c++_static',
      tdlibInterface: 'Java',
      minApi: 21,
      abis: {
        'arm64-v8a': true,
        'armeabi-v7a': true,
        x86: false,
        x86_64: true,
      },
    });
  };

  return (
    <main className="flex-1 min-h-0 overflow-y-auto bg-transparent p-4 lg:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Bar with Looping Video */}
        <div className="telemetry-bar rounded-xl px-4 py-4 border border-cyan-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <BarVideoBackdrop opacityClass="opacity-35" />

          <div className="relative z-10 flex items-center gap-3.5 min-w-0">
            <img
              src={CHATLD_MATRIX_IMAGE_URL}
              alt="ChaTLD Matrix Core"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-lg border border-cyan-400/70 shadow-[0_0_14px_rgba(0,229,255,0.3)] object-contain bg-[#040911] shrink-0"
            />
            <div className="space-y-1 min-w-0">
              <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2.5">
                <AndroidEnvelopeLogo size={26} />
                <span>TDLib Android Builder</span>
                <StarSparkle size={14} color="#67E8F9" />
              </h1>
              <p className="text-sm text-slate-200">
                Ejecutar <code className="font-mono text-cyan-300">./check-environment.sh</code> antes de iniciar{' '}
                <code className="font-mono text-cyan-300">./fetch-sdk.sh</code> (android-34 y CMake 3.22.1).
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={applyJsonJavaSharedPreset}
              className={`min-h-[40px] px-3 py-2 rounded-md text-xs font-mono font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                config.tdlibInterface === 'JSONJava' ? 'telemetry-btn-primary font-semibold' : 'telemetry-btn'
              }`}
            >
              <StarSparkle size={11} color={config.tdlibInterface === 'JSONJava' ? '#03101B' : '#39FF14'} />
              <span>Preset JSONJava</span>
            </button>

            <button
              type="button"
              onClick={applyJavaStaticPreset}
              className={`min-h-[40px] px-3 py-2 rounded-md text-xs font-mono font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-all ${
                config.tdlibInterface === 'Java' ? 'telemetry-btn-primary font-semibold' : 'telemetry-btn'
              }`}
            >
              <StarSparkle size={11} color={config.tdlibInterface === 'Java' ? '#03101B' : '#67E8F9'} />
              <span>Preset Java</span>
            </button>

            <button
              type="button"
              onClick={() => void handleDispatchToCluster()}
              className="telemetry-btn min-h-[40px] px-4 py-2 rounded-md text-xs font-mono font-medium flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              <span>Compilar en nodo (POST /api)</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onPublishScriptToChannel(
                  `Script TDLib (${config.tdlibInterface} · OpenSSL ${config.openSslVersion} · API ${config.minApi} · ~${summary.estimatedMb} MB)`,
                  command
                )
              }
              className="telemetry-btn-primary min-h-[40px] px-4 py-2 rounded-md text-xs font-mono font-semibold flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Publicar en Canal</span>
              <StarSparkle size={11} color="#03101B" />
            </button>
          </div>
        </div>

        {/* Pipeline Stage Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {PIPELINE_STAGES.map((stage) => {
            const active = stage.id === selectedStageId;
            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => setSelectedStageId(stage.id)}
                className={`text-left p-3 rounded-lg transition-all ${
                  active
                    ? 'telemetry-btn-primary'
                    : 'telemetry-btn'
                }`}
              >
                <div className="text-xs font-semibold truncate flex items-center justify-between gap-1">
                  <span>{stage.title}</span>
                  <StarSparkle size={10} color={active ? '#03101B' : '#39FF14'} />
                </div>
                <div className={`text-xs font-mono truncate mt-0.5 ${active ? 'text-[#03101B]' : 'text-cyan-300'}`}>
                  {stage.script}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Configuration Controls */}
          <div className="telemetry-card lg:col-span-5 bg-[#0A1322]/86 rounded-xl p-5 space-y-5">
            <h2 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <StarSparkle size={12} color="#67E8F9" />
              <span>Parámetros de compilación</span>
            </h2>

            {/* Interface selector */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-200">
                Interfaz TDLib (5to parámetro de build-tdlib.sh)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {INTERFACES.map((iface) => (
                  <button
                    key={iface}
                    type="button"
                    onClick={() => onChangeConfig({...config, tdlibInterface: iface})}
                    className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-mono transition-all ${
                      config.tdlibInterface === iface
                        ? 'telemetry-btn-primary font-semibold'
                        : 'telemetry-btn'
                    }`}
                  >
                    {iface}
                  </button>
                ))}
              </div>
              <p className="text-xs text-cyan-200/80">
                Pasen <code className="font-mono text-emerald-300">JSONJava</code> como 5to argumento para usar JSON directamente desde Java sin escribir wrappers JNI manuales.
              </p>
            </div>

            {/* OpenSSL Version */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-200">
                Versión de OpenSSL (4to parámetro de build-openssl.sh)
              </span>
              <div className="grid grid-cols-3 gap-2">
                {SSL_VERSIONS.map((ver) => (
                  <button
                    key={ver}
                    type="button"
                    onClick={() => onChangeConfig({...config, openSslVersion: ver})}
                    className={`min-h-[38px] px-3 py-1.5 rounded-md text-xs font-mono transition-all ${
                      config.openSslVersion === ver
                        ? 'telemetry-btn-primary font-semibold'
                        : 'telemetry-btn'
                    }`}
                  >
                    {ver}
                  </button>
                ))}
              </div>
            </div>

            {/* Min API Level */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="min-api-range" className="font-medium text-slate-200">
                  Android API mínima (6to parámetro)
                </label>
                <span className="font-mono font-semibold text-cyan-300 tabular-nums">
                  API {config.minApi}
                </span>
              </div>
              <input
                id="min-api-range"
                type="range"
                min={21}
                max={34}
                step={1}
                value={config.minApi}
                onChange={(e) => onChangeConfig({...config, minApi: Number(e.target.value)})}
                className="w-full accent-[#00E5FF]"
              />
            </div>

            {/* ABIs */}
            <div className="space-y-2">
              <span className="block text-xs font-medium text-slate-200">
                Arquitecturas ABI (7mo parámetro)
              </span>
              <div className="grid grid-cols-2 gap-2">
                {ALL_ABIS.map((abi) => {
                  const checked = config.abis[abi];
                  return (
                    <label
                      key={abi}
                      className={`min-h-[38px] px-3 py-1.5 rounded-md border text-xs font-mono flex items-center gap-2 cursor-pointer transition-colors ${
                        checked
                          ? 'bg-[#0F233A]/90 border-cyan-400/75 text-white shadow-[0_0_12px_rgba(0,229,255,0.2)]'
                          : 'bg-[#050C17]/85 border-cyan-500/25 text-slate-400'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) =>
                          onChangeConfig({
                            ...config,
                            abis: {...config.abis, [abi]: e.target.checked},
                          })
                        }
                        className="accent-[#00E5FF]"
                      />
                      <span>{abi}</span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Boolean Flags */}
            <div className="space-y-2.5 pt-2 border-t border-cyan-500/20">
              <label className="flex items-center justify-between gap-3 text-xs text-slate-200 cursor-pointer min-h-[32px]">
                <span>Enlazar C++ STL compartida (c++_shared)</span>
                <input
                  type="checkbox"
                  checked={config.stl === 'c++_shared'}
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      stl: e.target.checked ? 'c++_shared' : 'c++_static',
                    })
                  }
                  className="accent-[#00E5FF]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-xs text-slate-200 cursor-pointer min-h-[32px]">
                <span>Compilar OpenSSL compartido (.so)</span>
                <input
                  type="checkbox"
                  checked={config.sharedOpenSsl}
                  onChange={(e) =>
                    onChangeConfig({...config, sharedOpenSsl: e.target.checked})
                  }
                  className="accent-[#00E5FF]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-xs text-slate-200 cursor-pointer min-h-[32px]">
                <span>Usar SDK / NDK preinstalado (omitir fetch-sdk.sh)</span>
                <input
                  type="checkbox"
                  checked={config.skipSdk}
                  onChange={(e) =>
                    onChangeConfig({...config, skipSdk: e.target.checked})
                  }
                  className="accent-[#00E5FF]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-xs text-slate-200 cursor-pointer min-h-[32px]">
                <span>Usar OpenSSL precompilado (omitir build-openssl.sh)</span>
                <input
                  type="checkbox"
                  checked={config.skipOpenSsl}
                  onChange={(e) =>
                    onChangeConfig({...config, skipOpenSsl: e.target.checked})
                  }
                  className="accent-[#00E5FF]"
                />
              </label>

              <label className="flex items-center justify-between gap-3 text-xs text-slate-200 cursor-pointer min-h-[32px]">
                <span>Compilación reproducible con Docker</span>
                <input
                  type="checkbox"
                  checked={config.useDocker}
                  onChange={(e) =>
                    onChangeConfig({...config, useDocker: e.target.checked})
                  }
                  className="accent-[#00E5FF]"
                />
              </label>
            </div>

            {config.skipSdk && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="sdk-root-input" className="block text-xs font-medium text-slate-300 mb-1">
                    Ruta Android SDK
                  </label>
                  <input
                    id="sdk-root-input"
                    type="text"
                    value={config.sdkRoot}
                    onChange={(e) => onChangeConfig({...config, sdkRoot: e.target.value})}
                    className="w-full h-9 px-3 rounded-lg bg-[#050C17] border border-cyan-500/35 font-mono text-xs text-white focus:outline-none focus:border-cyan-300"
                  />
                </div>
                <div>
                  <label htmlFor="ndk-ver-input" className="block text-xs font-medium text-slate-300 mb-1">
                    Versión Android NDK
                  </label>
                  <input
                    id="ndk-ver-input"
                    type="text"
                    value={config.ndkVersion}
                    onChange={(e) => onChangeConfig({...config, ndkVersion: e.target.value})}
                    className="w-full h-9 px-3 rounded-lg bg-[#050C17] border border-cyan-500/35 font-mono text-xs text-white focus:outline-none focus:border-cyan-300"
                  />
                </div>
              </div>
            )}

            {config.skipOpenSsl && (
              <div>
                <label htmlFor="prebuilt-ssl-input" className="block text-xs font-medium text-slate-300 mb-1">
                  Ruta OpenSSL precompilado (3er parámetro)
                </label>
                <input
                  id="prebuilt-ssl-input"
                  type="text"
                  value={config.prebuiltOpenSslPath}
                  onChange={(e) =>
                    onChangeConfig({...config, prebuiltOpenSslPath: e.target.value})
                  }
                  className="w-full h-9 px-3 rounded-lg bg-[#050C17] border border-cyan-500/35 font-mono text-xs text-white focus:outline-none focus:border-cyan-300"
                />
              </div>
            )}

            {config.useDocker && (
              <div>
                <label htmlFor="docker-commit-hash" className="block text-xs font-medium text-slate-300 mb-1">
                  COMMIT_HASH (opcional)
                </label>
                <input
                  id="docker-commit-hash"
                  type="text"
                  value={config.commitHash}
                  onChange={(e) =>
                    onChangeConfig({...config, commitHash: e.target.value})
                  }
                  placeholder="Ej. a1b2c3d4"
                  className="w-full h-9 px-3 rounded-lg bg-[#050C17] border border-cyan-500/35 font-mono text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-cyan-300"
                />
              </div>
            )}
          </div>

          {/* Generated Script & Output Inspector */}
          <div className="lg:col-span-7 space-y-5">
            <div className="telemetry-card bg-[#0A1322]/86 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="font-display text-base font-semibold text-white flex items-center gap-1.5">
                    <StarSparkle size={12} color="#39FF14" />
                    <span>{activeStage.title}</span>
                  </h2>
                  <p className="text-xs text-slate-300 mt-0.5">{activeStage.details}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => void handleAiAudit()}
                    disabled={auditing}
                    className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono font-medium flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <AiFlameStarLogo size={16} />
                    <span>{auditing ? 'Auditando...' : 'Auditar con Gemini'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleCopy()}
                    className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono font-medium flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Copiado</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                        <span>Copiar script</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <pre
                data-testid="tdlib-generated-command"
                className="bg-[#040A14]/95 border border-cyan-500/35 rounded-lg p-4 font-mono text-xs text-cyan-300 overflow-x-auto leading-relaxed"
              >
                {command}
              </pre>

              {dispatchStatus && (
                <div className="text-xs text-emerald-300 bg-emerald-950/50 border border-emerald-500/40 rounded-lg px-3 py-2">
                  {dispatchStatus}
                </div>
              )}

              {auditResult && (
                <div className="text-xs text-slate-200 bg-[#050C17]/95 border border-cyan-500/30 rounded-lg p-3.5 whitespace-pre-wrap leading-relaxed">
                  {auditResult}
                </div>
              )}
            </div>

            <div className="telemetry-card bg-[#0A1322]/86 rounded-xl p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-semibold text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                  <span>Artefactos de salida estimados</span>
                  <StarSparkle size={11} color="#FDE047" />
                </h3>
                <span className="font-mono text-xs text-cyan-300 tabular-nums">
                  ~{summary.estimatedMb} MB
                </span>
              </div>

              <div className="text-xs text-slate-200 font-mono space-y-1">
                {summary.outputs.map((out) => (
                  <div key={out}>{out}</div>
                ))}
              </div>

              {summary.notes.length > 0 && (
                <div className="pt-2 border-t border-cyan-500/20 text-xs text-slate-300 space-y-1">
                  {summary.notes.map((note) => (
                    <p key={note}>{note}</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
