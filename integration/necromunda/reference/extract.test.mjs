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
  assert.deepEqual(data.campaignDetails.find(c => c.name === 'Uprising Campaign').resources, ['Meat','Scavenging Rolls']);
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
  assert.deepEqual(
    data.vehicles.map(({ name, cost }) => ({ name, cost })),
    [
      { name: 'Orlock Outrider Quad', cost: 80 },
      { name: 'Cargo-8 Ridgehauler', cost: 230 },
      { name: 'Medium Vehicle', cost: 130 }
    ]
  );
  assert.deepEqual(data.vehicles[0], {
    name: 'Orlock Outrider Quad',
    cost: 80,
    movement: 9,
    handling: 4,
    save: 5,
    hull: 2,
    armour: [4, 3, 3]
  });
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
  assert.ok(equipment.some((item) => item.tradingPost));
  const list = (type) =>
    equipment
      .filter((item) => item.market === 'General' && item.fighterTypes.includes(type))
      .map((item) => item.name);
  assert.deepEqual(list('Greenhorn').sort(), ['Fighting Knife', 'Flak Armour', 'Stub Gun']);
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

test('ships independent priced markets and searchable gang lists across editions', async () => {
  const { equipment } = extract(await readFile(seedPath, 'utf8'));
  const lookup = (name) => equipment.find((item) => item.name === name);
  assert.equal(new Set(equipment.map((item) => item.name)).size, equipment.length);
  for (const [edition, market, min] of [
    ['2023', 'General', 300],
    ['2023', 'Restricted', 180],
    ['2023', 'Nomad', 78],
    ['2023', 'House', 1000],
    ['2026', 'General', 110],
    ['2026', 'House', 690]
  ]) {
    const offers = equipment.filter((item) => item.edition === edition && item.market === market);
    assert.ok(offers.length >= min, edition + ' ' + market + ' has ' + offers.length);
    if (market === 'House') assert.ok(new Set(offers.flatMap((item) => item.houses)).size >= 17);
  }
  for (const item of equipment) {
    assert.ok(item.name.length <= 100 && item.category && item.availability, item.name);
    assert.ok(item.cost > 0 || item.variable || item.market === 'House', item.name);
    if (item.source) assert.ok(item.source.startsWith('https://www.necroraw.com.ru/docs/'));
  }
  assert.equal(lookup('Heavy bolter').cost, 160);
  assert.equal(lookup('Mung vase').variable, true);
  assert.equal(lookup('Needle long rifle').variable, true);
  assert.equal(lookup('Autogun').cost, 15);
  assert.equal(lookup('Autogun [N26]').cost, 20);
  assert.equal(lookup('Autogun [N26]').profiles[0].lethality, '1');
  assert.equal(lookup('Autogun — warp round [N26]').priceText, '+10 cr');
  assert.deepEqual(
    lookup('Grenade launcher with frag & krak grenades [Goliath · N26]').profiles.map(
      (p) => p.name
    ),
    ['frag grenades', 'krak grenades']
  );
  assert.deepEqual(
    lookup('Combat shotgun with salvo & shredder ammo [Goliath · N26]').profiles.map((p) => p.name),
    ['salvo ammo', 'shredder ammo']
  );
  assert.equal(lookup('Blast carbine [Nomad]').cost, 25);
  assert.equal(lookup('Lasgun [Escher]').cost, 5);
  assert.equal(lookup('Lasgun [Van Saar]').cost, 10);
  assert.equal(lookup('Mesh armour [Orlock · N26]').cost, 40);
  assert.equal(lookup('Autogun — Autogun'), undefined);
});
