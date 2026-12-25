#!/usr/bin/env node

import { buildStock } from './stock.mjs';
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
    } else if (!quote && char === '(') {
      if (depth === 0) start = index + 1;
      depth += 1;
    } else if (!quote && char === ')') {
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
    else if (!quote && char === '(') depth += 1;
    else if (!quote && char === ')') depth -= 1;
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

function required(value, message) {
  if (value === undefined || value === null || value === '')
    throw new Error(`seed contract: ${message}`);
  return value;
}

// The pinned seed uses INSERT … SELECT for these relations. Accept only its
// small set of predicates so new restrictions cannot silently widen a list.
function equipmentLists(source, fighters) {
  const sql = source.replaceAll(/--[^\n]*/g, '').replaceAll(/\s+/g, ' ');
  const inserts = (table) =>
    sql.split(';').filter((s) => s.includes('INSERT INTO public.' + table + ' '));
  const posts = inserts('trading_post_equipment');
  const postId = posts[0]?.match(/SELECT '([^']+)', id FROM public\.equipment$/)?.[1];
  const post = rows(source, 'trading_post_types').find((row) => row.id === postId);
  if (posts.length !== 1 || post?.trading_post_name !== 'General Trading Post')
    throw new Error('seed contract: review Trading Post membership');

  const rules = inserts('fighter_type_equipment').map((statement) => {
    const [select, where] = statement.split(' WHERE ');
    const fixedId = select.match(/SELECT ft\.id, '([^']+)' FROM public\.fighter_types ft$/)?.[1];
    if (
      !where ||
      (!fixedId &&
        !select.endsWith('SELECT ft.id, e.id FROM public.fighter_types ft, public.equipment e'))
    )
      throw new Error('seed contract: review equipment list query');
    const predicates = where.split(' AND ').map((condition) => {
      const values = [...condition.matchAll(/'([^']+)'/g)].map((match) => match[1]);
      if (/^e\.equipment_name (?:IN \('[^()]+?'\)|= '[^']+')$/.test(condition))
        return (fighter, item) => values.includes(item.equipment_name);
      if (/^ft\.fighter_subtypes \?(?:\| array\['[^\]]+'\]| '[^']+')$/.test(condition))
        return (fighter) => values.includes(fighter.role);
      if (/^ft\.gang_type = '[^']+'$/.test(condition))
        return (fighter) => fighter.house === values[0];
      if (/^ft\.gang_type <> '[^']+'$/.test(condition))
        return (fighter) => fighter.house !== values[0];
      throw new Error('seed contract: review fighter equipment predicate ' + condition);
    });
    return (fighter, item) =>
      (!fixedId || item.id === fixedId) && predicates.every((matches) => matches(fighter, item));
  });
  if (rules.length !== 5) throw new Error('seed contract: review fighter equipment lists');
  return (item) => {
    const eligible = fighters.filter((fighter) => rules.some((matches) => matches(fighter, item)));
    return {
      tradingPost: true,
      fighterTypes: eligible.map((fighter) => fighter.name),
      houses: [...new Set(eligible.map((fighter) => fighter.house))],
      itemClass: item.equipment_type === 'weapon' ? 'Weapons' : 'Wargear',
      rarity: Number(item.availability?.match(/\d+/)?.[0] ?? 0)
    };
  };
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
  const fighters = rows(source, 'fighter_types').map((row) => {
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
  const lists = equipmentLists(source, fighters);
  const equipment = equipmentRows.map((row) => ({
    ...lists(row),
    name: required(row.equipment_name, 'equipment missing name'),
    category: row.equipment_category ?? '',
    cost: Number(row.cost),
    availability: row.availability ?? '',
    profiles: profiles.get(row.id) ?? []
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
  const resources = rows(source, 'campaign_type_resources');
  const campaignRows = rows(source, 'campaign_types');
  const campaigns = campaignRows.map((row) =>
    required(row.campaign_type_name, 'campaign missing name')
  );
  const variants = rows(source, 'gang_variant_types').map((row) =>
    required(row.variant, 'variant missing name')
  );
  if (
    fighters.length !== 27 ||
    equipment.length === 0 ||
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
    equipment: buildStock(equipment),
    skills: skillRows.map((row) => required(row.name, 'skill missing name')),
    vehicles,
    campaigns,
    campaignDetails: campaignRows.map((row) => ({
      name: row.campaign_type_name,
      description: row.description,
      resources: resources.filter((r) => r.campaign_type_id === row.id).map((r) => r.resource_name)
    })),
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
