import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { extract } from './extract.mjs';

const seedPath = new URL('../../../vendor/mundamanager/supabase/seed.sql', import.meta.url);

test('extracts the pinned Munda Manager reference contract', async () => {
  const data = extract(await readFile(seedPath, 'utf8'));
  assert.deepEqual(data.houses, [
    'House Cawdor',
    'House Delaque',
    'House Escher',
    'House Goliath',
    'House Orlock'
  ]);
  assert.equal(data.fighters.length, 27);
  assert.equal(data.fighters.filter((fighter) => fighter.hired).length, 1);
  assert.deepEqual(
    data.fighters.find((fighter) => fighter.name === 'Road Boss').stats,
    [5, 3, 3, 3, 4, 2, 4, 2, 4, 5, 5, 5]
  );
  assert.deepEqual(
    data.fighters.find((fighter) => fighter.name === 'Arbelesta Raen Catallus').equipment,
    [
      'Needle long rifle',
      'Needle pistol',
      'Chem-synth',
      'Mesh Armour',
      'Photo-goggles',
      'Respirator',
      'Infra-sight†'
    ]
  );
  assert.deepEqual(
    data.fighters.find((fighter) => fighter.name === 'Arbelesta Raen Catallus').skills,
    ['Precision Shot', 'Trick Shot', 'Infiltrate']
  );
  assert.equal(
    data.equipment.find((item) => item.name === 'Autogun').profiles[0].traits,
    'Rapid Fire (1)'
  );
  assert.deepEqual(data.vehicles, [
    { name: 'Orlock Outrider Quad', cost: 80 },
    { name: 'Cargo-8 Ridgehauler', cost: 230 },
    { name: 'Medium Vehicle', cost: 130 }
  ]);
});

test('fails closed when the pinned house set changes', async () => {
  const source = await readFile(seedPath, 'utf8');
  assert.throws(
    () => extract(source.replace('House Orlock', 'House Unknown')),
    /playable gang set changed/
  );
});

test('resolves the General Trading Post and fighter equipment lists from the seed', async () => {
  const seed = await readFile(seedPath, 'utf8');
  const { equipment } = extract(seed);
  assert.ok(equipment.every((item) => item.tradingPost));
  const list = (type) =>
    equipment.filter((item) => item.fighterTypes.includes(type)).map((item) => item.name);
  assert.deepEqual(list('Greenhorn'), ['Flak Armour', 'Stub Gun', 'Fighting Knife']);
  assert.ok(list('Road Boss').includes('Boltgun'));
  assert.ok(!list('Gunner').includes('Boltgun'));
  assert.ok(list('Gunner').includes('Lasgun'));
  assert.deepEqual(list('Arbelesta Raen Catallus'), []);
  assert.deepEqual(equipment.find((item) => item.name.startsWith('Sheenbird')).houses, [
    'House Cawdor'
  ]);
  assert.equal(equipment.find((item) => item.name === 'Needle pistol').rarity, 9);
  assert.throws(
    () => extract(seed.replace('FROM public.equipment;', 'FROM public.equipment WHERE false;')),
    /Trading Post membership/
  );
});
