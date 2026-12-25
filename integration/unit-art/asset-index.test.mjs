import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// Vitest rewrites import.meta.url to a non-file browser URL. The Compose test
// runs from the Depot package root, so use the generated artifact's stable path.
const index = JSON.parse(readFileSync(join(process.cwd(), 'src/unit-art/asset-index.json')));

test('asset index has deterministic logical IDs and role reverse index', () => {
  assert.equal(index.version, 1);
  const manifests = join(process.cwd(), 'src/unit-art/models');
  const sourcePhotos = readdirSync(manifests)
    .filter((file) => file.endsWith('.json'))
    .flatMap((file) => Object.values(JSON.parse(readFileSync(join(manifests, file))).units).flat())
    .map((entry) => entry.photo);
  assert.ok(sourcePhotos.length > 0);
  assert.deepEqual(index.assets.map((asset) => asset.photo).sort(), sourcePhotos.sort());
  assert.equal(new Set(index.assets.map((asset) => asset.id)).size, index.assets.length);
  for (const asset of index.assets) {
    assert.match(asset.id, /^[a-z0-9-]+\/[a-z0-9-]+\/[a-z0-9-]+(?:-[0-9]+)?$/);
    assert.equal(
      index.roles[`${asset.faction}/${asset.unit}/${asset.role}`].includes(asset.id),
      true
    );
    assert.equal(typeof asset.photo, 'string');
  }
});

test('Breaka Boyz keeps separate role and wargear assets', () => {
  const breaka = index.assets.filter(
    (asset) => asset.faction === 'orks' && asset.unit === 'breaka-boyz'
  );
  assert.deepEqual(
    [...new Set(breaka.map((asset) => asset.role))],
    ['Breaka Boy', 'Nob']
  );
  assert.deepEqual(
    [...new Set(breaka.filter((asset) => asset.role === 'Breaka Boy').map((asset) => asset.wargear))],
    ['Knucklebustas', 'Smash Hammer', 'Tankhammer']
  );
});
