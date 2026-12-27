// Derive display groups from the same generated data as the deployed catalogue.
// A second stat profile can describe a damaged model. Only counts establish a group.
import { globSync, readFileSync, writeFileSync } from 'node:fs';
const folder = process.argv[2] || 'packages/cli/dist/data';
const units = [];
const uses = [];
// Keep Ork names literal even inside themed prose, including future datasheets.
const orkNames = new Set();
for (const path of globSync(folder + '/factions/*/datasheets/*.json').sort()) {
  const sheet = JSON.parse(readFileSync(path, 'utf8'));
  if (sheet.factionSlug === 'orks') {
    orkNames.add(sheet.name);
    for (const { name } of [...sheet.models, ...sheet.wargear]) {
      if (name) orkNames.add(name);
    }
  }
  const roles = new Map(sheet.models.map((m) => [m.name, { name: m.name, profile: m.name }]));
  let count = 0;
  let max = 1;
  for (const { description } of sheet.unitComposition) {
    if (/^\s*or:?\s*$/i.test(description)) count = 0;
    const quantity = description.match(/^\s*(\d+)(?:\s*[-–—‑]\s*(\d+))?\s+(.+)$/);
    if (!quantity) continue;
    count += Number(quantity[2] ?? quantity[1]);
    max = Math.max(max, count);
    const name = quantity[3].trim().replace(/\s+models?$/i, '');
    if (roles.has(name)) roles.get(name).modelCount = Number(quantity[2] ?? quantity[1]);
  }
  for (const { description } of sheet.modelCosts) {
    const priced = description.match(/^\s*(\d+)\s+models?\b/i);
    if (priced) max = Math.max(max, Number(priced[1]));
  }
  for (const weapon of sheet.wargear)
    for (const profile of weapon.profiles) {
      const name =
        weapon.profiles.length === 1
          ? weapon.name
          : profile.profileName
            ? weapon.name + ' – ' + profile.profileName
            : profile.name && profile.name !== weapon.name
              ? profile.name
              : weapon.name + ' (' + profile.type + ')';
      uses.push([
        name,
        profile.type === 'Melee' ? 'melee' : 'ranged',
        sheet.factionSlug + '/' + sheet.slug
      ]);
    }
  units.push({
    id: sheet.id,
    faction: sheet.factionSlug,
    unit: sheet.slug,
    name: sheet.name,
    roles: [...roles.values()],
    compositionCount: max,
    composition: sheet.unitComposition.map((c) => c.description).join(' · ')
  });
}
if (!units.length) throw new Error('Cannot build the configuration index without catalogue data');
writeFileSync(new URL('./ork-names.json', import.meta.url), JSON.stringify([...orkNames].sort()));
writeFileSync(new URL('./units.json', import.meta.url), JSON.stringify(units));
console.log('Indexed', units.length, 'datasheets for configuration');
writeFileSync(new URL('./weapons.json', import.meta.url), JSON.stringify(uses));
// The main catalogue needs only grouped unit roles. Keep full datasheets in the lazy editor.
writeFileSync(
  new URL('./groups.json', import.meta.url),
  JSON.stringify(
    Object.fromEntries(
      units
        .filter((u) => u.compositionCount > 1)
        .map((u) => [u.faction + '/' + u.unit, u.roles.map((r) => r.name)])
    )
  )
);
