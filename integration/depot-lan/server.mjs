import http from 'node:http';
import net from 'node:net';
import fs from 'node:fs/promises';
import path from 'node:path';

const LAN_ADDRESS = process.env.DEPOT_LAN_IPV4_ADDR || '';
const LISTEN_ADDRESS = process.env.DEPOT_LAN_LISTEN_ADDR || LAN_ADDRESS;
// Only the LAN relay and its inspection container share this socket.
const INSPECTION_SOCKET = process.env.DEPOT_LAN_INSPECTION_SOCKET;
const UPSTREAM_HOST = process.env.DEPOT_LAN_UPSTREAM_HOST || '127.0.0.1';
const LAN_PORT = Number(process.env.DEPOT_PORT || 19096);
const UPSTREAM_PORT = Number(process.env.DEPOT_LAN_UPSTREAM_PORT || 19098);
const CONTROL_SOCKET = process.env.DEPOT_LAN_CONTROL_SOCKET || '/run/depot-lan/control.sock';
const STATE_FILE = process.env.DEPOT_LAN_STATE_FILE || '/state/enabled';
const allowedOrigins = String(process.env.DEPOT_LAN_CONTROL_ORIGINS || '')
  .split(/[\s,]+/)
  .map((value) => value.trim())
  .filter(Boolean);

const expectedHosts = new Map();

const sockets = new Set();
let lanServer = null;
let enabled = false;
let changeQueue = Promise.resolve();

const validateConfiguration = () => {
  if (INSPECTION_SOCKET !== undefined && INSPECTION_SOCKET !== '/run/depot-protection/nginx.sock') {
    throw new Error('Invalid LAN inspection socket');
  }
  const [first, second] = LAN_ADDRESS.split('.').map(Number);
  const privateAddress = first === 10 || (first === 172 && second >= 16 && second <= 31)
    || (first === 192 && second === 168);
  if (!net.isIPv4(LAN_ADDRESS) || !privateAddress) {
    throw new Error('DEPOT_LAN_IPV4_ADDR must be an explicit private IPv4 address');
  }
  for (const origin of allowedOrigins) {
    const url = new URL(origin);
    if (!['http:', 'https:'].includes(url.protocol) || url.origin !== origin) {
      throw new Error(`Invalid Depot control origin ${origin}`);
    }
    expectedHosts.set(origin, url.host);
  }
  if (!expectedHosts.size) throw new Error('DEPOT_LAN_CONTROL_ORIGINS must contain an origin');
  for (const [name, value] of [['DEPOT_PORT', LAN_PORT], ['DEPOT_LAN_UPSTREAM_PORT', UPSTREAM_PORT]]) {
    if (!Number.isInteger(value) || value < 1 || value > 65535) throw new Error(`${name} must be a valid TCP port`);
  }
};

const json = (response, status, body) => {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store'
  });
  response.end(JSON.stringify(body));
};

const accessStatus = () => ({ enabled, url: enabled ? `http://${LAN_ADDRESS}:${LAN_PORT}` : null });

const closeLanServer = async () => {
  const server = lanServer;
  lanServer = null;
  enabled = false;
  for (const socket of sockets) socket.destroy();
  sockets.clear();
  if (!server) return;
  await new Promise((resolve) => server.close(resolve));
};

const openLanServer = async () => {
  if (lanServer) return;
  const server = net.createServer((client) => {
    sockets.add(client);
    client.once('close', () => sockets.delete(client));
    if (INSPECTION_SOCKET && (!net.isIPv4(client.remoteAddress) || !net.isIPv4(client.localAddress))) {
      client.destroy();
      return;
    }
    const upstream = net.createConnection(INSPECTION_SOCKET
      ? { path: INSPECTION_SOCKET }
      : { host: UPSTREAM_HOST, port: UPSTREAM_PORT });
    sockets.add(upstream);
    upstream.once('close', () => sockets.delete(upstream));
    if (INSPECTION_SOCKET) {
      // Queue the trusted peer identity before any bytes from the client.
      upstream.write(`PROXY TCP4 ${client.remoteAddress} ${client.localAddress} ${client.remotePort} ${client.localPort}\r\n`);
    }
    client.pipe(upstream);
    upstream.pipe(client);
    const fail = () => {
      client.destroy();
      upstream.destroy();
    };
    client.once('error', fail);
    upstream.once('error', fail);
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(LAN_PORT, LISTEN_ADDRESS, resolve);
  }).catch((error) => {
    server.close();
    throw error;
  });
  lanServer = server;
  enabled = true;
};

const readPersistedState = async () => {
  try {
    return (await fs.readFile(STATE_FILE, 'utf8')).trim() === 'enabled';
  } catch (error) {
    if (error.code === 'ENOENT') return false;
    throw error;
  }
};

const persistState = async (next) => {
  const directory = path.dirname(STATE_FILE);
  await fs.mkdir(directory, { recursive: true });
  const temporary = `${STATE_FILE}.${process.pid}.tmp`;
  await fs.writeFile(temporary, next ? 'enabled\n' : 'disabled\n', { mode: 0o600 });
  await fs.rename(temporary, STATE_FILE);
};

const setEnabled = async (next) => {
  const previous = Boolean(lanServer && enabled);
  if (next === previous) return;
  if (next) await openLanServer();
  else await closeLanServer();
  try {
    await persistState(next);
  } catch (error) {
    if (previous) await openLanServer();
    else await closeLanServer();
    throw error;
  }
};

const readBody = async (request) => {
  let body = '';
  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1024) throw Object.assign(new Error('request body too large'), { status: 413 });
  }
  return body;
};

const control = http.createServer(async (request, response) => {
  try {
    if (request.url !== '/api/depot-lan-access') return json(response, 404, { error: 'not found' });
    const host = request.headers.host;
    const origin = request.headers.origin;
    if (request.method === 'GET') {
      if (![...expectedHosts.values()].includes(host)) return json(response, 404, { error: 'not found' });
      await changeQueue;
      return json(response, 200, accessStatus());
    }
    if (request.method !== 'PUT') return json(response, 405, { error: 'method not allowed' });
    if (!host || expectedHosts.get(origin) !== host) {
      return json(response, 403, { error: 'request origin is not allowed' });
    }
    if (request.headers['content-type'] !== 'application/json') {
      return json(response, 415, { error: 'content-type must be application/json' });
    }
    let body;
    try {
      body = JSON.parse(await readBody(request));
    } catch (error) {
      return json(response, error.status || 400, { error: 'request body must be valid JSON' });
    }
    if (!body || typeof body.enabled !== 'boolean' || Object.keys(body).length !== 1) {
      return json(response, 400, { error: 'body must contain exactly one boolean enabled field' });
    }
    try {
      const operation = changeQueue.then(async () => {
        await setEnabled(body.enabled);
        return accessStatus();
      });
      changeQueue = operation.catch(() => {});
      return json(response, 200, await operation);
    } catch (error) {
      console.error('LAN access change failed:', error.message);
      return json(response, 503, { error: 'LAN access change failed' });
    }
  } catch (error) {
    return json(response, error.status || 500, { error: error.message || 'request failed' });
  }
});

export const start = async () => {
  validateConfiguration();
  enabled = false;
  if (await readPersistedState()) {
    try {
      await openLanServer();
    } catch (error) {
      await persistState(false);
      console.error(`LAN access remained disabled: ${error.message}`);
    }
  }
  await fs.mkdir(path.dirname(CONTROL_SOCKET), { recursive: true });
  await fs.rm(CONTROL_SOCKET, { force: true });
  await new Promise((resolve, reject) => {
    control.once('error', reject);
    control.listen(CONTROL_SOCKET, resolve);
  });
  await fs.chmod(CONTROL_SOCKET, 0o660);
  console.log(`Depot LAN control listening on ${CONTROL_SOCKET}`);
};

if (import.meta.url === `file://${process.argv[1]}`) {
  start().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
