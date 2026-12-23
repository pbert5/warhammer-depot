import test from 'node:test';
import assert from 'node:assert/strict';
import { chmod, cp, mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawn } from 'node:child_process';

const root = new URL('./', import.meta.url).pathname;

async function startServer({
  seed = false,
  interrupted = false,
  damaged = false,
  legacy = { version: 1, models: {}, weapons: {} },
  expectFailure = false,
  readonly = false
} = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'depot-symbol-store-'));
  const configuration = join(dir, 'configuration');
  const state = join(dir, 'state');
  await mkdir(configuration);
  await mkdir(state);
  await writeFile(join(dir, 'assignments.json'), JSON.stringify(legacy));
  const seedConfiguration = join(dir, 'seed');
  if (seed) {
    await cp(join(root, '../../data/configuration'), seedConfiguration, { recursive: true });
  }
  if (interrupted) {
    const before = {};
    for (const name of ['manifest.json', 'packs.csv', 'values.csv']) {
      before[name] = await readFile(join(seedConfiguration, name), 'utf8');
      await writeFile(join(configuration, name), before[name]);
    }
    await writeFile(
      join(state, 'publication.json'),
      JSON.stringify({ before, targetDigest: '0'.repeat(64) })
    );
    // A valid, partly written generation must not take priority over the journal.
    await writeFile(
      join(configuration, 'values.csv'),
      before['values.csv'] + 'base,base,textScale,131\n'
    );
  }
  if (damaged) await writeFile(join(state, 'publication.json'), '{}');
  if (readonly) await chmod(configuration, 0o555);
  const port = 18000 + Math.floor(Math.random() * 1000);
  const child = spawn(process.execPath, [join(root, 'server.mjs')], {
    env: {
      ...process.env,
      PORT: String(port),
      ASSIGNMENTS_FILE: join(dir, 'assignments.json'),
      CONFIGURATION_DIR: configuration,
      CONFIGURATION_SEED_DIR: seedConfiguration,
      STATE_DIR: state
    },
    stdio: ['ignore', 'pipe', 'pipe']
  });
  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('server did not start')), 3000);
    child.stdout.on('data', (chunk) => {
      if (chunk.toString().includes('listening')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.on('data', (chunk) => {
      if (chunk.toString().includes('listening')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.once('error', reject);
    child.once('exit', (code) => {
      clearTimeout(timer);
      if (expectFailure && code !== 0) resolve();
      else reject(new Error('server exited before listening'));
    });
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
    headers: {
      Origin: app.url,
      'Content-Type': 'application/json',
      'If-Match': first.headers.get('etag')
    },
    body: JSON.stringify(changed)
  });
  assert.equal(saved.status, 200);
  assert.equal((await saved.json()).base.textScale, '110');
  const stale = await fetch(`${app.url}/api/configuration`, {
    method: 'PUT',
    headers: {
      Origin: app.url,
      'Content-Type': 'application/json',
      'If-Match': first.headers.get('etag')
    },
    body: JSON.stringify(book)
  });
  assert.equal(stale.status, 412);
});

test('rejects an invalid workbook without changing the last good snapshot', async (t) => {
  const app = await startServer();
  t.after(app.stop);
  const before = await fetch(`${app.url}/api/configuration`);
  const invalid = await fetch(`${app.url}/api/configuration`, {
    method: 'PUT',
    headers: {
      Origin: app.url,
      'Content-Type': 'application/json',
      'If-Match': before.headers.get('etag')
    },
    body: JSON.stringify({ version: 99 })
  });
  assert.equal(invalid.status, 400);
  const after = await fetch(`${app.url}/api/configuration`);
  assert.equal(after.status, 200);
  assert.deepEqual(await after.json(), await before.json());
});

test('recovers the previous valid generation after an interrupted staged save', async (t) => {
  const app = await startServer({ seed: true, interrupted: true });
  t.after(app.stop);
  const response = await fetch(app.url + '/api/configuration');
  assert.equal(response.status, 200);
  const book = await response.json();
  assert.equal(book.base.textScale, undefined);
  assert.equal(book.packs.length, 2);
  assert.equal(
    await readFile(join(app.dir, 'configuration', 'values.csv'), 'utf8'),
    await readFile(join(app.dir, 'seed', 'values.csv'), 'utf8')
  );
  await assert.rejects(readFile(join(app.dir, 'state', 'publication.json')), { code: 'ENOENT' });
});

test('merges legacy assignments into seeded packs once and projects current assignments', async (t) => {
  const app = await startServer({
    seed: true,
    legacy: { version: 1, models: { boy: 'glyph:grot:0' }, weapons: {} }
  });
  t.after(app.stop);
  const response = await fetch(`${app.url}/api/configuration`);
  const book = await response.json();
  assert.equal(book.packs.length, 2);
  assert.equal(book.base['model:boy'], 'glyph:grot:0');
  const legacy = await fetch(`${app.url}/api/symbol-assignments`);
  assert.deepEqual((await legacy.json()).models.boy, 'glyph:grot:0');
});

test('preserves v1 tuple, default, and unit-group assignments through the API', async (t) => {
  const app = await startServer({
    seed: true,
    legacy: {
      version: 1,
      models: { boy: ['default', 'glyph:grot:0'] },
      weapons: { bigshoota: ['glyph:grot:0', 'glyph:boiler:0'] },
      drukhariModels: { raider: 'wych-cult' },
      unitGroups: { '000003861': false }
    }
  });
  t.after(app.stop);
  const book = await (await fetch(`${app.url}/api/configuration`)).json();
  assert.equal(book.base['model:boy'], 'default|glyph:grot:0');
  assert.equal(book.base['weapon:bigshoota'], 'glyph:grot:0|glyph:boiler:0');
  assert.equal(book.base['group:000003861'], 'false');
  const assignments = await (await fetch(`${app.url}/api/symbol-assignments`)).json();
  assert.deepEqual(assignments.models.boy, ['default', 'glyph:grot:0']);
  assert.deepEqual(assignments.weapons.bigshoota, ['glyph:grot:0', 'glyph:boiler:0']);
  assert.equal(assignments.drukhariModels.raider, 'wych-cult');
  assert.equal(assignments.unitGroups['000003861'], false);
});

test('only one concurrent save with the same ETag succeeds', async (t) => {
  const app = await startServer();
  t.after(app.stop);
  const initial = await fetch(`${app.url}/api/configuration`);
  const book = await initial.json();
  const headers = {
    Origin: app.url,
    'Content-Type': 'application/json',
    'If-Match': initial.headers.get('etag')
  };
  const a = structuredClone(book);
  a.base.textScale = '110';
  const b = structuredClone(book);
  b.base.textScale = '120';
  const results = await Promise.all(
    [a, b].map((candidate) =>
      fetch(`${app.url}/api/configuration`, {
        method: 'PUT',
        headers,
        body: JSON.stringify(candidate)
      })
    )
  );
  assert.deepEqual(results.map((result) => result.status).sort(), [200, 412]);
});

test('a read-only configuration directory keeps the last good book and rejects publication', async (t) => {
  const app = await startServer({ seed: true, readonly: true });
  t.after(app.stop);
  const initial = await fetch(`${app.url}/api/configuration`);
  const book = await initial.json();
  const changed = structuredClone(book);
  changed.base.textScale = '110';
  const response = await fetch(`${app.url}/api/configuration`, {
    method: 'PUT',
    headers: {
      Origin: app.url,
      'Content-Type': 'application/json',
      'If-Match': initial.headers.get('etag')
    },
    body: JSON.stringify(changed)
  });
  assert.equal(response.status, 500);
  assert.deepEqual(await (await fetch(`${app.url}/api/configuration`)).json(), book);
});

test('two publications retain the immediate predecessor and a corrected Git edit unblocks publication', async (t) => {
  const app = await startServer({ seed: true });
  t.after(app.stop);
  const url = app.url + '/api/configuration';
  const get = () => fetch(url);
  async function publish(textScale) {
    const response = await get();
    const book = await response.json();
    book.base.textScale = textScale;
    return fetch(url, {
      method: 'PUT',
      headers: {
        Origin: app.url,
        'Content-Type': 'application/json',
        'If-Match': response.headers.get('etag')
      },
      body: JSON.stringify(book)
    });
  }
  assert.equal((await publish('112')).status, 200);
  assert.equal((await publish('120')).status, 200);
  assert.equal((await (await fetch(url + '/previous')).json()).base.textScale, '112');
  const path = join(app.dir, 'configuration', 'values.csv');
  const valid = await readFile(path);
  await writeFile(path, 'invalid');
  assert.equal((await publish('115')).status, 409);
  await writeFile(path, valid);
  assert.equal((await publish('115')).status, 200);
});

test('preserves valid files and blocks writes when a journal is damaged', async (t) => {
  const app = await startServer({ seed: true, interrupted: true, damaged: true });
  t.after(app.stop);
  const url = app.url + '/api/configuration';
  const response = await fetch(url);
  const book = await response.json();
  assert.equal(book.base.textScale, '131');
  assert.equal(
    (
      await fetch(url, {
        method: 'PUT',
        headers: {
          Origin: app.url,
          'Content-Type': 'application/json',
          'If-Match': response.headers.get('etag')
        },
        body: JSON.stringify(book)
      })
    ).status,
    409
  );
  assert.equal(await readFile(join(app.dir, 'state', 'publication.json'), 'utf8'), '{}');
});

test('does not consume the migration marker or write tables on malformed legacy pairs', async (t) => {
  const app = await startServer({
    seed: true,
    expectFailure: true,
    legacy: { version: 1, models: { boy: ['model:nob', 'default'] }, weapons: {} }
  });
  t.after(app.stop);
  await assert.rejects(readFile(join(app.dir, 'state', 'legacy-imported')), { code: 'ENOENT' });
  await assert.rejects(readFile(join(app.dir, 'configuration', 'values.csv')), { code: 'ENOENT' });
});
