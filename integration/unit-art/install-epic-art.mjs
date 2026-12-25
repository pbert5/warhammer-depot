import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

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

function checkFrames(id, frames, width, height) {
  if (!Array.isArray(frames) || !frames.length || new Set(frames.map(String)).size !== frames.length)
    throw Error(`Missing or duplicate Epic frames for ${id}`);
  for (const frame of frames) {
    if (!Array.isArray(frame) || frame.length !== 4 || !frame.every(Number.isInteger))
      throw Error(`Malformed Epic frame for ${id}`);
    const [left, top, w, h] = frame;
    if (left < 0 || top < 0 || w <= 0 || h <= 0 || left + w > width || top + h > height)
      throw Error(`Epic frame outside ${id}: ${frame}`);
  }
}

// Read each view from the original detail, never from a scaled-down group thumbnail.
// Preserve the miniature's proportions and leave a little room around the longest side.
async function renderView(source, [left, top, width, height], file, edge) {
  const border = Math.round(edge * 0.035);
  const inner = edge - border * 2;
  const background = '#ffffff';
  const result = await source.clone()
    .extract({ left, top, width, height })
    .resize(inner, inner, { fit: 'contain', background })
    .extend({ top: border, left: border, bottom: border, right: border, background })
    .webp({ quality: 91 })
    .toFile(fileURLToPath(file));
  if (result.width !== edge || result.height !== edge)
    throw Error(`Non-square Epic portrait: ${file.pathname}`);
}

export async function installEpicArt() {
  const artRoot = new URL('./epic/', import.meta.url);
  // The private cache is optional for builds without art-repository access.
  if (!existsSync(artRoot)) return;

  // Use the web build's locked Sharp version, already installed for PWA artwork.
  const require = createRequire(import.meta.url);
  const sharp = createRequire(require.resolve('@vite-pwa/assets-generator'))('sharp');
  const { profiles } = readJson(new URL('../epic/profiles.json', import.meta.url));
  const { detachments } = readJson(new URL('../epic/catalogue.json', import.meta.url));
  const output = new URL('../../public/epic-art/', import.meta.url);
  const factions = new Set(detachments.map(({ faction }) => faction));
  let photoCount = 0;
  let viewCount = 0;

  for (const faction of factions) {
    const slug = faction.toLowerCase();
    const art = new URL(slug + '/', artRoot);
    const { photos, ...mapping } = readJson(new URL('catalogue.json', art));
    if (!photos || typeof photos !== 'object' || Array.isArray(photos))
      throw Error(`Missing Epic photos for ${faction}`);
    const frames = readJson(new URL(`./epic-frames/${slug}.json`, import.meta.url));
    if (Object.keys(frames).length !== Object.keys(photos).length)
      throw Error(`Epic frame coverage changed for ${slug}`);
    const portraits = {};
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
      if (width !== photo.width || height !== photo.height || fullEdge <= 256 || fullEdge > 4096 ||
          thumbWidth < 1 || thumbHeight < 1 ||
          thumbWidth > Math.min(256, width) || thumbHeight > Math.min(256, height))
        throw Error(`Invalid Epic photo dimensions: ${slug}/${id}`);

      checkFrames(id, frames[id], width, height);
      const source = sharp(readFileSync(detail));
      for (const [index, frame] of frames[id].entries()) {
        const filename = `${id}.${index + 1}.webp`;
        const edge = Math.max(320, Math.min(1440, Math.ceil(Math.max(frame[2], frame[3]) * 1.1)));
        await Promise.all([
          renderView(source, frame, new URL(filename, thumbs), 224),
          renderView(source, frame, new URL(filename, large), edge)
        ]);
        viewCount++;
      }
      portraits[id] = { label: photo.label, kind: photo.kind, views: frames[id].length };
      photoCount++;
    }
    // Write only into Docker's disposable build tree. Keep provenance URLs in the private catalogue.
    writeFileSync(new URL('portraits.json', art), JSON.stringify({ ...mapping, photos: portraits }));
  }

  const choices = detachments.reduce((count, d) => count + d.entries.length, 0);
  console.log(`Epic art: ${viewCount} square views from ${photoCount} photos for ${profiles.length} profiles, ${detachments.length} detachments and ${choices} choices`);
}
