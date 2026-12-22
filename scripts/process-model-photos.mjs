// Run with Node and ImageMagick in the photo-processing container.
import assert from 'node:assert/strict';
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const [catalogue, output] = process.argv.slice(2);
if (!catalogue || !output || process.argv.length !== 4) {
  throw Error('Usage: node scripts/process-model-photos.mjs <Depot data directory> <output directory>');
}

const art = fileURLToPath(new URL('../integration/unit-art/', import.meta.url));
const assets = fileURLToPath(new URL('../data/unit-art/', import.meta.url));
const photoPath = (photo) => {
  const local = resolve(art, photo);
  return existsSync(local) ? local : resolve(assets, photo);
};
const manifests = ['photos.txt', 'previews.txt', 'models/sources.txt'];
const sources = new Map();
for (const manifest of manifests) {
  const path = resolve(art, manifest);
  if (!existsSync(path)) continue;
  const entries = readFileSync(path, 'utf8').split('\n').filter((line) => line.trim());
  for (const entry of entries) {
    const [photo, sha256, url] = entry.trim().split(/\s+/);
    assert.match(photo, /^(?:(?:large|model-sources)\/)?[a-z0-9-]+\/[a-z0-9-]+\.(?:jpg|png|webp)$/);
    assert.match(sha256, /^[a-f0-9]{64}$/);
    assert.equal(new URL(url).protocol, 'https:', photo);
    assert.ok(!sources.has(photo), `Duplicate photo source ${photo}`);
    sources.set(photo, { sha256, url });
  }
}

const readData = (path) => JSON.parse(readFileSync(resolve(catalogue, path.replace(/^\/data\//, '')), 'utf8'));
const catalogueIndex = readData('index.json');
const readUnits = (faction) => {
  const path = resolve(art, 'models', faction + '.json');
  if (!existsSync(path)) return {};
  const record = JSON.parse(readFileSync(path, 'utf8'));
  assert.equal(record.faction, faction, path);
  assert.ok(record.units && typeof record.units === 'object' && !Array.isArray(record.units), path);
  return record.units;
};

// Composition describes possible models, while profiles can describe multiple
// states of a single model. A priced model count also identifies larger units.
function isMultiModel(sheet) {
  let count = 0;
  for (const { description } of sheet.unitComposition) {
    if (/^\s*or:?\s*$/i.test(description)) count = 0;
    const quantity = description.match(/^\s*(\d+)(?:\s*[-–—‑]\s*(\d+))?\s/);
    if (quantity) count += Number(quantity[2] ?? quantity[1]);
    if (count >= 2) return true;
  }
  return sheet.modelCosts.some(({ description }) => /^\s*(?:[2-9]|\d{2,})\s+models?\b/i.test(description));
}

function compositionRoles(sheet) {
  return sheet.unitComposition.flatMap(({ description }) => {
    const entry = description.match(/^\s*\d+(?:\s*[-–—‑]\s*\d+)?\s+([^<>]+)$/);
    return entry ? [entry[1].trim().replace(/\s+models?$/i, '')] : [];
  });
}

const imageSizes = new Map();
function checkedImage(photo) {
  const source = sources.get(photo);
  assert.ok(source, `Unknown source photo ${photo}`);
  const sourcePath = photoPath(photo);
  if (!imageSizes.has(photo)) {
    const hash = createHash('sha256').update(readFileSync(sourcePath)).digest('hex');
    assert.equal(hash, source.sha256, `Cached bytes changed for ${photo}`);
    const size = execFileSync('identify', ['-ping', '-format', '%w %h', sourcePath], { encoding: 'utf8' });
    const dimensions = size.trim().split(/\s+/).map(Number);
    assert.ok(dimensions.length === 2 && dimensions.every((value) => Number.isSafeInteger(value) && value > 0), photo);
    imageSizes.set(photo, dimensions);
  }
  return { source, sourcePath, dimensions: imageSizes.get(photo) };
}

function checkCrop(portrait, roles, unitKey) {
  const { photo, box, role, wargear } = portrait;
  const context = `${unitKey} ${photo} ${JSON.stringify(box)}`;
  assert.ok(Array.isArray(box) && box.length === 4 && box.every(Number.isSafeInteger), context);
  assert.ok(role === undefined || roles.has(role), `Unknown model role ${role} in ${context}`);
  assert.ok(wargear === undefined || (typeof wargear === 'string' && wargear.trim()), context);
  const image = checkedImage(photo);
  const [width, height] = image.dimensions;
  const [x, y, w, h] = box;
  assert.ok(x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= width && y + h <= height, context);
  return image;
}

const inventory = [];
const jobs = [];
for (const faction of catalogueIndex.toSorted((a, b) => a.slug.localeCompare(b.slug))) {
  const crops = readUnits(faction.slug);
  const remaining = new Set(Object.keys(crops));
  const { datasheets } = readData(faction.path);
  for (const ref of datasheets.toSorted((a, b) => a.slug.localeCompare(b.slug))) {
    const sheet = readData(ref.path);
    if (!isMultiModel(sheet)) continue;
    const key = `${faction.slug}/${ref.slug}`;
    if (key === 'orks/boyz') continue;
    const profiles = sheet.models.map(({ name }) => name);
    const roles = new Set([...profiles, ...compositionRoles(sheet)]);
    const fallback = [`large/${key}.webp`, `large/${key}.jpg`, `${key}.webp`, `${key}.jpg`]
      .find((photo) => sources.has(photo) && existsSync(photoPath(photo)));
    const records = crops[ref.slug] ?? [];
    assert.ok(Array.isArray(records), key);
    const seen = new Set();
    const portraits = records.map((record, i) => {
      const { source, sourcePath, dimensions } = checkCrop(record, roles, key);
      const cropId = JSON.stringify([source.sha256, record.box]);
      assert.ok(!seen.has(cropId), `Duplicate crop in ${key}: ${cropId}`);
      seen.add(cropId);
      const label = [record.role, record.wargear].filter(Boolean).join(' ')
        .normalize('NFKD').replace(/\p{Mark}/gu, '').toLowerCase()
        .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80) || 'model';
      const revision = createHash('sha256').update(cropId).digest('hex').slice(0, 10);
      const filename = `${String(i + 1).padStart(2, '0')}-${label}-${revision}.webp`;
      const file = `${key}/${filename}`;
      const thumbnail = `${key}/thumbnails/${filename}`;
      const nativeSize = record.box.slice(2);
      jobs.push({ file, thumbnail, sourcePath, cropId, box: record.box });
      return { ...record, file, thumbnail, nativeSize, sourceSize: dimensions, ...source };
    });
    remaining.delete(ref.slug);

    inventory.push({
      faction: faction.slug,
      datasheetId: ref.id,
      slug: ref.slug,
      name: ref.name,
      legends: ref.isLegends === true,
      forgeWorld: ref.isForgeWorld === true,
      profiles,
      status: portraits.length ? 'individuals' : fallback ? 'source-to-review' : 'missing',
      ...(portraits.length ? { portraits } : {}),
      ...(fallback ? { squad: { photo: fallback, ...checkedImage(fallback).source } } : {})
    });
  }
  assert.equal(remaining.size, 0, `Unmatched model photo units in ${faction.slug}: ${[...remaining].join(', ')}`);
}

mkdirSync(output, { recursive: true });
const run = promisify(execFile);
const rendered = new Map();
async function renderCrop({ file, thumbnail, sourcePath, cropId, box: [x, y, w, h] }) {
  const existing = rendered.get(cropId);
  const fullPath = resolve(output, file);
  const thumbPath = resolve(output, thumbnail);
  if (existsSync(fullPath) && existsSync(thumbPath)) {
    rendered.set(cropId, { file, thumbnail });
    return;
  }
  mkdirSync(dirname(thumbPath), { recursive: true });
  const pendingFull = fullPath + `.${process.pid}.webp`;
  const pendingThumb = thumbPath + `.${process.pid}.webp`;
  if (existing) {
    copyFileSync(resolve(output, existing.file), pendingFull);
    copyFileSync(resolve(output, existing.thumbnail), pendingThumb);
  } else {
    await run('convert', [
      '-limit', 'thread', '1', sourcePath, '+repage', '-crop', `${w}x${h}+${x}+${y}`, '+repage',
      '-strip', '-define', 'webp:lossless=true', '-write', pendingFull,
      '-resize', '256x256>', '-define', 'webp:lossless=false', '-quality', '84', pendingThumb
    ]);
  }
  renameSync(pendingFull, fullPath);
  renameSync(pendingThumb, thumbPath);
  rendered.set(cropId, { file, thumbnail });
}

const batchSize = 6;
for (let i = 0; i < jobs.length; i += batchSize) {
  await Promise.all(jobs.slice(i, i + batchSize).map(renderCrop));
}

const coverage = {
  catalogueVersion: catalogueIndex[0].dataVersion,
  factions: catalogueIndex.length,
  multiModelUnits: inventory.length,
  unitsWithPortraits: inventory.filter(({ status }) => status === 'individuals').length,
  unitsWithSquadSourceToReview: inventory.filter(({ status }) => status === 'source-to-review').length,
  unitsWithNoPhoto: inventory.filter(({ status }) => status === 'missing').length,
  portraitCount: jobs.length,
  portraitsAtLeast600Pixels: jobs.filter(({ box }) => Math.max(box[2], box[3]) >= 600).length
};

const table = [
  ['Faction', 'Unit', 'Datasheet', 'Status', 'Portraits', 'Largest crop edge in pixels', 'Catalogue group'],
  ...inventory.map((record) => [
    record.faction, record.name, record.slug, record.status, record.portraits?.length ?? 0,
    record.portraits?.length ? Math.max(...record.portraits.flatMap(({ nativeSize }) => nativeSize)) : '',
    record.legends ? 'Legends' : record.forgeWorld ? 'Forge World' : 'Default'
  ])
].map((cells) => cells.join('\t')).join('\n') + '\n';
for (const [file, contents] of [
  ['coverage.tsv', table],
  ['index.json', JSON.stringify({ coverage, inventory }, null, 2) + '\n']
]) {
  const pending = resolve(output, file + `.${process.pid}.tmp`);
  writeFileSync(pending, contents);
  renameSync(pending, resolve(output, file));
}

console.log(JSON.stringify(coverage, null, 2));
