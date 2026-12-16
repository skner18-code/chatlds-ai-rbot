export type NodeRole = 'builder' | 'openssl' | 'relay' | 'docker';
export type NodeStatus = 'online' | 'building' | 'degraded' | 'offline';

export interface ClusterNode {
  id: string;
  name: string;
  region: string;
  role: NodeRole;
  status: NodeStatus;
  latencyMs: number;
  cpuPercent: number;
  memoryGb: number;
  abiTarget: string;
  activeCommand: string;
  buildsCompleted: number;
  lastHeartbeatAt: string;
  custom?: boolean;
  isDemo?: boolean;
}

export interface NodeEventEntry {
  id: string;
  timestamp: string;
  nodeId: string;
  nodeName: string;
  action: string;
  statusCode: number;
  detail: string;
}

export interface ClusterSummary {
  totalNodes: number;
  onlineNodes: number;
  buildingNodes: number;
  degradedNodes: number;
  avgLatencyMs: number;
  avgCpuPercent: number;
}

export type PostApiAction =
  | 'sync'
  | 'heartbeat'
  | 'ping'
  | 'dispatch_build'
  | 'toggle_status'
  | 'register_node'
  | 'remove_node';

export interface PostApiRequest {
  action?: PostApiAction;
  nodeId?: string;
  status?: NodeStatus;
  tdlibCommand?: string;
  abiTarget?: string;
  node?: {
    name?: string;
    region?: string;
    role?: string;
    abiTarget?: string;
  };
}

export interface PostApiResponse {
  ok: boolean;
  route: 'POST /api';
  action: PostApiAction;
  timestamp: string;
  roundTripHintMs: number;
  message: string;
  summary: ClusterSummary;
  nodes: ClusterNode[];
  events: NodeEventEntry[];
}

export const VALID_NODE_ROLES: NodeRole[] = ['builder', 'openssl', 'relay', 'docker'];
export const VALID_NODE_STATUSES: NodeStatus[] = ['online', 'building', 'degraded', 'offline'];

export function computeClusterSummary(nodes: ClusterNode[]): ClusterSummary {
  if (nodes.length === 0) {
    return {
      totalNodes: 0,
      onlineNodes: 0,
      buildingNodes: 0,
      degradedNodes: 0,
      avgLatencyMs: 0,
      avgCpuPercent: 0,
    };
  }

  let onlineNodes = 0;
  let buildingNodes = 0;
  let degradedNodes = 0;
  let latencySum = 0;
  let latencyCount = 0;
  let cpuSum = 0;

  for (const node of nodes) {
    if (node.status === 'online') onlineNodes += 1;
    else if (node.status === 'building') buildingNodes += 1;
    else if (node.status === 'degraded') degradedNodes += 1;

    if (node.status !== 'offline') {
      latencySum += node.latencyMs;
      latencyCount += 1;
    }
    cpuSum += node.cpuPercent;
  }

  return {
    totalNodes: nodes.length,
    onlineNodes,
    buildingNodes,
    degradedNodes,
    avgLatencyMs: latencyCount > 0 ? Math.round(latencySum / latencyCount) : 0,
    avgCpuPercent: Math.round(cpuSum / nodes.length),
  };
}

export function validateNewNodeInput(input: {
  name?: string;
  region?: string;
  role?: string;
  abiTarget?: string;
}): {ok: true; value: {name: string; region: string; role: NodeRole; abiTarget: string}} | {ok: false; error: string} {
  const name = (input.name ?? '').trim();
  const region = (input.region ?? '').trim();
  const role = (input.role ?? 'builder').trim() as NodeRole;
  const abiTarget = (input.abiTarget ?? 'arm64-v8a').trim();

  if (name.length < 2 || name.length > 64) {
    return {ok: false, error: 'El nombre del nodo debe tener entre 2 y 64 caracteres.'};
  }
  if (!/^[a-zA-Z0-9_.\- ]+$/.test(name)) {
    return {ok: false, error: 'El nombre del nodo solo puede contener letras, números, guiones y puntos.'};
  }
  if (region.length < 2 || region.length > 40) {
    return {ok: false, error: 'La región debe tener entre 2 y 40 caracteres.'};
  }
  if (!VALID_NODE_ROLES.includes(role)) {
    return {ok: false, error: 'Rol de nodo inválido. Usa builder, openssl, relay o docker.'};
  }
  if (abiTarget.length < 2 || abiTarget.length > 64) {
    return {ok: false, error: 'El objetivo ABI debe tener entre 2 y 64 caracteres.'};
  }

  return {
    ok: true,
    value: {name, region, role, abiTarget},
  };
}

export function filterNodes(
  nodes: ClusterNode[],
  roleFilter: NodeRole | 'all',
  statusFilter: NodeStatus | 'all',
  searchQuery: string
): ClusterNode[] {
  const q = searchQuery.trim().toLowerCase();
  return nodes.filter((node) => {
    if (roleFilter !== 'all' && node.role !== roleFilter) return false;
    if (statusFilter !== 'all' && node.status !== statusFilter) return false;
    if (q) {
      const matches =
        node.name.toLowerCase().includes(q) ||
        node.region.toLowerCase().includes(q) ||
        node.abiTarget.toLowerCase().includes(q) ||
        node.activeCommand.toLowerCase().includes(q);
      if (!matches) return false;
    }
    return true;
  });
}
