import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';

const readJson = (path) => JSON.parse(readFileSync(path, 'utf8'));
const isHttps = (url) => typeof url === 'string' && URL.canParse(url) && new URL(url).protocol === 'https:';

function checkCoverage(faction, section, mapping, expected, photos) {
  if (!mapping || typeof mapping !== 'object' || Array.isArray(mapping))
    throw Error(`Missing Epic art mapping for ${faction}/${section}`);
  for (const key of expected) {
    if (!Object.hasOwn(mapping, key) || !Object.hasOwn(photos, mapping[key]))
      throw Error(`Missing Epic art for ${faction}/${section}/${key}`);
  }
  for (const key of Object.keys(mapping)) {
    if (!expected.has(key)) throw Error(`Unknown Epic art key: ${faction}/${section}/${key}`);
  }
}

// The first WebP chunk records the dimensions used by the browser.
function webpSize(file) {
  const bytes = readFileSync(file);
  if (bytes.length >= 30 && bytes.toString('ascii', 0, 4) === 'RIFF' &&
      bytes.toString('ascii', 8, 12) === 'WEBP' && bytes.readUInt32LE(4) + 8 === bytes.length) {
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
  throw Error(`Invalid Epic WebP: ${file.pathname}`);
}

export function installEpicArt() {
  const artRoot = new URL('./epic/', import.meta.url);
  // The private cache is optional for builds without art-repository access.
  if (!existsSync(artRoot)) return;

  const { profiles } = readJson(new URL('../epic/profiles.json', import.meta.url));
  const { detachments } = readJson(new URL('../epic/catalogue.json', import.meta.url));
  const output = new URL('../../public/epic-art/', import.meta.url);
  const factions = new Set(detachments.map(({ faction }) => faction));
  let photoCount = 0;

  for (const faction of factions) {
    const slug = faction.toLowerCase();
    const art = new URL(slug + '/', artRoot);
    const { photos, ...mapping } = readJson(new URL('catalogue.json', art));
    if (!photos || typeof photos !== 'object' || Array.isArray(photos))
      throw Error(`Missing Epic photos for ${faction}`);
    const factionDetachments = detachments.filter((d) => d.faction === faction);
    const expected = {
      profiles: new Set(profiles.filter((u) => u.faction === faction).map((u) => `${u.group}/${u.name}`)),
      detachments: new Set(factionDetachments.map(({ id }) => id)),
      choices: new Set(factionDetachments.flatMap((d) => d.entries.map((e) => `${d.id}/${e.role}/${e.name}`)))
    };
    for (const [section, keys] of Object.entries(expected))
      checkCoverage(faction, section, mapping[section], keys, photos);

    const used = new Set(Object.keys(expected).flatMap((section) => Object.values(mapping[section])));
    const thumbs = new URL(slug + '/thumbs/', output);
    const large = new URL(slug + '/large/', output);
    mkdirSync(thumbs, { recursive: true });
    mkdirSync(large, { recursive: true });
    for (const [id, photo] of Object.entries(photos)) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || !used.has(id) ||
          !isHttps(photo?.source) || !isHttps(photo.original) ||
          typeof photo.label !== 'string' || !photo.label.trim() ||
          !['photo', 'proxy', 'representative'].includes(photo.kind))
        throw Error(`Invalid or unused Epic photo: ${slug}/${id}`);

      const thumbnail = new URL(`thumbs/${id}.webp`, art);
      const detail = new URL(`large/${id}.webp`, art);
      const [width, height] = webpSize(detail);
      const [thumbWidth, thumbHeight] = webpSize(thumbnail);
      const fullEdge = Math.max(width, height);
      if (width !== photo.width || height !== photo.height || fullEdge <= 256 || fullEdge > 1600 ||
          thumbWidth < 1 || thumbHeight < 1 ||
          thumbWidth > Math.min(256, width) || thumbHeight > Math.min(256, height))
        throw Error(`Invalid Epic photo dimensions: ${slug}/${id}`);

      copyFileSync(thumbnail, new URL(id + '.webp', thumbs));
      copyFileSync(detail, new URL(id + '.webp', large));
      photoCount++;
    }
  }

  const choices = detachments.reduce((count, d) => count + d.entries.length, 0);
  console.log(`Epic art: ${photoCount} photo pairs for ${profiles.length} profiles, ${detachments.length} detachments and ${choices} choices`);
}
