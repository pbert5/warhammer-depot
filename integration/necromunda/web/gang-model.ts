// Shared by the API, portable backup reader and gang editor. Keep this free of UI dependencies.
export const statuses = [
  'Active',
  'Recovery',
  'Captured',
  'Enslaved',
  'Starved',
  'Retired',
  'Dead'
] as const;
export const defaultEdition = '2026' as const;
export const statLabels = ['M', 'WS', 'BS', 'S', 'T', 'W', 'I', 'A', 'Ld', 'Cl', 'Wil', 'Int'];

export interface Item {
  name: string;
  cost: number;
}

export interface Fighter extends Item {
  id: string;
  type: string;
  role: string;
  xp: number;
  status: (typeof statuses)[number];
  stats: (number | null)[];
  equipment: Item[];
  skills: string[];
  notes: string;
  /** A user-supplied compressed portrait, stored as a bounded data URL. */
  photo?: string;
  ownerId?: string;
  edition?: '2023' | '2026';
  save?: number;
}

export interface Gang {
  gameSystem: 'necromunda';
  version: 1;
  id: string;
  revision: number;
  name: string;
  house: string;
  budget: number;
  credits: number;
  reputation: number;
  campaign: string;
  variant: string;
  notes: string;
  fighters: Fighter[];
  stash: Item[];
  vehicles: Item[];
}

export const collectionKinds = ['Fighter', 'Vehicle', 'Equipment'] as const;
export const collectionStates = ['Unbuilt', 'Built', 'Primed', 'Painted'] as const;

export interface CollectionItem {
  id: string;
  kind: (typeof collectionKinds)[number];
  house: string;
  name: string;
  quantity: number;
  state: (typeof collectionStates)[number];
  notes: string;
}

export interface NecromundaCollection {
  revision: number;
  items: CollectionItem[];
}

function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected a gang, fighter or item.');
  return value as Record<string, unknown>;
}

function text(value: unknown, field: string, optional = false, max = 100): string {
  if (
    typeof value !== 'string' ||
    (!optional && !value.trim()) ||
    value.length > max ||
    value.includes('\0')
  )
    throw new Error(`Invalid ${field}. Use ${optional ? 'up to' : '1 to'} ${max} characters.`);
  return value.trim();
}

function id(value: unknown): string {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(value))
    throw new Error('Invalid gang or fighter ID.');
  return value;
}

function number(value: unknown, field: string, max = 9999999): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0 || value > max)
    throw new Error(`Invalid ${field}. Use a whole number from 0 to ${max}.`);
  return value;
}

function list<T>(value: unknown, field: string, parse: (entry: unknown) => T): T[] {
  if (!Array.isArray(value) || value.length > 200)
    throw new Error(`Invalid ${field} list. Include at most 200 entries.`);
  return value.map(parse);
}

function item(value: unknown): Item {
  const entry = record(value);
  return { name: text(entry.name, 'name'), cost: number(entry.cost, 'cost') };
}

function fighter(value: unknown): Fighter {
  const entry = record(value);
  const status = statuses.find((s) => s === entry.status);
  if (!status) throw new Error('Unknown fighter status.');
  const stats = list(entry.stats, 'stats', (stat) =>
    stat === null ? null : number(stat, 'stat', 99)
  );
  if (stats.length !== statLabels.length) throw new Error('Expected 12 fighter characteristics.');
  const photo = entry.photo;
  if (entry.edition !== undefined && entry.edition !== '2023' && entry.edition !== '2026')
    throw new Error('Invalid fighter edition.');
  if (
    photo !== undefined &&
    (typeof photo !== 'string' ||
      photo.length > 50_000 ||
      !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(photo))
  )
    throw new Error('Invalid fighter photo. Use a JPEG, PNG or WebP image under 50 KB.');
  return {
    ...item(entry),
    ...(entry.edition === undefined ? {} : { edition: entry.edition }),
    ...(entry.save === undefined ? {} : { save: number(entry.save, 'armour save', 99) }),
    id: id(entry.id),
    ...(entry.ownerId === undefined ? {} : { ownerId: id(entry.ownerId) }),
    type: text(entry.type, 'fighter type'),
    role: text(entry.role, 'role', true),
    xp: number(entry.xp, 'XP'),
    status,
    stats,
    equipment: list(entry.equipment, 'equipment', item),
    skills: list(entry.skills, 'skills', (s) => text(s, 'skill')),
    notes: text(entry.notes, 'fighter notes', true, 4000),
    ...(photo === undefined ? {} : { photo })
  };
}

export function validateGang(input: unknown): Gang {
  const entry = record(input);
  if (entry.gameSystem !== 'necromunda' || entry.version !== 1)
    throw new Error('Unsupported Necromunda gang format.');
  const fighters = list(entry.fighters, 'fighters', fighter);
  if (new Set(fighters.map((f) => f.id)).size !== fighters.length)
    throw new Error('Duplicate fighter ID.');
  return {
    gameSystem: 'necromunda',
    version: 1,
    id: id(entry.id),
    name: text(entry.name, 'gang name'),
    revision: number(entry.revision, 'revision', Number.MAX_SAFE_INTEGER),
    house: text(entry.house, 'gang type'),
    budget: number(entry.budget, 'credit limit'),
    credits: number(entry.credits, 'credits'),
    reputation: number(entry.reputation, 'reputation'),
    campaign: text(entry.campaign, 'campaign', true),
    variant: text(entry.variant, 'variant', true),
    notes: text(entry.notes, 'gang notes', true, 4000),
    fighters,
    stash: list(entry.stash, 'stash', item),
    vehicles: list(entry.vehicles, 'vehicles', item)
  };
}

export function validateNecromundaCollection(input: unknown): NecromundaCollection {
  const entry = record(input);
  if (!Array.isArray(entry.items) || entry.items.length > 1000)
    throw new Error('Invalid collection items list. Include at most 1000 entries.');
  const items = entry.items.map((value) => {
    const item = record(value);
    const kind = collectionKinds.find((candidate) => candidate === item.kind);
    if (!kind) throw new Error('Unknown collection item kind.');
    const state = collectionStates.find((candidate) => candidate === item.state);
    if (!state) throw new Error('Unknown collection item state.');
    const quantity = number(item.quantity, 'quantity', 999);
    if (quantity < 1) throw new Error('Invalid quantity. Use a whole number from 1 to 999.');
    return {
      id: id(item.id),
      kind,
      house: text(item.house, 'house'),
      name: text(item.name, 'name'),
      quantity,
      state,
      notes: text(item.notes, 'collection item notes', true, 4000)
    };
  });
  if (new Set(items.map((item) => item.id)).size !== items.length)
    throw new Error('Duplicate collection item ID.');
  return {
    revision: number(entry.revision, 'revision', Number.MAX_SAFE_INTEGER),
    items
  };
}
