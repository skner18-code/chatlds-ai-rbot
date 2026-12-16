import {useCallback, useEffect, useState} from 'react';
import {
  Activity,
  Play,
  Plus,
  Power,
  RefreshCw,
  Server,
  Trash2,
  X,
} from 'lucide-react';
import {BarVideoBackdrop} from './BarVideoBackdrop.tsx';
import {AndroidEnvelopeLogo, StarSparkle} from './BrandLogos.tsx';
import {CHATLD_MATRIX_IMAGE_URL} from '../data/mediaAssets.ts';
import {callNodeMonitorApi} from '../services/nodeMonitorClient.ts';
import {
  type ClusterNode,
  type ClusterSummary,
  type NodeEventEntry,
  type NodeRole,
  type NodeStatus,
  type PostApiResponse,
  filterNodes,
  validateNewNodeInput,
} from '../utils/nodeMonitorLogic.ts';

interface NodeMonitorViewProps {
  activeTdlibCommand: string;
  activeAbiSummary: string;
  onShareNodeReport?: (summaryText: string) => void;
}

const STATUS_LABELS: Record<NodeStatus, {label: string; dotClass: string; textClass: string}> = {
  online: {label: 'En línea', dotClass: 'bg-emerald-400', textClass: 'text-emerald-400'},
  building: {label: 'Compilando', dotClass: 'bg-[#2AABEE]', textClass: 'text-[#2AABEE]'},
  degraded: {label: 'Degradado', dotClass: 'bg-amber-400', textClass: 'text-amber-400'},
  offline: {label: 'Desconectado', dotClass: 'bg-slate-500', textClass: 'text-slate-400'},
};

const ROLE_LABELS: Record<NodeRole, string> = {
  builder: 'Compilador NDK',
  openssl: 'Bóveda OpenSSL',
  relay: 'Relé JNI TDLib',
  docker: 'Ejecutor Docker',
};

export function NodeMonitorView({
  activeTdlibCommand,
  activeAbiSummary,
  onShareNodeReport,
}: NodeMonitorViewProps) {
  const [nodes, setNodes] = useState<ClusterNode[]>([]);
  const [summary, setSummary] = useState<ClusterSummary>({
    totalNodes: 0,
    onlineNodes: 0,
    buildingNodes: 0,
    degradedNodes: 0,
    avgLatencyMs: 0,
    avgCpuPercent: 0,
  });
  const [events, setEvents] = useState<NodeEventEntry[]>([]);
  const [lastPayload, setLastPayload] = useState<PostApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [roleFilter, setRoleFilter] = useState<NodeRole | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<NodeStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [showRegister, setShowRegister] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRegion, setNewRegion] = useState('us-west2');
  const [newRole, setNewRole] = useState<NodeRole>('builder');
  const [newAbi, setNewAbi] = useState('arm64-v8a · armeabi-v7a');
  const [formError, setFormError] = useState<string | null>(null);

  const applyResponse = (data: PostApiResponse) => {
    setNodes(data.nodes);
    setSummary(data.summary);
    setEvents(data.events);
    setLastPayload(data);
    setErrorMsg(null);
  };

  const syncCluster = useCallback(async () => {
    setBusyAction('sync');
    try {
      const data = await callNodeMonitorApi({action: 'sync'});
      applyResponse(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error conectando con POST /api');
    } finally {
      setLoading(false);
      setBusyAction(null);
    }
  }, []);

  useEffect(() => {
    void syncCluster();
  }, [syncCluster]);

  const handlePingNode = async (nodeId: string) => {
    setBusyAction(`ping:${nodeId}`);
    try {
      const data = await callNodeMonitorApi({action: 'ping', nodeId});
      applyResponse(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error en ping POST /api');
    } finally {
      setBusyAction(null);
    }
  };

  const handleDispatchBuild = async (nodeId: string) => {
    setBusyAction(`build:${nodeId}`);
    try {
      const data = await callNodeMonitorApi({
        action: 'dispatch_build',
        nodeId,
        tdlibCommand: activeTdlibCommand,
        abiTarget: activeAbiSummary,
      });
      applyResponse(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error despachando build');
    } finally {
      setBusyAction(null);
    }
  };

  const handleToggleStatus = async (nodeId: string) => {
    setBusyAction(`toggle:${nodeId}`);
    try {
      const data = await callNodeMonitorApi({action: 'toggle_status', nodeId});
      applyResponse(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error cambiando estado');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRemoveNode = async (nodeId: string) => {
    setBusyAction(`remove:${nodeId}`);
    try {
      const data = await callNodeMonitorApi({action: 'remove_node', nodeId});
      applyResponse(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Error eliminando nodo');
    } finally {
      setBusyAction(null);
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateNewNodeInput({
      name: newName,
      region: newRegion,
      role: newRole,
      abiTarget: newAbi,
    });
    if (!validation.ok) {
      setFormError(validation.error);
      return;
    }
    setFormError(null);
    setBusyAction('register');
    try {
      const data = await callNodeMonitorApi({
        action: 'register_node',
        node: validation.value,
      });
      applyResponse(data);
      setNewName('');
      setShowRegister(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Error registrando nodo');
    } finally {
      setBusyAction(null);
    }
  };

  const visibleNodes = filterNodes(nodes, roleFilter, statusFilter, searchQuery);

  return (
    <main className="flex-1 min-h-0 overflow-y-auto bg-transparent p-4 lg:p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header Bar with Looping Video */}
        <div className="telemetry-bar rounded-xl px-4 py-4 border border-cyan-400/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <BarVideoBackdrop opacityClass="opacity-35" />

          <div className="relative z-10 flex items-center gap-3.5 min-w-0">
            <img
              src={CHATLD_MATRIX_IMAGE_URL}
              alt="ChaTLD Cluster Matrix"
              referrerPolicy="no-referrer"
              className="w-12 h-12 rounded-lg border border-cyan-400/70 shadow-[0_0_14px_rgba(0,229,255,0.3)] object-contain bg-[#040911] shrink-0"
            />
            <div className="space-y-1 min-w-0">
              <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2.5">
                <AndroidEnvelopeLogo size={26} />
                <span>Monitor de Nodos</span>
                <StarSparkle size={14} color="#39FF14" />
              </h1>
              <p className="text-sm text-slate-200">
                Clúster de compilación TDLib Android y relés ChaTLDigital enlazado a{' '}
                <code className="font-mono text-cyan-300">POST /api</code>
              </p>
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => setShowRegister((v) => !v)}
              aria-expanded={showRegister}
              className="telemetry-btn min-h-[40px] px-4 py-2 rounded-md text-xs font-mono font-medium flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              {showRegister ? <X className="w-4 h-4 text-cyan-300" aria-hidden="true" /> : <Plus className="w-4 h-4 text-cyan-300" aria-hidden="true" />}
              <span>{showRegister ? 'Cerrar formulario' : 'Registrar nodo'}</span>
            </button>

            <button
              type="button"
              onClick={() => void syncCluster()}
              disabled={busyAction === 'sync'}
              className="telemetry-btn-primary min-h-[40px] px-4 py-2 rounded-md disabled:opacity-60 text-xs font-mono font-semibold flex items-center gap-2 whitespace-nowrap shrink-0"
            >
              <RefreshCw
                className={`w-4 h-4 ${busyAction === 'sync' ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>Sincronizar vía POST /api</span>
              <StarSparkle size={11} color="#03101B" />
            </button>
          </div>
        </div>

        {/* Aviso visible de Modo Local / Demostración */}
        <div
          role="status"
          className="bg-emerald-950/45 border border-emerald-500/50 rounded-xl px-4 py-3 text-xs text-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-[0_0_15px_rgba(16,185,129,0.12)]"
        >
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-emerald-500/25 text-emerald-300 border border-emerald-400/50">
              DEMO
            </span>
            <span>
              <strong>Aviso:</strong> Clúster en modo local / demo sin conexión externa. Nodos de ejemplo con telemetría sincronizada en tiempo real mediante <code className="font-mono text-cyan-300">POST /api</code>.
            </span>
          </div>
          <span className="text-[11px] font-mono text-emerald-400/80 shrink-0">
            Sincronizado: {lastPayload ? new Date(lastPayload.timestamp).toLocaleTimeString() : 'Iniciando...'}
          </span>
        </div>

        {/* Error Alert */}
        {errorMsg && (
          <div
            role="alert"
            className="bg-rose-950/50 border border-rose-800 rounded-xl p-4 text-sm text-rose-200 flex items-center justify-between gap-4"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => void syncCluster()}
              className="px-3 py-1.5 rounded-lg bg-rose-900 hover:bg-rose-800 text-xs font-medium text-white shrink-0"
            >
              Reintentar POST /api
            </button>
          </div>
        )}

        {/* Register Node Form */}
        {showRegister && (
          <form
            onSubmit={(e) => void handleRegisterSubmit(e)}
            className="bg-[#0A1322]/84 border border-emerald-500/20 rounded-xl p-5 space-y-4"
          >
            <h2 className="font-display text-base font-semibold text-white">
              Registrar nuevo nodo en POST /api
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label htmlFor="node-name-input" className="block text-xs font-medium text-slate-300 mb-1">
                  Nombre del nodo
                </label>
                <input
                  id="node-name-input"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="ndk-arm64-worker-05"
                  className="w-full h-10 px-3 rounded-lg bg-[#0B111E] border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#2AABEE]"
                />
              </div>
              <div>
                <label htmlFor="node-region-input" className="block text-xs font-medium text-slate-300 mb-1">
                  Región
                </label>
                <input
                  id="node-region-input"
                  type="text"
                  value={newRegion}
                  onChange={(e) => setNewRegion(e.target.value)}
                  placeholder="us-west2"
                  className="w-full h-10 px-3 rounded-lg bg-[#0B111E] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#2AABEE]"
                />
              </div>
              <div>
                <label htmlFor="node-role-select" className="block text-xs font-medium text-slate-300 mb-1">
                  Rol
                </label>
                <select
                  id="node-role-select"
                  value={newRole}
                  onChange={(e) => setNewRole(e.target.value as NodeRole)}
                  className="w-full h-10 px-3 rounded-lg bg-[#0B111E] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#2AABEE]"
                >
                  <option value="builder">Compilador NDK (builder)</option>
                  <option value="openssl">Bóveda OpenSSL (openssl)</option>
                  <option value="relay">Relé JNI TDLib (relay)</option>
                  <option value="docker">Ejecutor Docker (docker)</option>
                </select>
              </div>
              <div>
                <label htmlFor="node-abi-input" className="block text-xs font-medium text-slate-300 mb-1">
                  Objetivo ABI
                </label>
                <input
                  id="node-abi-input"
                  type="text"
                  value={newAbi}
                  onChange={(e) => setNewAbi(e.target.value)}
                  placeholder="arm64-v8a"
                  className="w-full h-10 px-3 rounded-lg bg-[#0B111E] border border-slate-700 text-sm text-white focus:outline-none focus:border-[#2AABEE]"
                />
              </div>
            </div>
            {formError && (
              <p role="alert" className="text-xs text-rose-400">
                {formError}
              </p>
            )}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={busyAction === 'register'}
                className="min-h-[40px] px-5 py-2 rounded-lg bg-[#2AABEE] hover:bg-[#3cb6f5] text-slate-950 text-sm font-semibold transition-colors"
              >
                {busyAction === 'register' ? 'Registrando...' : 'Conectar nodo'}
              </button>
            </div>
          </form>
        )}

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-[#0A1322]/84 border border-emerald-500/20 rounded-xl p-4">
            <div className="text-xs text-slate-400">Nodos activos</div>
            <div className="mt-1 text-2xl font-display font-bold text-white font-mono tabular-nums">
              {summary.onlineNodes + summary.buildingNodes} / {summary.totalNodes}
            </div>
          </div>
          <div className="bg-[#0A1322]/84 border border-emerald-500/20 rounded-xl p-4">
            <div className="text-xs text-slate-400">Compilando TDLib</div>
            <div className="mt-1 text-2xl font-display font-bold text-[#2AABEE] font-mono tabular-nums">
              {summary.buildingNodes}
            </div>
          </div>
          <div className="bg-[#0A1322]/84 border border-emerald-500/20 rounded-xl p-4">
            <div className="text-xs text-slate-400">Latencia media</div>
            <div className="mt-1 text-2xl font-display font-bold text-white font-mono tabular-nums">
              {summary.avgLatencyMs} ms
            </div>
          </div>
          <div className="bg-[#0A1322]/84 border border-emerald-500/20 rounded-xl p-4">
            <div className="text-xs text-slate-400">Carga CPU media</div>
            <div className="mt-1 text-2xl font-display font-bold text-white font-mono tabular-nums">
              {summary.avgCpuPercent}%
            </div>
          </div>
        </div>

        {/* Filters Bar with Looping Video */}
        <div className="telemetry-bar rounded-xl px-4 py-3 border border-cyan-400/25 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <BarVideoBackdrop opacityClass="opacity-28" />

          <div className="relative z-10 flex items-center gap-2 flex-wrap">
            <label htmlFor="node-search" className="sr-only">
              Buscar nodos
            </label>
            <input
              id="node-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrar por nombre, región o ABI..."
              className="h-10 px-3.5 rounded-lg bg-[#050C17]/90 border border-cyan-500/35 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-300 min-w-[220px]"
            />

            <label htmlFor="node-role-filter" className="sr-only">
              Filtrar por rol
            </label>
            <select
              id="node-role-filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as NodeRole | 'all')}
              className="h-10 px-3 rounded-lg bg-[#050C17]/90 border border-cyan-500/35 text-sm text-slate-100 focus:outline-none focus:border-cyan-300"
            >
              <option value="all">Todos los roles</option>
              <option value="builder">Compilador NDK (builder)</option>
              <option value="openssl">Bóveda OpenSSL (openssl)</option>
              <option value="relay">Relé JNI TDLib (relay)</option>
              <option value="docker">Ejecutor Docker (docker)</option>
            </select>

            <label htmlFor="node-status-filter" className="sr-only">
              Filtrar por estado
            </label>
            <select
              id="node-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as NodeStatus | 'all')}
              className="h-10 px-3 rounded-lg bg-[#050C17]/90 border border-cyan-500/35 text-sm text-slate-100 focus:outline-none focus:border-cyan-300"
            >
              <option value="all">Todos los estados</option>
              <option value="online">En línea</option>
              <option value="building">Compilando</option>
              <option value="degraded">Degradado</option>
              <option value="offline">Desconectado</option>
            </select>
          </div>

          {onShareNodeReport && lastPayload && (
            <button
              type="button"
              onClick={() =>
                onShareNodeReport(
                  `Estado del clúster ChaTLDigital (POST /api): ${summary.onlineNodes + summary.buildingNodes}/${summary.totalNodes} nodos activos · Latencia media ${summary.avgLatencyMs} ms · CPU ${summary.avgCpuPercent}%`
                )
              }
              className="telemetry-btn relative z-10 min-h-[40px] px-4 py-2 rounded-md text-xs font-mono font-medium whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <StarSparkle size={10} color="#FDE047" />
              <span>Publicar reporte en canal</span>
            </button>
          )}
        </div>

        {/* Nodes List + POST /api Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          <div className="lg:col-span-2 space-y-3" data-testid="nodes-list">
            {loading ? (
              <div className="bg-[#0A1322]/84 border border-emerald-500/20 rounded-xl p-6 text-sm text-slate-400">
                Consultando estado inicial en POST /api...
              </div>
            ) : visibleNodes.length === 0 ? (
              <div className="bg-[#0A1322]/84 border border-emerald-500/20 rounded-xl p-6 text-center space-y-2">
                <p className="text-sm text-slate-300">No hay nodos que coincidan con el filtro.</p>
                <button
                  type="button"
                  onClick={() => {
                    setRoleFilter('all');
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="text-xs text-[#2AABEE] hover:underline"
                >
                  Restablecer filtros
                </button>
              </div>
            ) : (
              visibleNodes.map((node) => {
                const statusInfo = STATUS_LABELS[node.status];
                return (
                  <article
                    key={node.id}
                    className="bg-[#0A1322]/84 border border-emerald-500/20 rounded-xl p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Server className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
                        <h3 className="font-mono text-sm font-semibold text-white truncate">
                          {node.name}
                        </h3>
                        {node.isDemo && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 shrink-0">
                            DEMO
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs font-medium shrink-0">
                        <span
                          className={`w-2 h-2 rounded-full ${statusInfo.dotClass}`}
                          aria-hidden="true"
                        />
                        <span className={statusInfo.textClass}>{statusInfo.label}</span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-400">{ROLE_LABELS[node.role]}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-300 font-mono tabular-nums">
                      <span>Región: {node.region}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span>ABI: {node.abiTarget}</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span>Latencia: {node.latencyMs} ms</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span>CPU: {node.cpuPercent}%</span>
                      <span aria-hidden="true" className="text-slate-600">·</span>
                      <span>Builds: {node.buildsCompleted}</span>
                    </div>

                    <div className="bg-[#080C16] border border-slate-800/80 rounded-lg px-3 py-2 font-mono text-xs text-sky-300 truncate">
                      {node.activeCommand}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        aria-label={`Ping POST /api en ${node.name}`}
                        onClick={() => void handlePingNode(node.id)}
                        disabled={busyAction === `ping:${node.id}`}
                        className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono font-medium flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Activity className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Ping POST /api</span>
                      </button>

                      <button
                        type="button"
                        aria-label={`Despachar build TDLib en ${node.name}`}
                        onClick={() => void handleDispatchBuild(node.id)}
                        disabled={busyAction === `build:${node.id}`}
                        className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono font-medium flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Play className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                        <span>Despachar build TDLib</span>
                      </button>

                      <button
                        type="button"
                        aria-label={`Alternar estado de ${node.name}`}
                        onClick={() => void handleToggleStatus(node.id)}
                        disabled={busyAction === `toggle:${node.id}`}
                        className="telemetry-btn min-h-[36px] px-3 py-1.5 rounded-md text-xs font-mono font-medium flex items-center gap-1.5 whitespace-nowrap"
                      >
                        <Power className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                        <span>{node.status === 'offline' ? 'Activar' : 'Alternar estado'}</span>
                      </button>

                      {node.custom && (
                        <button
                          type="button"
                          onClick={() => void handleRemoveNode(node.id)}
                          aria-label={`Eliminar nodo ${node.name}`}
                          className="min-h-[36px] px-3 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-900 text-xs font-medium text-rose-200 flex items-center gap-1.5 whitespace-nowrap transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Eliminar</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Right Panel: Live POST /api Response & Event Log */}
          <aside className="telemetry-card bg-[#0A1322]/86 rounded-xl p-4 space-y-4">
            <div className="space-y-1">
              <h2 className="font-display text-base font-semibold text-white flex items-center gap-1.5">
                <StarSparkle size={12} color="#67E8F9" />
                <span>Respuesta de POST /api</span>
              </h2>
              <p className="text-xs text-slate-400 font-mono tabular-nums">
                {lastPayload
                  ? `${lastPayload.action} · HTTP 200 · ${lastPayload.roundTripHintMs} ms`
                  : 'Esperando primera respuesta...'}
              </p>
            </div>

            {lastPayload && (
              <div
                data-testid="post-api-inspector"
                className="bg-[#080C16] border border-slate-800 rounded-lg p-3 font-mono text-xs text-emerald-300 space-y-1 overflow-x-auto"
              >
                <div>route: &quot;{lastPayload.route}&quot;</div>
                <div>action: &quot;{lastPayload.action}&quot;</div>
                <div>message: &quot;{lastPayload.message}&quot;</div>
                <div>nodes: {lastPayload.nodes.length}</div>
              </div>
            )}

            <div className="space-y-2 border-t border-slate-800 pt-3">
              <h3 className="text-xs font-semibold text-slate-300">
                Bitácora de eventos del clúster
              </h3>
              <ul className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {events.map((evt) => (
                  <li
                    key={evt.id}
                    className="text-xs bg-[#0B111E] border border-slate-800/80 rounded-lg p-2.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-slate-400">
                      <span className="text-sky-300 truncate">{evt.nodeName}</span>
                      <span className="tabular-nums shrink-0">{evt.action}</span>
                    </div>
                    <p className="text-slate-300 leading-snug">{evt.detail}</p>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
