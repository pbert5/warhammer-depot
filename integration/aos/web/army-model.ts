// Shared with the API and backup reader. Keep saved values independent of catalogue updates.
export interface Army {
  gameSystem: 'age-of-sigmar';
  version: 1;
  id: string;
  revision: number;
  name: string;
  faction: string;
  limit: number;
  formation: string;
  spellLore: string;
  prayerLore: string;
  manifestationLore: string;
  terrain: string;
  costs?: Partial<Record<ArmyOption, number>>;
  notes: string;
  units: Unit[];
  collectionId?: string;
}

export interface Unit {
  id: string;
  name: string;
  points: number;
  size: number;
  hero: boolean;
  unique: boolean;
  legends: boolean;
  reinforced: boolean;
  regiment: number; // 1 is the general's regiment, 0 is auxiliary.
  leader: boolean;
  trait: string;
  artefact: string;
  costs?: Partial<Record<UnitOption, number>>;
  notes: string;
}

export const armyOptions = [
  'formation',
  'spellLore',
  'prayerLore',
  'manifestationLore',
  'terrain'
] as const;
export const unitOptions = ['trait', 'artefact'] as const;
export type ArmyOption = (typeof armyOptions)[number];
export type UnitOption = (typeof unitOptions)[number];

export const optionCost = ({ costs }: Army | Unit) =>
  Object.values(costs ?? {}).reduce((sum, n) => sum + n, 0);

export const unitCost = (unit: Unit) => unit.points * (unit.reinforced ? 2 : 1) + optionCost(unit);
export const modelCount = (unit: Unit) => unit.size * (unit.reinforced ? 2 : 1);
export const armyCost = (army: Army) =>
  army.units.reduce((sum, unit) => sum + unitCost(unit), optionCost(army));
export const regimentName = (n: number) =>
  n === 0 ? 'Auxiliaries' : n === 1 ? 'General’s regiment' : 'Regiment ' + n;

// getRandomValues works on Depot's plain HTTP front door too.
export function newId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) =>
    n.toString(16).padStart(2, '0')
  ).join('');
}

export function fromProfile(
  {
    name,
    size,
    points,
    hero,
    unique,
    legends
  }: Pick<Unit, 'name' | 'size' | 'points' | 'hero' | 'unique' | 'legends'>,
  regiment: number,
  leader: boolean
): Unit {
  return {
    id: newId(),
    name,
    size,
    points,
    hero,
    unique,
    legends,
    regiment,
    leader,
    reinforced: false,
    trait: '',
    artefact: '',
    notes: ''
  };
}

export const copyArmy = (army: Army): Army => ({
  ...army,
  id: newId(),
  revision: 0,
  units: army.units.map((unit) => ({ ...unit, id: newId() }))
});

type Row = Record<string, unknown>;
function record(value: unknown): Row {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected an Age of Sigmar document, entry or option costs.');
  return value as Row;
}

function text(value: unknown, label: string, required = false, max = 120): string {
  if (
    typeof value !== 'string' ||
    (required && !value.trim()) ||
    value.includes('\0') ||
    value.length > max
  )
    throw new Error(
      'Invalid ' + label + '. Use ' + (required ? '1 to ' : 'up to ') + max + ' characters.'
    );
  return value.trim();
}

function id(value: unknown) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(value))
    throw new Error('Invalid document or entry ID.');
  return value;
}

function integer(value: unknown, field: string, min = 0, max = 99999) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max)
    throw new Error('Invalid ' + field + '. Use a whole number from ' + min + ' to ' + max + '.');
  return value;
}

function flag(value: unknown, field: string) {
  if (typeof value !== 'boolean') throw new Error('Invalid ' + field + ' flag.');
  return value;
}

function options<K extends ArmyOption | UnitOption>(row: Row, keys: readonly K[]) {
  const names = {} as Record<K, string>;
  const costs: Partial<Record<K, number>> = {};
  const source = row.costs === undefined ? {} : record(row.costs);
  for (const key of keys) {
    names[key] = text(row[key], key);
    if (source[key] !== undefined) {
      if (!names[key]) throw new Error('Choose an option before setting its cost.');
      costs[key] = integer(source[key], key + ' cost');
    }
  }
  return { ...names, ...(Object.keys(costs).length ? { costs } : {}) };
}

function validateUnit(input: unknown): Unit {
  const row = record(input);
  const unit: Unit = {
    id: id(row.id),
    name: text(row.name, 'unit name', true),
    points: integer(row.points, 'points'),
    size: integer(row.size, 'unit size', 1, 999),
    hero: flag(row.hero, 'hero'),
    unique: flag(row.unique, 'unique'),
    legends: flag(row.legends, 'Legends'),
    reinforced: flag(row.reinforced, 'reinforced'),
    regiment: integer(row.regiment, 'regiment', 0, 5),
    leader: flag(row.leader, 'leader'),
    ...options(row, unitOptions),
    notes: text(row.notes, 'unit notes', false, 4000)
  };
  if (unit.leader && (!unit.hero || !unit.regiment))
    throw new Error('Only a hero in a regiment can lead it.');
  if (unit.reinforced && unit.size === 1)
    throw new Error('Single-model units cannot be reinforced.');
  return unit;
}

export function validateArmy(input: unknown): Army {
  const row = record(input);
  if (row.gameSystem !== 'age-of-sigmar' || row.version !== 1 || row.kind !== undefined)
    throw new Error('Choose a Depot Age of Sigmar army in version 1 format.');
  if (!Array.isArray(row.units) || row.units.length > 200)
    throw new Error('An army must contain a list of up to 200 units.');
  const units = row.units.map(validateUnit);
  if (new Set(units.map((u) => u.id)).size !== units.length) throw new Error('Duplicate unit ID.');
  const leaders = units.filter((u) => u.leader);
  if (new Set(leaders.map((u) => u.regiment)).size !== leaders.length)
    throw new Error(
      'Each regiment can have only one leader. Choose another regiment or change its leader first.'
    );
  return {
    gameSystem: 'age-of-sigmar',
    version: 1,
    id: id(row.id),
    revision: integer(row.revision, 'revision', 0, Number.MAX_SAFE_INTEGER),
    name: text(row.name, 'army name', true),
    faction: text(row.faction, 'faction', true),
    limit: integer(row.limit, 'points limit', 1),
    ...options(row, armyOptions),
    notes: text(row.notes, 'army notes', false, 4000),
    ...(row.collectionId === undefined ? {} : { collectionId: id(row.collectionId) }),
    units
  };
}

export const buildStates = ['sprue', 'built', 'battle-ready', 'parade-ready'] as const;

export interface CollectionItem {
  id: string;
  name: string;
  quantity: number;
  state: (typeof buildStates)[number];
  loadout: string;
  notes: string;
}

export interface AosCollection {
  gameSystem: 'age-of-sigmar';
  kind: 'collection';
  version: 1;
  id: string;
  revision: number;
  name: string;
  faction: string;
  notes: string;
  items: CollectionItem[];
}

export function validateCollection(input: unknown): AosCollection {
  const row = record(input);
  if (row.gameSystem !== 'age-of-sigmar' || row.kind !== 'collection' || row.version !== 1)
    throw new Error('Choose a Depot Age of Sigmar collection in version 1 format.');
  if (!Array.isArray(row.items) || row.items.length > 5000)
    throw new Error('A collection must contain a list of up to 5000 model groups.');
  const items = row.items.map((item): CollectionItem => {
    const entry = record(item);
    const state = buildStates.find((value) => value === entry.state);
    if (!state) throw new Error('Invalid model build state.');
    return {
      id: id(entry.id),
      name: text(entry.name, 'model name', true),
      quantity: integer(entry.quantity, 'model quantity', 1),
      state,
      loadout: text(entry.loadout, 'loadout', false, 500),
      notes: text(entry.notes, 'model notes', false, 4000)
    };
  });
  if (new Set(items.map((item) => item.id)).size !== items.length)
    throw new Error('Duplicate model group ID.');
  return {
    gameSystem: 'age-of-sigmar',
    kind: 'collection',
    version: 1,
    id: id(row.id),
    revision: integer(row.revision, 'revision', 0, Number.MAX_SAFE_INTEGER),
    name: text(row.name, 'collection name', true),
    faction: text(row.faction, 'faction', true),
    notes: text(row.notes, 'collection notes', false, 4000),
    items
  };
}
