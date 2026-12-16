import {
  type ClusterNode,
  type NodeEventEntry,
  type NodeStatus,
  type PostApiAction,
  type PostApiRequest,
  type PostApiResponse,
  computeClusterSummary,
  validateNewNodeInput,
} from '../utils/nodeMonitorLogic.ts';

// In-memory local demo state fallback when running offline or if backend is unreachable
const fallbackNodes: ClusterNode[] = [
  {
    id: 'ndk-arm64-builder-01',
    name: 'ndk-arm64-builder-01',
    region: 'us-west2',
    role: 'builder',
    status: 'online',
    latencyMs: 18,
    cpuPercent: 34,
    memoryGb: 16,
    abiTarget: 'arm64-v8a · armeabi-v7a',
    activeCommand: "./build-tdlib.sh '' '' '' '' 'Java' '21' 'arm64-v8a armeabi-v7a'",
    buildsCompleted: 42,
    lastHeartbeatAt: new Date().toISOString(),
    isDemo: true,
  },
  {
    id: 'openssl-crypto-02',
    name: 'openssl-crypto-02',
    region: 'eu-central1',
    role: 'openssl',
    status: 'online',
    latencyMs: 39,
    cpuPercent: 22,
    memoryGb: 8,
    abiTarget: 'arm64-v8a · x86_64',
    activeCommand: './build-openssl.sh',
    buildsCompleted: 31,
    lastHeartbeatAt: new Date().toISOString(),
    isDemo: true,
  },
  {
    id: 'tdlib-jni-relay-03',
    name: 'tdlib-jni-relay-03',
    region: 'us-east1',
    role: 'relay',
    status: 'building',
    latencyMs: 27,
    cpuPercent: 78,
    memoryGb: 32,
    abiTarget: 'JSONJava · API 24+',
    activeCommand: "./build-tdlib.sh '' '' '' 'c++_shared' 'JSONJava' '24'",
    buildsCompleted: 64,
    lastHeartbeatAt: new Date().toISOString(),
    isDemo: true,
  },
  {
    id: 'docker-ci-runner-04',
    name: 'docker-ci-runner-04',
    region: 'ap-northeast1',
    role: 'docker',
    status: 'online',
    latencyMs: 54,
    cpuPercent: 41,
    memoryGb: 16,
    abiTarget: 'arm64-v8a · x86_64',
    activeCommand: 'docker build --build-arg TDLIB_INTERFACE=JSON --output tdlib .',
    buildsCompleted: 19,
    lastHeartbeatAt: new Date().toISOString(),
    isDemo: true,
  },
];

const fallbackEvents: NodeEventEntry[] = [
  {
    id: 'evt-init-1',
    timestamp: new Date().toISOString(),
    nodeId: 'ndk-arm64-builder-01',
    nodeName: 'ndk-arm64-builder-01',
    action: 'sync',
    statusCode: 200,
    detail: 'Android SDK 34 y CMake 3.22.1 verificados vía check-environment.sh (Demo)',
  },
  {
    id: 'evt-init-2',
    timestamp: new Date().toISOString(),
    nodeId: 'tdlib-jni-relay-03',
    nodeName: 'tdlib-jni-relay-03',
    action: 'dispatch_build',
    statusCode: 200,
    detail: 'Empaquetando tdlib/tdlib.zip y tdlib/java para interfaz JSONJava (Demo)',
  },
];

function executeLocalDemoFallback(payload: PostApiRequest, startedAt: number): PostApiResponse {
  const action: PostApiAction = payload.action ?? 'sync';
  const nowIso = new Date().toISOString();

  if (action === 'register_node') {
    const val = validateNewNodeInput(payload.node ?? {});
    if (val.ok) {
      const created: ClusterNode = {
        id: `${val.value.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36).slice(-4)}`,
        name: val.value.name,
        region: val.value.region,
        role: val.value.role,
        status: 'online',
        latencyMs: 24,
        cpuPercent: 25,
        memoryGb: 16,
        abiTarget: val.value.abiTarget,
        activeCommand: './check-environment.sh && ./build-tdlib.sh',
        buildsCompleted: 0,
        lastHeartbeatAt: nowIso,
        custom: true,
        isDemo: true,
      };
      fallbackNodes.unshift(created);
      fallbackEvents.unshift({
        id: `evt-${Date.now().toString(36)}`,
        timestamp: nowIso,
        nodeId: created.id,
        nodeName: created.name,
        action: 'register_node',
        statusCode: 200,
        detail: `Nodo demo registrado en ${created.region}`,
      });
    }
  } else if (action === 'remove_node' && payload.nodeId) {
    const idx = fallbackNodes.findIndex((n) => n.id === payload.nodeId);
    if (idx !== -1) {
      const [removed] = fallbackNodes.splice(idx, 1);
      fallbackEvents.unshift({
        id: `evt-${Date.now().toString(36)}`,
        timestamp: nowIso,
        nodeId: removed.id,
        nodeName: removed.name,
        action: 'remove_node',
        statusCode: 200,
        detail: `Nodo demo ${removed.name} desconectado`,
      });
    }
  } else if ((action === 'ping' || action === 'heartbeat') && payload.nodeId) {
    const target = fallbackNodes.find((n) => n.id === payload.nodeId);
    if (target) {
      target.latencyMs = Math.max(8, Math.min(160, target.latencyMs + (Math.floor(Math.random() * 9) - 4)));
      target.cpuPercent = Math.max(10, Math.min(95, target.cpuPercent + (Math.floor(Math.random() * 9) - 4)));
      target.lastHeartbeatAt = nowIso;
      fallbackEvents.unshift({
        id: `evt-${Date.now().toString(36)}`,
        timestamp: nowIso,
        nodeId: target.id,
        nodeName: target.name,
        action: 'ping',
        statusCode: 200,
        detail: `Ping demo OK (${target.latencyMs} ms · CPU ${target.cpuPercent}%)`,
      });
    }
  } else if (action === 'dispatch_build' && payload.nodeId) {
    const target = fallbackNodes.find((n) => n.id === payload.nodeId);
    if (target) {
      target.status = 'building';
      target.cpuPercent = 82;
      target.buildsCompleted += 1;
      target.lastHeartbeatAt = nowIso;
      fallbackEvents.unshift({
        id: `evt-${Date.now().toString(36)}`,
        timestamp: nowIso,
        nodeId: target.id,
        nodeName: target.name,
        action: 'dispatch_build',
        statusCode: 200,
        detail: `Compilación demo TDLib iniciada en ${target.name}`,
      });
    }
  } else if (action === 'toggle_status' && payload.nodeId) {
    const target = fallbackNodes.find((n) => n.id === payload.nodeId);
    if (target) {
      const nextStatus: NodeStatus = target.status === 'offline' ? 'online' : 'offline';
      target.status = nextStatus;
      target.cpuPercent = nextStatus === 'offline' ? 0 : 30;
      target.lastHeartbeatAt = nowIso;
    }
  } else {
    // sync
    for (const node of fallbackNodes) {
      if (node.status === 'offline') continue;
      node.latencyMs = Math.max(10, Math.min(130, node.latencyMs + (Math.floor(Math.random() * 7) - 3)));
      node.cpuPercent = Math.max(12, Math.min(90, node.cpuPercent + (Math.floor(Math.random() * 9) - 4)));
      node.lastHeartbeatAt = nowIso;
    }
    fallbackEvents.unshift({
      id: `evt-${Date.now().toString(36)}`,
      timestamp: nowIso,
      nodeId: 'cluster',
      nodeName: 'ChaTLDigital Demo Cluster',
      action: 'sync',
      statusCode: 200,
      detail: `Sincronizados ${fallbackNodes.length} nodos demo localmente`,
    });
  }

  if (fallbackEvents.length > 25) {
    fallbackEvents.length = 25;
  }

  return {
    ok: true,
    route: 'POST /api',
    action,
    timestamp: nowIso,
    roundTripHintMs: Math.max(1, Math.round(performance.now() - startedAt)),
    message: `Clúster demo sincronizado (${fallbackNodes.length} nodos activos).`,
    summary: computeClusterSummary(fallbackNodes),
    nodes: [...fallbackNodes],
    events: [...fallbackEvents],
  };
}

export async function callNodeMonitorApi(payload: PostApiRequest): Promise<PostApiResponse> {
  const started = performance.now();
  try {
    const response = await fetch('/api', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const data = (await response.json()) as PostApiResponse & {error?: string};
      if (data.ok) {
        // Guarantee isDemo flag on nodes
        const nodes = data.nodes.map((n) => ({...n, isDemo: n.isDemo ?? true}));
        return {
          ...data,
          nodes,
          roundTripHintMs: Math.max(1, Math.round(performance.now() - started)),
        };
      }
    }
  } catch {
    // Seamless fallback to client-side demo state
  }

  return executeLocalDemoFallback(payload, started);
}
