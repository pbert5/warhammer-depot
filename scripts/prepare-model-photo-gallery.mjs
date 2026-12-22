// Package only the processed portraits and the fields the browser displays.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const [input, output] = process.argv.slice(2);
if (!input || !output || process.argv.length !== 4) {
  throw Error('Usage: node scripts/prepare-model-photo-gallery.mjs <export> <empty publication directory>');
}
assert.ok(!existsSync(output) || readdirSync(output).length === 0, 'Use an empty publication directory');

const { inventory } = JSON.parse(readFileSync(resolve(input, 'index.json'), 'utf8'));
const catalogue = {};
let total = 0;
for (const { faction, slug, portraits } of inventory) {
  if (!portraits?.length) continue;
  assert.match(faction, /^[a-z0-9-]+$/);
  assert.match(slug, /^[a-z0-9-]+$/);
  const key = `${faction}/${slug}`;
  assert.ok(!Object.hasOwn(catalogue, key), key);

  const files = portraits.map(({ file, thumbnail, role, wargear }) => {
    const fullName = file.slice(key.length + 1);
    assert.match(fullName, /^[a-z0-9-]+\.webp$/);
    assert.equal(file, `${key}/${fullName}`);
    assert.equal(thumbnail, `${key}/thumbnails/${fullName}`);
    for (const path of [file, thumbnail]) {
      const destination = resolve(output, 'assets', path);
      mkdirSync(dirname(destination), { recursive: true });
      copyFileSync(resolve(input, path), destination);
    }
    return { file: `/model-photos/${file}`, thumbnail: `/model-photos/${thumbnail}`, role, wargear };
  });

  const data = JSON.stringify(files);
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 12);
  const index = `${key}/index-${hash}.json`;
  writeFileSync(resolve(output, 'assets', index), data);
  catalogue[key] = `/model-photos/${index}`;
  total += files.length;
}

mkdirSync(output, { recursive: true });
writeFileSync(resolve(output, 'published-model-photos.json'), JSON.stringify(catalogue));
console.log(`Packaged ${total} portraits for ${Object.keys(catalogue).length} datasheets.`);
