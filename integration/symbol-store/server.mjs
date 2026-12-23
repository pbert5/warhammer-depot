import { createHash, randomUUID } from 'node:crypto';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import library from './ork-glyphs.ts';
import { orkGlyphRoles } from './ork-roles.ts';
import drukhariSymbols from './drukhari-symbols.json' with { type: 'json' };

const file = '/data/assignments.json';
const ids = new Set([
  ...library.glyphs.flatMap(({ id, variants }) =>
    Array.from({ length: variants }, (_, variant) => `glyph:${id}:${variant}`)),
  ...orkGlyphRoles.map(([, [role]]) => `model:${role}`)
]);

function valid(document) {
  if (document?.version !== 1 ||
      Object.keys(document).some((key) => !['version', 'models', 'weapons', 'drukhariModels', 'unitGroups'].includes(key))) return false;
  if (Object.hasOwn(document, 'drukhariModels')) {
    const map = document.drukhariModels;
    if (!map || typeof map !== 'object' || Array.isArray(map) ||
        !Object.entries(map).every(([key, id]) => key.length <= 160 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(key) &&
          !(key in Object.prototype) && typeof id === 'string' && Object.hasOwn(drukhariSymbols, id))) return false;
  }
  if (Object.hasOwn(document, 'unitGroups')) {
    const map = document.unitGroups;
    if (!map || typeof map !== 'object' || Array.isArray(map) ||
        !Object.entries(map).every(([id, grouped]) => /^\d{1,20}$/.test(id) && typeof grouped === 'boolean')) return false;
  }
  return ['models', 'weapons'].every((group) => {
    const map = document[group];
    if (!map || typeof map !== 'object' || Array.isArray(map)) return false;
    return Object.entries(map).every(([key, value]) =>
      key && key.length <= 160 && key === key.trim().toLowerCase() && !(key in Object.prototype) &&
      !/[\x00-\x1f]/.test(key) && (group === 'weapons' || /^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) &&
      (ids.has(value) || (Array.isArray(value) && value.length === 2 &&
        (value[0] === 'default' || ids.has(value[0])) && ids.has(value[1])))
    );
  });
}

function reply(response, status, text) {
  response.writeHead(status, {
    'Content-Type': 'application/json',
    'Cache-Control': 'no-store',
    ETag: `"${createHash('sha256').update(text).digest('hex')}"`
  });
  response.end(text);
}

function read() {
  const text = readFileSync(file, 'utf8');
  if (!valid(JSON.parse(text))) throw new Error('Invalid repo file');
  return text;
}

async function handle(request, response) {
  const fail = (status) => reply(response, status, JSON.stringify({ status }));
  if (request.url === '/health' && request.method === 'GET') {
    read();
    return reply(response, 200, '{}');
  }
  if (request.url !== '/api/symbol-assignments') return fail(404);
  if (request.method === 'GET') return reply(response, 200, read());
  if (request.method !== 'PUT') return fail(405);
  if (request.headers.origin !== `http://${request.headers.host}`) return fail(403);
  if (request.headers['content-type']?.split(';')[0] !== 'application/json') return fail(415);
  const expected = request.headers['if-match'];
  if (!expected) return fail(428);

  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 512 * 1024) return fail(413);
    chunks.push(chunk);
  }
  let data;
  try {
    data = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    return fail(400);
  }
  if (!valid(data)) return fail(400);

  // Keep the compare and rename synchronous in the single writer process.
  const current = read();
  const tag = `"${createHash('sha256').update(current).digest('hex')}"`;
  if (expected !== tag) return fail(412);
  const text = JSON.stringify(data, null, 2) + '\n';
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    writeFileSync(temporary, text, { flag: 'wx', flush: true });
    renameSync(temporary, file);
  } finally {
    rmSync(temporary, { force: true });
  }
  reply(response, 200, text);
}

http.createServer((request, response) => {
  handle(request, response).catch(() => reply(response, 500, '{"error":"Assignments unavailable"}'));
}).listen(8787);
