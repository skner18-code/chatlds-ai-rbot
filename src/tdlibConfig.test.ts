import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TDLIB_CONFIG,
  generateBuildCommands,
  getArtifactSummary,
} from './tdlibConfig';

test('generateBuildCommands generates default 4-script sequence', () => {
  const cmd = generateBuildCommands(DEFAULT_TDLIB_CONFIG);
  assert.match(cmd, /\.\/check-environment\.sh/);
  assert.match(cmd, /\.\/fetch-sdk\.sh/);
  assert.match(cmd, /\.\/build-openssl\.sh/);
  assert.match(cmd, /\.\/build-tdlib\.sh/);
});

test('generateBuildCommands supports JSONJava, c++_shared, and custom minApi', () => {
  const cmd = generateBuildCommands({
    ...DEFAULT_TDLIB_CONFIG,
    stl: 'c++_shared',
    tdlibInterface: 'JSONJava',
    minApi: 24,
  });
  assert.match(cmd, /\.\/build-tdlib\.sh '' '' '' 'c\+\+_shared' 'JSONJava' '24'/);
});

test('generateBuildCommands outputs Docker command with build args when enabled', () => {
  const cmd = generateBuildCommands({
    ...DEFAULT_TDLIB_CONFIG,
    useDocker: true,
    commitHash: 'abc123',
    tdlibInterface: 'JSON',
    sharedOpenSsl: false,
    stl: 'c++_static',
  });
  assert.equal(
    cmd,
    'docker build --build-arg COMMIT_HASH=abc123 --build-arg TDLIB_INTERFACE=JSON --output tdlib .'
  );
  const summary = getArtifactSummary({...DEFAULT_TDLIB_CONFIG, tdlibInterface: 'JSON'});
  assert.equal(summary.hasJavaBindings, false);
});

test('generateBuildCommands outputs exact OpenSSL 1.1.1 shared and JSONJava API 24 arm64-v8a commands', () => {
  const cmd = generateBuildCommands({
    ...DEFAULT_TDLIB_CONFIG,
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
  assert.match(cmd, /\.\/build-openssl\.sh '' '' '' '1\.1\.1' 'shared'/);
  assert.match(cmd, /\.\/build-tdlib\.sh '' '' '' 'c\+\+_shared' 'JSONJava' '24' 'arm64-v8a'/);
});

