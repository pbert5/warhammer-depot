import { test } from 'vitest';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// Vitest rewrites import.meta.url to a non-file browser URL. The Compose test
// runs from the Depot package root, so use the generated artifact's stable path.
const index = JSON.parse(readFileSync(join(process.cwd(), 'src/unit-art/asset-index.json')));

test('asset index has deterministic logical IDs and role reverse index', () => {
  assert.equal(index.version, 1);
  assert.equal(index.assets.length, 1531);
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
    breaka.map((asset) => asset.role),
    ['Breaka Boy', 'Breaka Boy', 'Breaka Boy', 'Nob']
  );
  assert.deepEqual(
    breaka.filter((asset) => asset.role === 'Breaka Boy').map((asset) => asset.wargear),
    ['Knucklebustas', 'Smash Hammer', 'Tankhammer']
  );
});
