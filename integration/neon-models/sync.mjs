import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { gunzipSync } from 'node:zlib';

const library = 'https://nyancatcollection.com';
const sourceURL = new URL('./sources.json', import.meta.url);
const source = JSON.parse(await readFile(sourceURL, 'utf8'));
const output = resolve(process.argv[2] ?? fileURLToPath(new URL('../../runtime/live/neon-models', import.meta.url)));

async function download(url) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(45000) });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      return Buffer.from(await response.arrayBuffer());
    } catch (error) {
      if (attempt === 2) throw new Error(`Could not fetch ${url}`, { cause: error });
      await delay(250 * 2 ** attempt);
    }
  }
}

function validateModel(model) {
  if (model.length < 20 || model.toString('ascii', 0, 4) !== 'glTF'
      || model.readUInt32LE(4) !== 2 || model.readUInt32LE(8) !== model.length
      || model.toString('ascii', 16, 20) !== 'JSON') {
    throw new Error('Invalid GLB container');
  }
  const end = 20 + model.readUInt32LE(12);
  if (end > model.length) throw new Error('Invalid GLB JSON chunk');
  const json = JSON.parse(model.toString('utf8', 20, end));
  if ((json.extensionsUsed ?? []).some((extension) => /audio/i.test(extension))) {
    throw new Error('Unexpected audio in the 3D model');
  }
  if ([...(json.buffers ?? []), ...(json.images ?? [])].some(({ uri }) => uri && !uri.startsWith('data:'))) {
    throw new Error('Expected a self-contained model');
  }
}

function validateVrm(model, size, digest) {
  validateModel(model);
  if (model.length !== size || createHash('md5').update(model).digest('hex') !== digest) {
    throw new Error('VRM does not match the file listed by the library');
  }
}

async function cacheModel(name, validate, get) {
  const target = join(output, name);
  const existing = await readFile(target).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (existing) {
    try {
      validate(existing);
      return;
    } catch {
      // Replace a corrupt or incomplete download with the published model.
    }
  }

  const model = await get();
  validate(model);
  await mkdir(dirname(target), { recursive: true });
  const temporary = `${target}.${process.pid}.tmp`;
  await writeFile(temporary, model);
  await rename(temporary, target);
}

const bundles = new Map();
const jobs = [];
for (const [name, args] of Object.entries(source.files)) {
  if (name.startsWith('glb/')) {
    const [bundle, slug] = args;
    if (!bundles.has(bundle)) bundles.set(bundle, []);
    bundles.get(bundle).push({ name, slug });
  } else {
    const [file, size, digest] = args;
    jobs.push(() => cacheModel(name, (model) => validateVrm(model, size, digest),
      () => download(`${library}/assets/${file}?v=${digest.slice(0, 8)}`)));
  }
}

for (const [bundle, models] of bundles) {
  jobs.unshift(async () => {
    let packed;
    async function readPack() {
      const number = String(bundle).padStart(2, '0');
      const bytes = await download(`${library}/models/nyan-3d-${number}.js?v=${source.packVersion}`);
      const entries = bytes.toString('utf8').matchAll(/__M3D\("([^"]+)","([A-Za-z0-9+/=]+)"\)/g);
      return new Map(Array.from(entries, ([, name, base64]) => [name, base64]));
    }
    for (const { name, slug } of models) {
      await cacheModel(name, validateModel, async () => {
        packed ??= await readPack();
        const base64 = packed.get(slug);
        if (!base64) throw new Error(`Model ${slug} is missing from 3D pack ${bundle}`);
        const model = Buffer.from(base64, 'base64');
        return model[0] === 0x1f && model[1] === 0x8b ? gunzipSync(model) : model;
      });
    }
  });
}

let next = 0;
const failures = [];
await Promise.all(Array.from({ length: 12 }, async () => {
  while (next < jobs.length) {
    const job = jobs[next++];
    try {
      await job();
    } catch (error) {
      failures.push(error);
    }
  }
}));

if (failures.length) {
  for (const error of failures) console.error(error);
  throw new Error(`${failures.length} 3D downloads or packs failed`);
}
console.log(`Verified ${Object.keys(source.files).length} Nyan Cat 3D models in ${output}`);
