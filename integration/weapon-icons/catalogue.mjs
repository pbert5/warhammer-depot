import { readFileSync, writeFileSync } from 'node:fs';

function rows(file) {
  return readFileSync(`packages/cli/dist/source_data/${file}.csv`, 'utf8')
    .trim().split(/\r?\n/).slice(1).map((row) => row.split('|'));
}

const datasheets = rows('datasheets');
const sheets = new Map(datasheets.filter(([, , faction]) => faction === 'ORK'));
const aeldariSheets = new Set(datasheets.filter(([, , faction]) => faction === 'AE').map(([id]) => id));
const rolePriority = ['Dedicated Transport', 'Character', 'Battleline', 'Monster', 'Vehicle', 'Mounted', 'Infantry'];
const aeldariUnitRoles = {};
for (const [id, keyword] of rows('datasheets-keywords')) {
  if (!aeldariSheets.has(id)) continue;
  const priority = rolePriority.indexOf(keyword);
  if (priority !== -1 && (aeldariUnitRoles[id] === undefined || priority < rolePriority.indexOf(aeldariUnitRoles[id]))) {
    aeldariUnitRoles[id] = keyword;
  }
}
const models = new Set(sheets.values());
const modelNames = new Map();
for (const [id, , rawName] of rows('datasheets-models')) {
  const name = rawName?.trim();
  if (!name) continue;
  if (sheets.has(id)) models.add(name);
  const names = modelNames.get(id) ?? [];
  names.push(name);
  modelNames.set(id, names);
}
const compositions = new Map();
for (const [id, , description] of rows('datasheets-unit-composition')) {
  const alternatives = compositions.get(id) ?? [[]];
  compositions.set(id, alternatives);
  const entry = description.trim();
  if (/^or:?$/i.test(entry)) {
    alternatives.push([]);
    continue;
  }
  const count = entry.match(/^(\d+)(?:[-‑–](\d+))?\s+(.+)/);
  if (!count) continue;
  const [, minimum, maximum, name] = count;
  const role = name.replace(/<[^>]+>/g, '').replace(/\s+[-–—]\s*EPIC HERO$/i, '')
    .replace(/\s+models?$/i, '').trim();
  alternatives.at(-1).push({ min: Number(minimum), max: Number(maximum ?? minimum), role });
}
const leaderRank = /\b(sergeant|champion|captain|leader|commander|superior|exarch|sybarite|alpha|shas[’']ui|boss|warboss|nob|kaptin)\b/i;
const multiModelUnits = [];
const unitLeaders = {};
for (const [id, alternatives] of compositions) {
  if (alternatives.every((roles) => roles.reduce((size, role) => size + role.max, 0) > 1)) {
    multiModelUnits.push(id);
  }
  const leaders = alternatives.map((roles) => {
    if (roles.length < 2) return undefined;
    // Prefer a named rank. A lone profile can stand in for the leader when
    // composition clearly separates it from the rank and file.
    const ranked = roles.filter(({ min, role }) => min === 1 && leaderRank.test(role));
    if (ranked.length === 1) {
      const label = ranked[0].role;
      const normalized = label.toLowerCase();
      return modelNames.get(id)?.find((name) => [name, `${name}s`, `${name}z`]
        .some((variant) => variant.toLowerCase() === normalized)) ?? label;
    }
    const singletons = roles.filter(({ min, max }) => min === 1 && max === 1);
    if (!ranked.length && singletons.length === 1 && roles.some(({ max }) => max > 1)) {
      return modelNames.get(id)?.find((name) => name.toLowerCase() === singletons[0].role.toLowerCase());
    }
  });
  const [leader] = leaders;
  if (leader && leaders.every((name) => name === leader)) unitLeaders[id] = leader;
}
const factions = new Map(rows('factions').map(([id, name]) => [id, name]));
const sources = new Map(rows('source').map(([id, name]) => [id, name]));
const nameCounts = new Map();
for (const [, name, faction] of datasheets) {
  const key = `${faction}:${name}`;
  nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
}
const units = datasheets.flatMap(([id, name, faction, source]) => {
  const factionName = factions.get(faction);
  const sourceLabel = nameCounts.get(`${faction}:${name}`) > 1 ? sources.get(source) ?? id : undefined;
  return factionName ? [{ id, name, factionName, sourceLabel }] : [];
});
const weapons = new Map();
const aeldariWeapons = new Map();
for (const [id, , , , name, keywords, , kind] of rows('datasheets-wargear')) {
  if (name && sheets.has(id)) weapons.set(name.trim(), kind.toLowerCase());
  if (name && aeldariSheets.has(id)) {
    aeldariWeapons.set(name.trim(), { kind: kind.toLowerCase(), keywords: keywords.split(',').map((keyword) => keyword.trim()) });
  }
}
writeFileSync(new URL('catalogue.json', import.meta.url), JSON.stringify({
  models: [...models], weapons: Object.fromEntries(weapons), aeldariWeapons: Object.fromEntries(aeldariWeapons),
  aeldariUnitRoles, units, multiModelUnits, unitLeaders
}));
