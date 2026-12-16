import test from 'node:test';
import assert from 'node:assert/strict';
import {
  type ClusterNode,
  computeClusterSummary,
  filterNodes,
  validateNewNodeInput,
} from './nodeMonitorLogic';

const SAMPLE_NODES: ClusterNode[] = [
  {
    id: 'n1',
    name: 'ndk-arm64-01',
    region: 'us-west2',
    role: 'builder',
    status: 'online',
    latencyMs: 20,
    cpuPercent: 40,
    memoryGb: 16,
    abiTarget: 'arm64-v8a',
    activeCommand: './build-tdlib.sh',
    buildsCompleted: 10,
    lastHeartbeatAt: '2026-12-10T06:00:00.000Z',
  },
  {
    id: 'n2',
    name: 'openssl-02',
    region: 'eu-central1',
    role: 'openssl',
    status: 'building',
    latencyMs: 40,
    cpuPercent: 80,
    memoryGb: 8,
    abiTarget: 'armeabi-v7a',
    activeCommand: './build-openssl.sh',
    buildsCompleted: 4,
    lastHeartbeatAt: '2026-12-10T06:00:00.000Z',
  },
  {
    id: 'n3',
    name: 'relay-off',
    region: 'us-east1',
    role: 'relay',
    status: 'offline',
    latencyMs: 999,
    cpuPercent: 0,
    memoryGb: 8,
    abiTarget: 'JSONJava',
    activeCommand: 'idle',
    buildsCompleted: 1,
    lastHeartbeatAt: '2026-12-10T05:00:00.000Z',
  },
];

test('computeClusterSummary excludes offline nodes from avgLatencyMs', () => {
  const summary = computeClusterSummary(SAMPLE_NODES);
  assert.equal(summary.totalNodes, 3);
  assert.equal(summary.onlineNodes, 1);
  assert.equal(summary.buildingNodes, 1);
  assert.equal(summary.avgLatencyMs, 30);
  assert.equal(summary.avgCpuPercent, 40);
});

test('validateNewNodeInput rejects empty or invalid roles and accepts valid payload', () => {
  const invalidName = validateNewNodeInput({name: 'a', region: 'us-west2', role: 'builder', abiTarget: 'arm64-v8a'});
  assert.equal(invalidName.ok, false);

  const invalidRole = validateNewNodeInput({name: 'node-x', region: 'us-west2', role: 'invalid', abiTarget: 'arm64-v8a'});
  assert.equal(invalidRole.ok, false);

  const valid = validateNewNodeInput({
    name: '  ndk-worker-09 ',
    region: 'us-west2',
    role: 'docker',
    abiTarget: 'arm64-v8a',
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.name, 'ndk-worker-09');
    assert.equal(valid.value.role, 'docker');
  }
});

test('filterNodes filters by role, status, and search query', () => {
  assert.equal(filterNodes(SAMPLE_NODES, 'openssl', 'all', '').length, 1);
  assert.equal(filterNodes(SAMPLE_NODES, 'all', 'offline', '').length, 1);
  assert.equal(filterNodes(SAMPLE_NODES, 'all', 'all', 'arm64').length, 1);
});
