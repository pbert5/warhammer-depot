import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync
} from 'node:fs';

const idPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const shaPattern = /^[a-f0-9]{64}$/;
const readJson = (url) => JSON.parse(readFileSync(url, 'utf8'));
const isHttps = (value) => {
  if (typeof value !== 'string' || !URL.canParse(value)) return false;
  const { protocol, username, password } = new URL(value);
  return protocol === 'https:' && !username && !password;
};
const digest = (file) => createHash('sha256').update(readFileSync(file)).digest('hex');

// The first WebP chunk records the dimensions used by the browser.
function webpSize(file) {
  const bytes = readFileSync(file);
  if (
    bytes.length >= 30 &&
    bytes.toString('ascii', 0, 4) === 'RIFF' &&
    bytes.toString('ascii', 8, 12) === 'WEBP' &&
    bytes.readUInt32LE(4) + 8 === bytes.length
  ) {
    switch (bytes.toString('ascii', 12, 16)) {
      case 'VP8 ':
        return [bytes.readUInt16LE(26) & 0x3fff, bytes.readUInt16LE(28) & 0x3fff];
      case 'VP8L': {
        const size = bytes.readUInt32LE(21);
        return [(size & 0x3fff) + 1, ((size >>> 14) & 0x3fff) + 1];
      }
      case 'VP8X':
        return [bytes.readUIntLE(24, 3) + 1, bytes.readUIntLE(27, 3) + 1];
    }
  }
  throw Error(`Invalid AoS WebP: ${file.pathname}`);
}

const object = (value, label) => {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw Error(`Invalid AoS ${label}`);
  return value;
};

function checkPhoto(id, photo) {
  object(photo, `photo ${id}`);
  const fields = [
    'source',
    'original',
    'label',
    'width',
    'height',
    'sha256',
    'thumbnailSha256',
    'originalSha256'
  ];
  if (
    Object.keys(photo).some((key) => !fields.includes(key)) ||
    fields.some((key) => !Object.hasOwn(photo, key)) ||
    !isHttps(photo.source) ||
    !isHttps(photo.original) ||
    typeof photo.label !== 'string' ||
    !photo.label.trim() ||
    !Number.isInteger(photo.width) ||
    !Number.isInteger(photo.height) ||
    photo.width < 1 ||
    photo.height < 1 ||
    !shaPattern.test(photo.sha256) ||
    !shaPattern.test(photo.thumbnailSha256) ||
    !shaPattern.test(photo.originalSha256)
  )
    throw Error(`Invalid AoS photo provenance: ${id}`);
}

function checkMapping(mapping, expected, section, photos, used) {
  object(mapping, section);
  for (const key of expected) {
    const value = mapping[key];
    if (
      !value ||
      typeof value !== 'object' ||
      Array.isArray(value) ||
      Object.keys(value).some((field) => !['id', 'representative'].includes(field)) ||
      typeof value.id !== 'string' ||
      !idPattern.test(value.id) ||
      (Object.hasOwn(value, 'representative') && typeof value.representative !== 'boolean') ||
      !Object.hasOwn(photos, value.id)
    )
      throw Error(`Missing or invalid AoS art mapping: ${section}/${key}`);
    used.add(value.id);
  }
  for (const key of Object.keys(mapping))
    if (!expected.has(key)) throw Error(`Unknown AoS art key: ${section}/${key}`);
}

function expectedEntries(catalogue, options) {
  const factions = new Set(),
    units = new Set(),
    optionKeys = new Set();
  for (const faction of catalogue.factions) {
    if (
      !faction ||
      typeof faction.name !== 'string' ||
      !Array.isArray(faction.units) ||
      factions.has(faction.name)
    )
      throw Error(`Invalid or duplicate AoS faction`);
    factions.add(faction.name);
    for (const unit of faction.units) {
      if (!unit || typeof unit.name !== 'string' || units.has(`${faction.name}/${unit.name}`))
        throw Error(`Invalid or duplicate AoS unit`);
      units.add(`${faction.name}/${unit.name}`);
    }
  }
  for (const option of options.options) {
    if (
      !option ||
      typeof option.faction !== 'string' ||
      typeof option.field !== 'string' ||
      typeof option.name !== 'string' ||
      optionKeys.has(`${option.faction}/${option.field}/${option.name}`)
    )
      throw Error('Invalid or duplicate AoS option');
    optionKeys.add(`${option.faction}/${option.field}/${option.name}`);
  }
  return { factions, units, options: optionKeys };
}

function filesIn(directory) {
  return new Set(
    readdirSync(directory, { withFileTypes: true }).map((entry) => {
      if (!entry.isFile() || !entry.name.endsWith('.webp'))
        throw Error(`Invalid AoS art file: ${directory.pathname}/${entry.name}`);
      return entry.name.slice(0, -5);
    })
  );
}

export function installAosArt({
  artRoot = new URL('./aos/', import.meta.url),
  catalogueRoot = new URL('../aos/', import.meta.url),
  outputRoot = new URL('../../public/aos-art/', import.meta.url)
} = {}) {
  const catalogueUrl = new URL('catalogue.json', artRoot),
    thumbs = new URL('thumbs/', artRoot),
    large = new URL('large/', artRoot);
  const present = existsSync(catalogueUrl) || existsSync(thumbs) || existsSync(large);
  if (!present) return;
  if (!existsSync(catalogueUrl) || !existsSync(thumbs) || !existsSync(large))
    throw Error('Incomplete AoS art pack: expected catalogue.json, thumbs/, and large/');
  const manifest = object(readJson(catalogueUrl), 'catalogue');
  if (
    Object.keys(manifest).some((key) => !['photos', 'factions', 'units', 'options'].includes(key))
  )
    throw Error('Invalid AoS catalogue fields');
  const photos = object(manifest.photos, 'photos');
  const mappings = {
    factions: object(manifest.factions, 'faction mappings'),
    units: object(manifest.units, 'unit mappings'),
    options: object(manifest.options, 'option mappings')
  };
  for (const [id, photo] of Object.entries(photos)) {
    if (!idPattern.test(id)) throw Error(`Unsafe AoS photo ID: ${id}`);
    checkPhoto(id, photo);
  }
  const expected = expectedEntries(
    readJson(new URL('catalogue.json', catalogueRoot)),
    readJson(new URL('options.json', catalogueRoot))
  );
  const used = new Set();
  checkMapping(mappings.factions, expected.factions, 'factions', photos, used);
  checkMapping(mappings.units, expected.units, 'units', photos, used);
  checkMapping(mappings.options, expected.options, 'options', photos, used);
  if (Object.keys(photos).length !== used.size) throw Error('Orphaned AoS photo metadata');
  const thumbFiles = filesIn(thumbs),
    largeFiles = filesIn(large);
  if (thumbFiles.size !== largeFiles.size || [...thumbFiles].some((id) => !largeFiles.has(id)))
    throw Error('AoS art thumbnail/full file mismatch');
  if (thumbFiles.size !== used.size || [...thumbFiles].some((id) => !used.has(id)))
    throw Error('Orphaned or unpublished AoS art file');
  mkdirSync(new URL('thumbs/', outputRoot), { recursive: true });
  mkdirSync(new URL('large/', outputRoot), { recursive: true });
  for (const id of used) {
    const photo = photos[id],
      thumbnail = new URL(`${id}.webp`, thumbs),
      detail = new URL(`${id}.webp`, large);
    const [width, height] = webpSize(detail),
      [thumbWidth, thumbHeight] = webpSize(thumbnail);
    if (
      width !== photo.width ||
      height !== photo.height ||
      Math.max(width, height) < 800 ||
      Math.max(width, height) > 1920 ||
      Math.max(thumbWidth, thumbHeight) !== 240 ||
      Math.max(thumbWidth, thumbHeight) < 1 ||
      thumbWidth > width ||
      thumbHeight > height ||
      digest(detail) !== photo.sha256 ||
      digest(thumbnail) !== photo.thumbnailSha256
    )
      throw Error(`Invalid AoS photo bytes or dimensions: ${id}`);
    copyFileSync(thumbnail, new URL(`${id}.webp`, new URL('thumbs/', outputRoot)));
    copyFileSync(detail, new URL(`${id}.webp`, new URL('large/', outputRoot)));
  }
  const runtime = {
    photos: Object.fromEntries(
      Object.entries(photos).map(([id, photo]) => [
        id,
        { source: photo.source, label: photo.label, width: photo.width, height: photo.height }
      ])
    ),
    ...mappings
  };
  writeFileSync(new URL('runtime.json', artRoot), `${JSON.stringify(runtime, null, 2)}\n`);
  console.log(`AoS art: ${used.size} photo pairs`);
}
