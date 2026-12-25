#!/usr/bin/env node

import { readFile, writeFile } from 'node:fs/promises';

const usage = 'node extract.mjs <mundamanager-seed.sql> <output.json>';

function statements(source, table) {
  const pattern = new RegExp(
    `INSERT\\s+INTO\\s+public\\.${table}\\s*\\(([^)]*)\\)\\s+VALUES\\s+([\\s\\S]*?)(?=\\nON CONFLICT|;\\s*(?:\\n|$))`,
    'gi'
  );
  return [...source.matchAll(pattern)].flatMap((match) => {
    const columns = match[1].split(',').map((column) => column.trim());
    return tuples(match[2]).map((tuple) => ({ columns, values: tuple }));
  });
}

function tuples(value) {
  const result = [];
  let start = -1;
  let depth = 0;
  let quote = false;
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (char === "'" && value[index + 1] === "'") {
      index += 1;
      continue;
    }
    if (char === "'") {
      quote = !quote;
    } else if (!quote && (char === '(' || char === '[')) {
      if (depth === 0) start = index + 1;
      depth += 1;
    } else if (!quote && (char === ')' || char === ']')) {
      depth -= 1;
      if (depth === 0 && start >= 0) result.push(splitValues(value.slice(start, index)));
    }
  }
  return result;
}

function splitValues(value) {
  const result = [];
  let start = 0;
  let quote = false;
  let depth = 0;
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (char === "'" && value[index + 1] === "'") {
      index += 1;
      continue;
    }
    if (char === "'") quote = !quote;
    else if (!quote && (char === '(' || char === '[')) depth += 1;
    else if (!quote && (char === ')' || char === ']')) depth -= 1;
    else if (!quote && depth === 0 && char === ',') {
      result.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }
  result.push(value.slice(start).trim());
  return result;
}

function sqlValue(value) {
  if (value === undefined || /^null$/i.test(value) || /^now\(\)$/i.test(value)) return null;
  const json = value.match(/^'(\[.*\])'(?:::[a-z_\[\]]+)?$/is);
  if (json) {
    try {
      return JSON.parse(json[1]);
    } catch {
      return json[1];
    }
  }
  if (value.startsWith("'") && value.endsWith("'")) return value.slice(1, -1).replaceAll("''", "'");
  if (/^-?\d+(?:\.\d+)?$/.test(value)) return Number(value);
  if (/^(true|false)$/i.test(value)) return value.toLowerCase() === 'true';
  return value;
}

function rows(source, table) {
  return statements(source.replaceAll(/--[^\n]*/g, ''), table).map(({ columns, values }) =>
    Object.fromEntries(columns.map((column, index) => [column, sqlValue(values[index])]))
  );
}

// The pinned Munda Manager seed expresses the house equipment lists as
// INSERT .. SELECT statements. Keep the extraction data-driven by expanding
// those selectors against the fighter and equipment rows already in the seed.
function fighterEquipmentRows(source, fighters, equipment) {
  const result = rows(source, 'fighter_type_equipment');
  const statements =
    source.match(
      /INSERT\s+INTO\s+public\.fighter_type_equipment\s*\([^)]*\)\s+SELECT\s+([\s\S]*?);/gi
    ) ?? [];
  for (const statement of statements) {
    const list = statement.match(/e\.equipment_name\s+IN\s*\(([^)]*)\)/i)?.[1] ?? '';
    const names = [...list.matchAll(/'((?:''|[^'])*)'/g)].map((value) =>
      value[1].replaceAll("''", "'")
    );
    const exactName = statement.match(/e\.equipment_name\s*=\s*'((?:''|[^'])*)'/i)?.[1];
    if (exactName) names.push(exactName.replaceAll("''", "'"));
    const exactId = statement.match(/,\s*'([0-9a-f-]{36})'\s+FROM/i)?.[1];
    const gang = statement
      .match(/ft\.gang_type\s*=\s*'((?:''|[^'])*)'/i)?.[1]
      ?.replaceAll("''", "'");
    const excludedGang = statement
      .match(/ft\.gang_type\s*<>\s*'((?:''|[^'])*)'/i)?.[1]
      ?.replaceAll("''", "'");
    const subtypeMatch = statement.match(/ft\.fighter_subtypes\s*\?\|\s*array\[([^\]]*)\]/i);
    const subtypeValues = subtypeMatch
      ? [...subtypeMatch[1].matchAll(/'((?:''|[^'])*)'/g)].map((value) => value[1])
      : [];
    const subtype = statement.match(/ft\.fighter_subtypes\s*\?\s*'((?:''|[^'])*)'/i)?.[1];
    if (subtype) subtypeValues.push(subtype);
    if ((!names.length && !exactId) || (!gang && !excludedGang && !subtypeValues.length))
      throw new Error('seed contract: unsupported equipment selector');
    for (const fighter of fighters) {
      if (gang && fighter.gang_type !== gang) continue;
      if (excludedGang && fighter.gang_type === excludedGang) continue;
      if (
        subtypeValues.length &&
        !subtypeValues.some((value) => fighter.fighter_subtypes.includes(value))
      )
        continue;
      for (const item of equipment) {
        if (names.length && !names.includes(item.equipment_name)) continue;
        if (exactId && item.id !== exactId) continue;
        result.push({ fighter_type_id: fighter.id, equipment_id: item.id });
      }
    }
  }
  return result;
}

function required(value, message) {
  if (value === undefined || value === null || value === '')
    throw new Error(`seed contract: ${message}`);
  return value;
}

function extract(source) {
  const gangTypes = rows(source, 'gang_types');
  const houses = gangTypes
    .filter((row) => row.is_hidden !== true)
    .map((row) => required(row.gang_type, 'playable gang missing name'));
  if (!houses.length) throw new Error('seed contract: no playable gangs');
  const expectedHouses = [
    'House Cawdor',
    'House Delaque',
    'House Escher',
    'House Goliath',
    'House Orlock'
  ];
  if (JSON.stringify([...houses].sort()) !== JSON.stringify(expectedHouses))
    throw new Error(`seed contract: playable gang set changed (${houses.join(', ')})`);

  const equipmentRows = rows(source, 'equipment');
  const equipmentById = new Map(equipmentRows.map((row) => [row.id, row]));
  const profiles = new Map();
  for (const row of rows(source, 'weapon_profiles')) {
    const profile = {
      name: required(row.profile_name, 'weapon profile missing name'),
      short: row.range_short ?? '',
      long: row.range_long ?? '',
      accuracyShort: row.acc_short ?? '',
      accuracyLong: row.acc_long ?? '',
      strength: row.strength ?? '',
      ap: row.ap ?? '',
      damage: row.damage ?? '',
      ammo: row.ammo ?? '',
      traits: row.traits ?? ''
    };
    const list = profiles.get(row.weapon_id) ?? [];
    list.push(profile);
    profiles.set(row.weapon_id, list);
  }
  const defaults = new Map();
  for (const row of rows(source, 'fighter_defaults')) {
    const value = row.equipment_id ?? row.skill_id;
    if (!value) continue;
    const list = defaults.get(row.fighter_type_id) ?? [];
    list.push({ equipment: row.equipment_id, skill: row.skill_id });
    defaults.set(row.fighter_type_id, list);
  }
  const skillRows = rows(source, 'skills');
  const skillsById = new Map(
    skillRows.map((row) => [row.id, required(row.name, 'skill missing name')])
  );
  const fighterRows = rows(source, 'fighter_types');
  const fighters = fighterRows.map((row) => {
    const subtypes = Array.isArray(row.fighter_subtypes) ? row.fighter_subtypes : [];
    const defaultsForFighter = defaults.get(row.id) ?? [];
    return {
      house: required(row.gang_type, 'fighter missing gang'),
      name: required(row.fighter_type, 'fighter missing name'),
      role: subtypes[0] ?? 'Fighter',
      freeSkill: row.free_skill === true,
      rules: [...String(row.special_rules ?? '').matchAll(/"([^"]+)"/g)].map((match) => match[1]),
      cost: Number(row.cost),
      stats: [
        'movement',
        'weapon_skill',
        'ballistic_skill',
        'strength',
        'toughness',
        'wounds',
        'initiative',
        'attacks',
        'leadership',
        'cool',
        'willpower',
        'intelligence'
      ].map((key) => Number(row[key])),
      equipment: defaultsForFighter
        .filter((item) => item.equipment)
        .map((item) => equipmentById.get(item.equipment)?.equipment_name)
        .filter(Boolean),
      skills: defaultsForFighter
        .filter((item) => item.skill)
        .map((item) => skillsById.get(item.skill))
        .filter(Boolean),
      hired: row.is_gang_addition === true || row.gang_type === 'Hired Guns'
    };
  });
  const fighterById = new Map(fighterRows.map((row) => [row.id, row]));
  const equipmentLinks = fighterEquipmentRows(source, fighterRows, equipmentRows);
  const equipmentHouses = new Map();
  const typesByItem = new Map();
  for (const link of equipmentLinks) {
    const types = typesByItem.get(link.equipment_id) ?? new Set();
    types.add(required(fighterById.get(link.fighter_type_id), 'unknown fighter type').fighter_type);
    typesByItem.set(link.equipment_id, types);
  }
  for (const link of [...equipmentLinks, ...rows(source, 'fighter_defaults')]) {
    if (!link.equipment_id) continue;
    const fighter = required(fighterById.get(link.fighter_type_id), 'unknown fighter type');
    const item = required(equipmentById.get(link.equipment_id), 'unknown equipment');
    const houseSet = equipmentHouses.get(item.id) ?? new Set();
    houseSet.add(fighter.gang_type);
    equipmentHouses.set(item.id, houseSet);
  }
  const equipment = equipmentRows.map((row) => ({
    name: required(row.equipment_name, 'equipment missing name'),
    category: row.equipment_category ?? '',
    cost: Number(row.cost),
    availability: row.availability ?? '',
    profiles: profiles.get(row.id) ?? [],
    fighterTypes: [...(typesByItem.get(row.id) ?? [])],
    houses: [...(equipmentHouses.get(row.id) ?? [])].sort()
  }));
  const vehicles = rows(source, 'vehicle_types').map((row) => ({
    name: required(row.vehicle_type, 'vehicle missing name'),
    movement: row.movement,
    handling: row.handling,
    save: row.save,
    hull: row.hull_points,
    armour: [row.front, row.side, row.rear],
    cost: Number(row.cost)
  }));
  const campaigns = rows(source, 'campaign_types').map((row) =>
    required(row.campaign_type_name, 'campaign missing name')
  );
  const variants = rows(source, 'gang_variant_types').map((row) =>
    required(row.variant, 'variant missing name')
  );
  if (
    fighters.length !== 27 ||
    equipment.length !== 14 ||
    vehicles.length === 0 ||
    campaigns.length === 0 ||
    variants.length === 0
  )
    throw new Error(
      `seed contract: reference row counts changed (${fighters.length} fighters, ${equipment.length} equipment), review the source before generating data`
    );
  return {
    houses,
    fighters,
    equipment,
    skills: skillRows.map((row) => required(row.name, 'skill missing name')),
    vehicles,
    campaigns,
    variants
  };
}

if (process.argv[1] && import.meta.url === `file://${process.argv[1]}`) {
  const [, , input, output] = process.argv;
  if (!input || !output) throw new Error(usage);
  const result = extract(await readFile(input, 'utf8'));
  await writeFile(output, `${JSON.stringify(result, null, 2)}\n`);
}

export { extract };
