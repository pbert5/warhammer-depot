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
const ids = new Set([
  ...library.glyphs.flatMap(({ id, variants }) => Array.from({ length: variants }, (_, variant) => `glyph:${id}:${variant}`)),
  ...orkGlyphRoles.map(([, [role]]) => `model:${role}`),
]);

function validAssignments(document) {
  if (document?.version !== 1 || Object.keys(document).length !== 3) return false;
  return ['models', 'weapons'].every((group) => {
    const map = document[group];
    return map && typeof map === 'object' && !Array.isArray(map) && Object.entries(map).every(([key, value]) => key && key.length <= 160 && key === key.trim().toLowerCase() && !(key in Object.prototype) && !/[\x00-\x1f]/.test(key) && (group === 'weapons' || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) && ids.has(value));
  });
}
function textTag(text) { return `"${createHash('sha256').update(text).digest('hex')}"`; }
function json(book) { return JSON.stringify(book, null, 2) + '\n'; }
function reply(response, status, body) { const text = typeof body === 'string' ? body : JSON.stringify(body); response.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ETag: textTag(text) }); response.end(text); }
function readLegacy() { try { const value = JSON.parse(readFileSync(file, 'utf8')); if (validAssignments(value)) return value; } catch {} return { version: 1, models: {}, weapons: {} }; }
function bootstrap() { const legacy = readLegacy(); const base = {}; for (const [name, value] of Object.entries(legacy.models)) base[`model:${name}`] = value; for (const [name, value] of Object.entries(legacy.weapons)) base[`weapon:${name}`] = value; return { version: 1, base, packs: [] }; }
function persist(candidate, keepPrevious = true) {
  validateBook(candidate); mkdirSync(configuration, { recursive: true }); mkdirSync(state, { recursive: true });
  const snapshot = join(state, 'configuration.snapshot.json'); if (keepPrevious && existsSync(snapshot)) renameSync(snapshot, join(state, 'configuration.previous.json'));
  const files = encodeBook(candidate); const token = `${Date.now()}`; const staged = join(state, `configuration.${token}.staging`); mkdirSync(staged);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(staged, name), text, { flag: 'wx' });
  writeFileSync(snapshot, json(candidate));
  for (const [name, text] of Object.entries(files)) { const target = join(configuration, name); const temp = `${target}.${token}.tmp`; writeFileSync(temp, text, { flag: 'wx' }); renameSync(temp, target); }
  rmSync(staged, { recursive: true, force: true }); return candidate;
}
function loadBook() {
  mkdirSync(configuration, { recursive: true }); mkdirSync(state, { recursive: true });
  const snapshot = join(state, 'configuration.snapshot.json');
  if (existsSync(snapshot)) try { return validateBook(JSON.parse(readFileSync(snapshot, 'utf8'))); } catch {}
  for (const directory of [configuration, seedConfiguration]) try { const files = {}; for (const name of ['manifest.json', 'packs.csv', 'values.csv']) files[name] = readFileSync(join(directory, name), 'utf8'); const seeded = validateBook(decodeBook(files)); if (directory !== configuration) persist(seeded, false); return seeded; } catch {}
  const book = bootstrap(); persist(book, false); return book;
}
let book = loadBook();
async function body(request) { const chunks = []; let size = 0; for await (const chunk of request) { size += chunk.length; if (size > 1024 * 1024) throw Object.assign(new Error('too large'), { status: 413 }); chunks.push(chunk); } try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { throw Object.assign(new Error('invalid JSON'), { status: 400 }); } }
async function handle(request, response) {
  if (request.url === '/health' && request.method === 'GET') { reply(response, 200, '{}'); return; }
  if (request.url === '/api/configuration/previous' && request.method === 'GET') { const previous = join(state, 'configuration.previous.json'); if (!existsSync(previous)) { reply(response, 404, { status: 404 }); return; } reply(response, 200, readFileSync(previous, 'utf8')); return; }
  if (request.url === '/api/configuration' && request.method === 'GET') { reply(response, 200, json(book)); return; }
  if (request.url === '/api/configuration' && request.method === 'PUT') {
    if (request.headers.origin !== `http://${request.headers.host}` && request.headers.origin !== `http://127.0.0.1:${port}`) { reply(response, 403, { status: 403 }); return; }
    if (request.headers['content-type']?.split(';')[0] !== 'application/json') { reply(response, 415, { status: 415 }); return; }
    if (!request.headers['if-match']) { reply(response, 428, { status: 428 }); return; }
    if (request.headers['if-match'] !== textTag(json(book))) { reply(response, 412, { status: 412 }); return; }
    let candidate; try { candidate = validateBook(await body(request)); } catch (error) { reply(response, error.status || 400, { status: error.status || 400, error: error.message }); return; }
    book = persist(candidate); reply(response, 200, json(book)); return;
  }
  if (request.url === '/api/symbol-assignments') { if (request.method === 'GET') { reply(response, 200, readFileSync(file, 'utf8')); return; } reply(response, 410, { status: 410, error: 'Use /api/configuration' }); return; }
  reply(response, 404, { status: 404 });
}
http.createServer((request, response) => handle(request, response).catch((error) => reply(response, error.status || 500, { error: error.message }))).listen(port, () => console.log(`symbol-store listening on ${port}`));
