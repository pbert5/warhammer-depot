import { readFileSync, writeFileSync } from 'node:fs';

function rows(file) {
  return readFileSync(`packages/cli/dist/source_data/${file}.csv`, 'utf8')
    .trim().split(/\r?\n/).slice(1).map((row) => row.split('|'));
}

const sheets = new Map(rows('datasheets').filter(([, , faction]) => faction === 'ORK'));
const models = new Set(sheets.values());
for (const [id, , name] of rows('datasheets-models')) {
  if (sheets.has(id) && name) models.add(name.trim());
}
const compositionSizes = new Map();
const multiModelUnits = new Set();
for (const [id, , description] of rows('datasheets-unit-composition')) {
  const entry = description.trim();
  if (/^or:?$/i.test(entry)) {
    compositionSizes.delete(id);
    continue;
  }
  const count = entry.match(/^(\d+)(?:[-‑–](\d+))?\s/);
  if (!count) continue;
  const size = (compositionSizes.get(id) ?? 0) + Number(count[2] ?? count[1]);
  compositionSizes.set(id, size);
  if (size > 1) multiModelUnits.add(id);
}
const weapons = new Map();
for (const [id, , , , name, , , kind] of rows('datasheets-wargear')) {
  if (name && sheets.has(id)) weapons.set(name.trim(), kind.toLowerCase());
}
writeFileSync(new URL('catalogue.json', import.meta.url), JSON.stringify({
  models: [...models].sort(), weapons: Object.fromEntries([...weapons].sort()), multiModelUnits: [...multiModelUnits].sort()
}));
