import { createHash } from 'node:crypto';
import {
  existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import http from 'node:http';
import { decodeBook, encodeBook } from '../configuration/csv.ts';
import { validateBook } from '../configuration/schema.ts';
import library from '../weapon-icons/ork-glyphs.ts';
import { orkGlyphRoles } from '../unit-art/ork-roles.ts';

const file = process.env.ASSIGNMENTS_FILE || '/data/assignments.json';
const configuration = process.env.CONFIGURATION_DIR || '/configuration';
const seedConfiguration = process.env.CONFIGURATION_SEED_DIR || '/app/seeds/configuration';
const state = process.env.STATE_DIR || '/state';
const port = Number(process.env.PORT || 8787);
const tableNames = ['manifest.json', 'packs.csv', 'values.csv'];
const snapshotPath = () => join(state, 'configuration.snapshot.json');
const previousPath = () => join(state, 'configuration.previous.json');
const metadataPath = () => join(state, 'configuration.metadata.json');
const ids = new Set([
  ...library.glyphs.flatMap(({ id, variants }) => Array.from({ length: variants }, (_, variant) => `glyph:${id}:${variant}`)),
  ...orkGlyphRoles.map(([, [role]]) => `model:${role}`),
]);

function validAssignments(document) {
  if (document?.version !== 1 || Object.keys(document).length !== 3) return false;
  return ['models', 'weapons'].every((group) => {
    const map = document[group];
    return map && typeof map === 'object' && !Array.isArray(map) && Object.entries(map).every(([key, value]) =>
      key && key.length <= 160 && key === key.trim().toLowerCase() && !(key in Object.prototype) &&
      !/[\x00-\x1f]/.test(key) && (group === 'weapons' || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) && ids.has(value));
  });
}

function readLegacy() {
  try {
    const value = JSON.parse(readFileSync(file, 'utf8'));
    if (validAssignments(value)) return value;
  } catch { /* legacy data is optional */ }
  return { version: 1, models: {}, weapons: {} };
}

function legacyValues() {
  const legacy = readLegacy();
  return Object.fromEntries([
    ...Object.entries(legacy.models).map(([key, value]) => [`model:${key}`, value]),
    ...Object.entries(legacy.weapons).map(([key, value]) => [`weapon:${key}`, value]),
  ]);
}

function bootstrap() {
  return { version: 1, base: legacyValues(), packs: [] };
}

function canonical(book) { return `${JSON.stringify(book, null, 2)}\n`; }
function etag(text) { return `"${createHash('sha256').update(text).digest('hex')}"`; }
function digest(files) {
  const hash = createHash('sha256');
  for (const name of tableNames) hash.update(name).update('\0').update(files[name]);
  return hash.digest('hex');
}
function readFiles(directory) {
  const files = {};
  for (const name of tableNames) files[name] = readFileSync(join(directory, name), 'utf8');
  return files;
}
function validFiles(directory) {
  try {
    const files = readFiles(directory);
    return { files, book: validateBook(decodeBook(files)), digest: digest(files) };
  } catch { return null; }
}
function writeText(path, text) { writeFileSync(path, text, { flag: 'w', flush: true }); }
function safeSnapshot(book) {
  try { writeText(snapshotPath(), canonical(book)); } catch { /* state may be unavailable in read-only mode */ }
}
function readSnapshot() {
  try { return validateBook(JSON.parse(readFileSync(snapshotPath(), 'utf8'))); } catch { return null; }
}

let book;
let activeDigest = null;
let externalInvalid = false;

function persist(candidate, currentFiles = null) {
  const checked = validateBook(candidate);
  const files = encodeBook(checked);
  const staged = join(state, `configuration.${process.pid}.${Date.now()}.staging`);
  mkdirSync(staged, { recursive: true });
  try {
    for (const name of tableNames) writeText(join(staged, name), files[name]);
    const stagedBook = validateBook(decodeBook(readFiles(staged)));
    const stagedDigest = digest(files);
    const before = currentFiles || validFiles(configuration)?.files || null;
    if (!existsSync(previousPath())) {
      writeText(previousPath(), canonical(before ? validateBook(decodeBook(before)) : stagedBook));
    }

    const replaced = [];
    for (const name of tableNames) {
      const target = join(configuration, name);
      const temporary = `${target}.${process.pid}.${Date.now()}.tmp`;
      writeText(temporary, files[name]);
      renameSync(temporary, target);
      replaced.push(name);
    }
    try {
      safeSnapshot(stagedBook);
      writeText(metadataPath(), JSON.stringify({ version: 1, digest: stagedDigest }) + '\n');
    } catch { /* CSV generation is already committed and remains recoverable */ }
    activeDigest = stagedDigest;
    externalInvalid = false;
    return stagedBook;
  } catch (error) {
    // Restore every file that was replaced before reporting the failed publish.
    for (const name of replaced) {
      const target = join(configuration, name);
      if (currentFiles?.[name] != null) {
        try { writeText(target, currentFiles[name]); } catch { /* best effort */ }
      } else {
        try { rmSync(target, { force: true }); } catch { /* best effort */ }
      }
    }
    throw error;
  } finally {
    rmSync(staged, { recursive: true, force: true });
  }
}

function loadBook() {
  mkdirSync(configuration, { recursive: true });
  mkdirSync(state, { recursive: true });
  const configured = validFiles(configuration);
  if (configured) {
    book = configured.book;
    activeDigest = configured.digest;
    const marker = join(state, 'legacy-imported');
    if (!existsSync(marker)) {
      const merged = { ...book, base: { ...book.base, ...legacyValues() } };
      try { book = persist(merged, configured.files); writeText(marker, '1\n'); } catch { /* read-only config remains usable */ }
    }
    safeSnapshot(book);
    return;
  }
  const snapshot = readSnapshot();
  const configPresent = tableNames.some((name) => existsSync(join(configuration, name)));
  if (configPresent) {
    if (snapshot) {
      book = snapshot;
    } else {
      const fallback = validFiles(seedConfiguration);
      book = fallback?.book || bootstrap();
    }
    externalInvalid = true;
    return;
  }
  const seeded = validFiles(seedConfiguration);
  const initial = seeded?.book || bootstrap();
  // Import the legacy JSON once, preserving all seeded shared packs and rows.
  const marker = join(state, 'legacy-imported');
  const merged = !existsSync(marker) ? { ...initial, base: { ...initial.base, ...legacyValues() } } : initial;
  try {
    book = persist(merged);
    writeText(marker, '1\n');
  } catch {
    book = merged;
    activeDigest = seeded?.digest || null;
  }
}

function refreshExternal() {
  const configured = validFiles(configuration);
  if (configured) {
    if (activeDigest && configured.digest !== activeDigest) {
      book = configured.book;
      activeDigest = configured.digest;
      externalInvalid = false;
      safeSnapshot(book);
    }
    return true;
  }
  if (tableNames.some((name) => existsSync(join(configuration, name)))) {
    externalInvalid = true;
    return false;
  }
  return true;
}

function reply(response, status, body) {
  const text = typeof body === 'string' ? body : JSON.stringify(body);
  response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ETag: etag(text) });
  response.end(text);
}
async function body(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 1024 * 1024) throw Object.assign(new Error('too large'), { status: 413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw Object.assign(new Error('invalid JSON'), { status: 400 }); }
}
function projectedAssignments() {
  const models = {};
  const weapons = {};
  for (const [key, value] of Object.entries(book.base)) {
    if (key.startsWith('model:')) models[key.slice(6)] = value;
    if (key.startsWith('weapon:')) weapons[key.slice(7)] = value;
  }
  return { version: 1, models, weapons };
}

loadBook();
async function handle(request, response) {
  if (request.url === '/health' && request.method === 'GET') { reply(response, 200, '{}'); return; }
  if (request.url === '/api/configuration/previous' && request.method === 'GET') {
    if (!existsSync(previousPath())) { reply(response, 404, { status: 404 }); return; }
    reply(response, 200, readFileSync(previousPath(), 'utf8')); return;
  }
  if (request.url === '/api/configuration' && request.method === 'GET') {
    refreshExternal(); reply(response, 200, canonical(book)); return;
  }
  if (request.url === '/api/configuration' && request.method === 'PUT') {
    if (request.headers.origin !== `http://${request.headers.host}`) { reply(response, 403, { status: 403 }); return; }
    if (request.headers['content-type']?.split(';')[0] !== 'application/json') { reply(response, 415, { status: 415 }); return; }
    if (!request.headers['if-match']) { reply(response, 428, { status: 428 }); return; }
    let candidate;
    try { candidate = validateBook(await body(request)); } catch (error) { reply(response, error.status || 400, { status: error.status || 400, error: error.message }); return; }
    if (!refreshExternal() || externalInvalid) { reply(response, 409, { status: 409, error: 'Configuration files changed externally and are invalid' }); return; }
    if (request.headers['if-match'] !== etag(canonical(book))) { reply(response, 412, { status: 412 }); return; }
    try { book = persist(candidate, validFiles(configuration)?.files || null); reply(response, 200, canonical(book)); } catch (error) { reply(response, 500, { status: 500, error: 'Configuration was not published' }); }
    return;
  }
  if (request.url === '/api/symbol-assignments' && request.method === 'GET') { reply(response, 200, projectedAssignments()); return; }
  if (request.url === '/api/symbol-assignments') { reply(response, 410, { status: 410, error: 'Use /api/configuration' }); return; }
  reply(response, 404, { status: 404 });
}
http.createServer((request, response) => handle(request, response).catch((error) => reply(response, error.status || 500, { error: error.message }))).listen(port, () => console.log(`symbol-store listening on ${port}`));
