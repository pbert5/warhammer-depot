// Build a durable, reviewable role/asset index from the published manifests.
// Asset IDs are logical and never include a hashed deployment URL.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const modelDir = join(here, 'models');
const output = join(here, 'asset-index.json');
const files = readdirSync(modelDir)
  .filter((file) => file.endsWith('.json'))
  .sort();
const published =
  process.argv.slice(2).find((dir) => existsSync(join(dir, 'published-model-photos.json'))) ??
  join(here, 'model-photo-public');
const indexFile = join(published, 'published-model-photos.json');
const gallery = existsSync(indexFile) ? JSON.parse(readFileSync(indexFile, 'utf8')) : {};
const assets = [];
const roles = {};

for (const file of files) {
  const manifest = JSON.parse(readFileSync(join(modelDir, file), 'utf8'));
  const faction = String(manifest.faction);
  for (const [unit, entries] of Object.entries(manifest.units ?? {})) {
    const list = gallery[faction + '/' + unit];
    const photos = list
      ? JSON.parse(
          readFileSync(join(published, 'assets', list.slice('/model-photos/'.length)), 'utf8')
        )
      : [];
    const seen = new Set();
    for (const [index, entry] of entries.entries()) {
      if (!entry || typeof entry !== 'object' || typeof entry.photo !== 'string') continue;
      const role = entry.role?.trim() ?? '';
      const image = photos[index];
      if (image && ((image.role ?? '') !== role || image.wargear !== entry.wargear)) {
        throw new Error('Published photo mismatch for ' + faction + '/' + unit + ' #' + index);
      }
      const suffix = entry.wargear ? `-${slug(entry.wargear)}` : '';
      const id = `${faction}/${unit}/${slug(role) || 'unlabelled'}${suffix}`;
      const ordinal = seen.has(id)
        ? [...seen].filter((value) => value.startsWith(id + '-')).length + 1
        : 0;
      const assetId = ordinal ? `${id}-${ordinal}` : id;
      seen.add(assetId);
      assets.push({
        id: assetId,
        thumbnail: image?.thumbnail,
        file: image?.file,
        faction,
        unit,
        role,
        wargear: entry.wargear ?? null,
        photo: entry.photo,
        box: entry.box ?? null,
        ordinal: index + 1
      });
      const roleKey = `${faction}/${unit}/${role}`;
      (roles[roleKey] ??= []).push(assetId);
    }
  }
}

function slug(value) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

assets.sort((a, b) => a.id.localeCompare(b.id));

writeFileSync(output, `${JSON.stringify({ version: 1, assets, roles }, null, 2)}\n`);
console.log(
  `Generated ${assets.length} unit-art assets in ${relative(process.cwd(), resolve(output))}`
);
