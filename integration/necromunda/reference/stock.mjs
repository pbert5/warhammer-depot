import { readFileSync } from 'node:fs';

const read = (name) => JSON.parse(readFileSync(new URL(name + '.json', import.meta.url), 'utf8'));
const key = (name) => name.toLowerCase().replace(/[†*]/g, '').trim();
const fields = [
  'name',
  'short',
  'long',
  'accuracyShort',
  'accuracyLong',
  'strength',
  'ap',
  'damage',
  'ammo',
  'traits',
  'lethality',
  'priceText',
  'availability'
];
const profile = (row) =>
  Object.fromEntries(fields.map((field) => [field, String(row[field] ?? '')]));

// N26 gang lists name the included shells in the offer. Use only those modes
// of the matching Trading Post gun, never its optional ammunition upgrades.
const bundles = new Map([
  ['combat shotgun with salvo & shredder ammo', ['combat shotgun', 'salvo ammo', 'shredder ammo']],
  ['shotgun with solid & scatter ammo', ['shotgun', 'solid ammo', 'scatter ammo']],
  [
    'grenade launcher with frag & krak grenades',
    ['grenade launcher', 'frag grenades', 'krak grenades']
  ],
  [
    'grenade launcher with frag & krak grenades — smoke grenades',
    ['grenade launcher', 'smoke grenades']
  ]
]);

// Saved equipment is a name and price snapshot. Keep existing names stable and
// qualify offers that have a different price list, gang or edition.
export function buildStock(seed) {
  const legacy = new Map(seed.map((row) => [key(row.name), row]));
  const stock = [];
  const byName = new Map();
  const names = new Set();
  function add(row, edition, market) {
    const base = key(row.name);
    const preset = edition === '2023' && market === 'General' ? legacy.get(base) : undefined;
    if (preset) legacy.delete(base);
    const houses = preset?.houses ?? row.houses ?? [];
    const suffix = [
      market === 'Nomad' && 'Nomad',
      market === 'House' && houses.join(', ').replace(/^House /, ''),
      edition === '2026' && 'N26'
    ].filter(Boolean);
    const name =
      (preset?.name ?? row.name) + (suffix.length ? ' [' + suffix.join(' · ') + ']' : '');
    const variable = row.cost == null || row.variable === true;
    const cost = row.cost ?? 0;
    if (
      !name.trim() ||
      name.length > 100 ||
      names.has(key(name)) ||
      !Number.isSafeInteger(cost) ||
      cost < 0
    )
      throw new Error('Invalid or duplicate offer: ' + name);
    names.add(key(name));
    const availability = row.availability.replace(/[¹²³⁴^]/g, '');
    const price = row.priceText ?? '';
    const bundle = edition === '2026' && market === 'House' && bundles.get(base);
    const match = byName.get(edition + (bundle ? bundle[0] : base));
    const profiles = row.profiles?.length
      ? row.profiles
      : bundle
        ? (match?.profiles.filter((p) => bundle.includes(p.name, 1)) ?? [])
        : (match?.profiles ?? preset?.profiles ?? []);
    const offer = {
      name,
      edition,
      market,
      category: row.category,
      itemClass: row.itemClass,
      cost,
      variable,
      availability,
      rarity: Number(availability.match(/\d+/)?.[0] ?? 0),
      priceText: price.startsWith('+') ? '+' + cost + ' cr' : '',
      restriction: [row.restriction, variable && price, price.startsWith('+') && 'Add-on']
        .filter(Boolean)
        .join(' · '),
      source: row.source ?? '',
      tradingPost: market !== 'House',
      houses,
      fighterTypes: preset?.fighterTypes ?? row.fighterTypes ?? [],
      profiles: profiles.map(profile)
    };
    if (market === 'General' || market === 'Restricted') byName.set(edition + base, offer);
    stock.push(offer);
  }
  for (const row of [...read('gear'), ...read('weapons')]) add(row, '2023', row.market);
  for (const row of [...legacy.values()])
    add({ ...row, variable: row.cost === 0 }, '2023', 'General');
  for (const row of read('nomad')) add(row, '2023', 'Nomad');
  for (const row of read('n26')) add(row, '2026', 'General');
  for (const row of read('houses')) add(row, '2023', 'House');
  for (const row of read('gangs26')) add(row, '2026', 'House');
  return stock.sort((a, b) => a.name.localeCompare(b.name, 'en'));
}
