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
  assert.equal(data.fighters.find((f) => f.name === 'Road Boss').freeSkill, true);
  assert.deepEqual(data.fighters.find((f) => f.hired).rules, [
    'Unique Partnership',
    'Bounty Hunter',
    'Slotted'
  ]);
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
  assert.deepEqual(data.equipment.find((item) => item.name === 'Sheenbird (Exotic Beast)').houses, [
    'House Cawdor'
  ]);
  assert.deepEqual(data.equipment.find((item) => item.name === 'Autogun').houses, [
    'House Cawdor',
    'House Delaque',
    'House Escher',
    'House Goliath',
    'House Orlock'
  ]);
  assert.deepEqual(data.equipment.find((item) => item.name === 'Needle pistol').houses, [
    'Hired Guns'
  ]);
  assert.ok(
    data.equipment.find((item) => item.name === 'Stub Gun').fighterTypes.includes('Forge Boss')
  );
  assert.deepEqual(data.equipment.find((item) => item.name === 'Needle pistol').fighterTypes, []);
  assert.deepEqual(data.vehicles[0].armour, [4, 3, 3]);
  assert.deepEqual(
    data.vehicles.map(({ name, cost }) => ({ name, cost })),
    [
      { name: 'Orlock Outrider Quad', cost: 80 },
      { name: 'Cargo-8 Ridgehauler', cost: 230 },
      { name: 'Medium Vehicle', cost: 130 }
    ]
  );
});

test('fails closed when the pinned house set changes', async () => {
  const source = await readFile(seedPath, 'utf8');
  assert.throws(
    () => extract(source.replace('House Orlock', 'House Unknown')),
    /playable gang set changed/
  );
});
