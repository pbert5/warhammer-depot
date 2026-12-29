import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import test from 'node:test';
import { mkdtemp, rm, stat } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';

const request = (socketPath, method, body, headers = {}) => new Promise((resolve, reject) => {
  const request = http.request({ socketPath, path: '/api/depot-lan-access', method, headers }, (response) => {
    let output = '';
    response.on('data', (chunk) => { output += chunk; });
    response.on('end', () => resolve({ status: response.statusCode, body: JSON.parse(output) }));
  });
  request.once('error', reject);
  request.setTimeout(2000, () => { request.destroy(); reject(new Error('control request timed out')); });
  if (body) request.end(body); else request.end();
});

test('LAN access defaults off and can be toggled through the guarded control socket', { timeout: 8000 }, async () => {
  const lanAddress = Object.values(os.networkInterfaces()).flat()
    .find(({ address, family, internal }) => family === 'IPv4' && !internal
      && /^(10\.|172\.(1[6-9]|2[0-9]|3[01])\.|192\.168\.)/.test(address))?.address;
  assert.ok(lanAddress, 'test container needs a private bridge address');
  const directory = await mkdtemp(path.join(os.tmpdir(), 'depot-lan-'));
  const socketPath = path.join(directory, 'control.sock');
  const statePath = path.join(directory, 'enabled');
  const upstream = http.createServer((_request, response) => response.end('ok'));
  await new Promise((resolve) => upstream.listen(0, '127.0.0.1', resolve));
  const upstreamPort = upstream.address().port;
  const lanPort = await new Promise((resolve) => {
    const probe = net.createServer();
    probe.listen(0, lanAddress, () => { const port = probe.address().port; probe.close(() => resolve(port)); });
  });
  const child = spawn(process.execPath, [fileURLToPath(new URL('./server.mjs', import.meta.url))], {
    env: {
      ...process.env,
      DEPOT_LAN_IPV4_ADDR: lanAddress,
      DEPOT_LAN_LISTEN_ADDR: '0.0.0.0',
      DEPOT_LAN_UPSTREAM_HOST: 'localhost',
      DEPOT_PORT: String(lanPort),
      DEPOT_LAN_UPSTREAM_PORT: String(upstreamPort),
      DEPOT_LAN_CONTROL_ORIGINS: 'http://127.0.0.1:19096',
      DEPOT_LAN_CONTROL_SOCKET: socketPath,
      DEPOT_LAN_STATE_FILE: statePath
    },
    stdio: ['ignore', 'ignore', 'pipe']
  });
  try {
    for (let i = 0; i < 50; i += 1) {
      try { await stat(socketPath); break; } catch { await new Promise((resolve) => setTimeout(resolve, 20)); }
    }
    const headers = { host: '127.0.0.1:19096' };
    const writeHeaders = { ...headers, origin: 'http://127.0.0.1:19096', 'content-type': 'application/json' };
    const lanUrl = 'http://' + lanAddress + ':' + lanPort;
    assert.deepEqual((await request(socketPath, 'GET', null, headers)).body, { enabled: false, url: null });
    await assert.rejects(fetch(lanUrl, { signal: AbortSignal.timeout(2000) }));
    const payload = JSON.stringify({ enabled: true });
    assert.deepEqual((await request(socketPath, 'PUT', payload, writeHeaders)).body, { enabled: true, url: lanUrl });
    assert.deepEqual((await request(socketPath, 'GET', null, headers)).body, { enabled: true, url: lanUrl });
    assert.equal(await (await fetch(lanUrl, { signal: AbortSignal.timeout(2000) })).text(), 'ok');
    assert.deepEqual((await request(socketPath, 'PUT', JSON.stringify({ enabled: false }), writeHeaders)).body, { enabled: false, url: null });
    await assert.rejects(fetch(lanUrl, { signal: AbortSignal.timeout(2000) }));
    assert.equal((await request(socketPath, 'PUT', payload, {
      origin: 'http://evil.invalid', host: '127.0.0.1:19096', 'content-type': 'application/json'
    })).status, 403);
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const exit = once(child, 'exit');
      child.kill('SIGTERM');
      await exit;
    }
    await new Promise((resolve) => {
      upstream.close(resolve);
      upstream.closeAllConnections();
    });
    await rm(directory, { recursive: true, force: true });
  }
});
