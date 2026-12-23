import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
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
const journalPath = () => join(state, 'publication.json');
const ids = new Set([
  ...library.glyphs.flatMap(({ id, variants }) =>
    Array.from({ length: variants }, (_, variant) => `glyph:${id}:${variant}`)
  ),
  ...orkGlyphRoles.map(([, [role]]) => `model:${role}`)
]);
const drukhariPath = new URL('../weapon-icons/drukhari-symbols.json', import.meta.url);
const drukhariSymbols = existsSync(drukhariPath)
  ? JSON.parse(readFileSync(drukhariPath, 'utf8'))
  : {};

function validLegacySymbol(value) {
  if (typeof value === 'string' && ids.has(value)) return true;
  const pair = typeof value === 'string' ? value.split('|') : value;
  return (
    Array.isArray(pair) &&
    pair.length === 2 &&
    (pair[0] === 'default' || ids.has(pair[0])) &&
    ids.has(pair[1])
  );
}
function validAssignments(document) {
  if (
    document?.version !== 1 ||
    !document.models ||
    !document.weapons ||
    Object.keys(document).some(
      (key) => !['version', 'models', 'weapons', 'drukhariModels', 'unitGroups'].includes(key)
    )
  )
    return false;
  return ['models', 'weapons'].every((group) => {
    const map = document[group];
    return (
      map &&
      typeof map === 'object' &&
      !Array.isArray(map) &&
      Object.entries(map).every(
        ([key, value]) =>
          key &&
          key.length <= 160 &&
          key === key.trim().toLowerCase() &&
          !(key in Object.prototype) &&
          !/[\x00-\x1f]/.test(key) &&
          (group === 'weapons' || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) &&
          validLegacySymbol(value)
      )
    );
  });
}

function validOptionalLegacy(document) {
  if (document.drukhariModels !== undefined) {
    if (
      !document.drukhariModels ||
      typeof document.drukhariModels !== 'object' ||
      Array.isArray(document.drukhariModels) ||
      Object.entries(document.drukhariModels).some(
        ([key, value]) =>
          !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key) ||
          typeof value !== 'string' ||
          !Object.hasOwn(drukhariSymbols, value)
      )
    )
      return false;
  }
  if (document.unitGroups !== undefined) {
    if (
      !document.unitGroups ||
      typeof document.unitGroups !== 'object' ||
      Array.isArray(document.unitGroups) ||
      Object.entries(document.unitGroups).some(
        ([key, value]) => !/^\d{1,20}$/.test(key) || typeof value !== 'boolean'
      )
    )
      return false;
  }
  return true;
}

function readLegacy() {
  if (!existsSync(file)) return { version: 1, models: {}, weapons: {} };
  const value = JSON.parse(readFileSync(file, 'utf8'));
  if (!validAssignments(value) || !validOptionalLegacy(value))
    throw new Error(
      'Invalid legacy assignments. Repair assignments.json and restart to retry import.'
    );
  return value;
}

function legacyValues() {
  const legacy = readLegacy();
  const toCell = (value) => (Array.isArray(value) ? value.join('|') : value);
  return Object.fromEntries([
    ...Object.entries(legacy.models).map(([key, value]) => [`model:${key}`, toCell(value)]),
    ...Object.entries(legacy.weapons).map(([key, value]) => [`weapon:${key}`, toCell(value)]),
    ...Object.entries(legacy.drukhariModels || {}).map(([key, value]) => [
      `drukhari:${key}`,
      value
    ]),
    ...Object.entries(legacy.unitGroups || {}).map(([key, value]) => [
      `group:${key}`,
      String(value)
    ])
  ]);
}

function bootstrap() {
  return { version: 1, base: legacyValues(), packs: [] };
}

function canonical(book) {
  return `${JSON.stringify(book, null, 2)}\n`;
}
function etag(text) {
  return `"${createHash('sha256').update(text).digest('hex')}"`;
}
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
  } catch {
    return null;
  }
}
function writeText(path, text) {
  writeFileSync(path, text, { flag: 'w', flush: true });
}
function replaceText(path, text) {
  const temporary = path + '.' + process.pid + '.tmp';
  try {
    writeText(temporary, text);
    renameSync(temporary, path);
  } finally {
    rmSync(temporary, { force: true });
  }
}
function safeSnapshot(book) {
  try {
    replaceText(snapshotPath(), canonical(book));
  } catch {
    /* state may be unavailable in read-only mode */
  }
}
function readSnapshot() {
  try {
    return validateBook(JSON.parse(readFileSync(snapshotPath(), 'utf8')));
  } catch {
    return null;
  }
}

let book;
let activeDigest = null;
let externalInvalid = false;

// A rename is atomic for each file. The journal covers interruption between files.
function recoverPublication() {
  if (!existsSync(journalPath())) return;
  const { before, targetDigest } = JSON.parse(readFileSync(journalPath(), 'utf8'));
  if (
    typeof targetDigest !== 'string' ||
    !/^[a-f0-9]{64}$/.test(targetDigest) ||
    (before !== null && (!before || tableNames.some((name) => typeof before[name] !== 'string')))
  ) {
    throw new Error('Invalid publication journal');
  }
  if (validFiles(configuration)?.digest !== targetDigest) {
    if (before) validateBook(decodeBook(before));
    for (const name of tableNames) {
      const path = join(configuration, name);
      if (before) replaceText(path, before[name]);
      else rmSync(path, { force: true });
    }
  }
  rmSync(journalPath());
}
function persist(candidate, currentFiles = null) {
  const files = encodeBook(validateBook(candidate));
  const stagedBook = validateBook(decodeBook(files));
  const targetDigest = digest(files);
  const before = currentFiles || validFiles(configuration)?.files || null;
  if (before && targetDigest !== digest(before)) {
    replaceText(previousPath(), canonical(validateBook(decodeBook(before))));
  }
  replaceText(journalPath(), JSON.stringify({ before, targetDigest }));
  try {
    for (const name of tableNames) {
      if (files[name] !== before?.[name]) replaceText(join(configuration, name), files[name]);
    }
    if (validFiles(configuration)?.digest !== targetDigest)
      throw new Error('Published files failed verification');
    rmSync(journalPath());
  } catch (error) {
    recoverPublication();
    throw error;
  }
  safeSnapshot(stagedBook);
  activeDigest = targetDigest;
  externalInvalid = false;
  return stagedBook;
}

function loadBook() {
  mkdirSync(configuration, { recursive: true });
  mkdirSync(state, { recursive: true });
  try {
    recoverPublication();
  } catch {
    // Leave the journal and files intact for the operator. A valid-looking
    // partial CSV update is less trustworthy than the last published snapshot.
    book =
      readSnapshot() ??
      validFiles(configuration)?.book ??
      validFiles(seedConfiguration)?.book ??
      bootstrap();
    externalInvalid = true;
    console.error(
      'Cannot recover publication.json. Shared configuration is read-only until recovery.'
    );
    return;
  }
  const configured = validFiles(configuration);
  if (configured) {
    book = configured.book;
    activeDigest = configured.digest;
    const marker = join(state, 'legacy-imported');
    if (!existsSync(marker)) {
      const merged = { ...book, base: { ...legacyValues(), ...book.base } };
      try {
        if (canonical(merged) !== canonical(book)) book = persist(merged, configured.files);
        writeText(marker, '1\n');
      } catch {
        /* read-only config remains usable */
      }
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
  const merged = !existsSync(marker)
    ? { ...initial, base: { ...legacyValues(), ...initial.base } }
    : initial;
  try {
    book = persist(merged);
    writeText(marker, '1\n');
  } catch {
    book = merged;
    activeDigest = seeded?.digest || null;
  }
}

function refreshExternal() {
  if (existsSync(journalPath())) return false;
  const configured = validFiles(configuration);
  if (configured) {
    externalInvalid = false;
    if (configured.digest !== activeDigest) {
      if (book) replaceText(previousPath(), canonical(book));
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
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    ETag: etag(text)
  });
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
  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw Object.assign(new Error('invalid JSON'), { status: 400 });
  }
}
function projectedAssignments() {
  const models = {};
  const weapons = {};
  const drukhariModels = {};
  const unitGroups = {};
  const toLegacy = (value) => (value.includes('|') ? value.split('|') : value);
  for (const [key, value] of Object.entries(book.base)) {
    if (key.startsWith('model:')) models[key.slice(6)] = toLegacy(value);
    if (key.startsWith('weapon:')) weapons[key.slice(7)] = toLegacy(value);
    if (key.startsWith('drukhari:')) drukhariModels[key.slice(9)] = value;
    if (key.startsWith('group:')) unitGroups[key.slice(6)] = value === 'true';
  }
  return {
    version: 1,
    models,
    weapons,
    ...(Object.keys(drukhariModels).length ? { drukhariModels } : {}),
    ...(Object.keys(unitGroups).length ? { unitGroups } : {})
  };
}

loadBook();
async function handle(request, response) {
  if (request.url === '/health' && request.method === 'GET') {
    reply(response, 200, '{}');
    return;
  }
  if (request.url === '/api/configuration/previous' && request.method === 'GET') {
    if (!existsSync(previousPath())) {
      reply(response, 404, { status: 404 });
      return;
    }
    reply(response, 200, readFileSync(previousPath(), 'utf8'));
    return;
  }
  if (request.url === '/api/configuration' && request.method === 'GET') {
    refreshExternal();
    reply(response, 200, canonical(book));
    return;
  }
  if (request.url === '/api/configuration' && request.method === 'PUT') {
    if (request.headers.origin !== `http://${request.headers.host}`) {
      reply(response, 403, { status: 403 });
      return;
    }
    if (request.headers['content-type']?.split(';')[0] !== 'application/json') {
      reply(response, 415, { status: 415 });
      return;
    }
    if (!request.headers['if-match']) {
      reply(response, 428, { status: 428 });
      return;
    }
    let candidate;
    try {
      candidate = validateBook(await body(request));
    } catch (error) {
      reply(response, error.status || 400, { status: error.status || 400, error: error.message });
      return;
    }
    if (existsSync(journalPath()) || !refreshExternal() || externalInvalid) {
      reply(response, 409, {
        status: 409,
        error: existsSync(journalPath())
          ? 'Shared configuration requires journal recovery'
          : 'Configuration files changed externally and are invalid'
      });
      return;
    }
    if (request.headers['if-match'] !== etag(canonical(book))) {
      reply(response, 412, { status: 412 });
      return;
    }
    try {
      book = persist(candidate, validFiles(configuration)?.files || null);
      reply(response, 200, canonical(book));
    } catch (error) {
      reply(response, 500, { status: 500, error: 'Configuration was not published' });
    }
    return;
  }
  if (request.url === '/api/symbol-assignments' && request.method === 'GET') {
    refreshExternal();
    reply(response, 200, projectedAssignments());
    return;
  }
  if (request.url === '/api/symbol-assignments') {
    reply(response, 410, { status: 410, error: 'Use /api/configuration' });
    return;
  }
  reply(response, 404, { status: 404 });
}
http
  .createServer((request, response) =>
    handle(request, response).catch((error) =>
      reply(response, error.status || 500, { error: error.message })
    )
  )
  .listen(port, () => console.log(`symbol-store listening on ${port}`));
