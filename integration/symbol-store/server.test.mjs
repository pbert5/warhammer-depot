import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const root = new URL('./', import.meta.url).pathname;

async function startServer() {
  const dir = await mkdtemp(join(tmpdir(), 'depot-symbol-store-'));
  const configuration = join(dir, 'configuration');
  const state = join(dir, 'state');
  await mkdir(configuration);
  await mkdir(state);
  await writeFile(join(dir, 'assignments.json'), JSON.stringify({ version: 1, models: {}, weapons: {} }));
  const port = 18000 + Math.floor(Math.random() * 1000);
  const child = spawn(process.execPath, [join(root, 'server.mjs')], {
    env: { ...process.env, PORT: String(port), ASSIGNMENTS_FILE: join(dir, 'assignments.json'), CONFIGURATION_DIR: configuration, STATE_DIR: state },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start')), 3000);
    child.stdout.on('data', (chunk) => { if (chunk.toString().includes('listening')) { clearTimeout(timer); resolve(); } });
    child.stderr.on('data', (chunk) => { if (chunk.toString().includes('listening')) { clearTimeout(timer); resolve(); } });
    child.once('error', reject);
  });
  const url = `http://127.0.0.1:${port}`;
  return { dir, url, stop: () => child.kill('SIGTERM') };
}

test('bootstraps a v1 workbook and supports a conditional CSV-backed PUT', async (t) => {
  const app = await startServer();
  t.after(app.stop);
  const first = await fetch(`${app.url}/api/configuration`);
  assert.equal(first.status, 200);
  const book = await first.json();
  assert.equal(book.version, 1);
  assert.match(first.headers.get('etag'), /^"[a-f0-9]+"$/);

  const changed = structuredClone(book);
  changed.base.textScale = '110';
  const saved = await fetch(`${app.url}/api/configuration`, {
    method: 'PUT',
    headers: { Origin: app.url, 'Content-Type': 'application/json', 'If-Match': first.headers.get('etag') },
    body: JSON.stringify(changed),
  });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).base.textScale, '110');
  const stale = await fetch(`${app.url}/api/configuration`, {
    method: 'PUT', headers: { Origin: app.url, 'Content-Type': 'application/json', 'If-Match': first.headers.get('etag') }, body: JSON.stringify(book),
  });
  assert.equal(stale.status, 412);
});

test('rejects an invalid workbook without changing the last good snapshot', async (t) => {
  const app = await startServer();
  t.after(app.stop);
  const before = await fetch(`${app.url}/api/configuration`);
  const invalid = await fetch(`${app.url}/api/configuration`, {
    method: 'PUT', headers: { Origin: app.url, 'Content-Type': 'application/json', 'If-Match': before.headers.get('etag') }, body: JSON.stringify({ version: 99 }),
  });
  assert.equal(invalid.status, 400);
  const after = await fetch(`${app.url}/api/configuration`);
  assert.equal(after.status, 200);
  assert.deepEqual(await after.json(), await before.json());
});

test('recovers the previous valid generation after an interrupted staged save', async (t) => {
  const app = await startServer();
  t.after(app.stop);
  const first = await fetch(`${app.url}/api/configuration`);
  const book = await first.json();
  await writeFile(join(app.dir, 'state', 'configuration.pending.json'), JSON.stringify({ version: 1, base: { textScale: 'broken' }, packs: [] }));
  const second = await fetch(`${app.url}/api/configuration`);
  assert.equal(second.status, 200);
  assert.deepEqual(await second.json(), book);
});
