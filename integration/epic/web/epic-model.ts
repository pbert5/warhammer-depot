// Shared by the editor, API and backup reader. A preset supplies defaults only.
// Saved selections retain their names and costs across catalogue updates.
export interface EpicEntry {
  id: string;
  name: string;
  role: string;
  quantity: number;
  points: number;
  notes: string;
}

export interface EpicDetachment {
  id: string;
  name: string;
  template: string;
  notes: string;
  entries: EpicEntry[];
}

export interface EpicArmy {
  gameSystem: 'epic-40k';
  version: 1;
  id: string;
  revision: number;
  name: string;
  faction: string;
  budget: number;
  notes: string;
  detachments: EpicDetachment[];
}

export const detachmentPoints = (detachment: EpicDetachment) =>
  detachment.entries.reduce((sum, entry) => sum + entry.quantity * entry.points, 0);

export const armyPoints = (army: EpicArmy) =>
  army.detachments.reduce((sum, detachment) => sum + detachmentPoints(detachment), 0);

function text(value: unknown, field: string, max = 100, optional = false): string {
  if (
    typeof value !== 'string' ||
    value.includes('\0') ||
    value.length > max ||
    (!optional && !value.trim())
  )
    throw new Error(
      'Invalid ' + field + '. Use ' + (optional ? 'up to ' : '1 to ') + max + ' characters.'
    );
  return value.trim();
}

function integer(value: unknown, field: string, max: number, min = 0): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < min || value > max)
    throw new Error('Invalid ' + field + '. Use a whole number from ' + min + ' to ' + max + '.');
  return value;
}

function fields(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Expected an Epic army, detachment or entry.');
  return value as Record<string, unknown>;
}

function common(row: Record<string, unknown>) {
  const { id } = row;
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{1,100}$/.test(id))
    throw new Error('Invalid Epic ID.');
  return { id, name: text(row.name, 'name'), notes: text(row.notes, 'notes', 4000, true) };
}

function rows<T extends { id: string }>(
  value: unknown,
  label: string,
  parse: (input: unknown) => T
): T[] {
  if (!Array.isArray(value) || value.length > 200)
    throw new Error('Expected a list of at most 200 ' + label + '.');
  const items = value.map(parse);
  if (new Set(items.map((item) => item.id)).size !== items.length)
    throw new Error('Duplicate ID in ' + label + '.');
  return items;
}

function entry(input: unknown): EpicEntry {
  const row = fields(input);
  return {
    ...common(row),
    role: text(row.role, 'role', 60),
    quantity: integer(row.quantity, 'quantity', 999, 1),
    points: integer(row.points, 'points', 999999)
  };
}

function detachment(input: unknown): EpicDetachment {
  const row = fields(input);
  return {
    ...common(row),
    template: text(row.template, 'detachment template', 150, true),
    entries: rows(row.entries, 'entries', entry)
  };
}

export function validateEpicArmy(input: unknown): EpicArmy {
  const row = fields(input);
  if (row.gameSystem !== 'epic-40k' || row.version !== 1)
    throw new Error('Choose a version 1 Epic 40,000 army file.');
  return {
    gameSystem: 'epic-40k',
    version: 1,
    ...common(row),
    revision: integer(row.revision, 'revision', Number.MAX_SAFE_INTEGER),
    faction: text(row.faction, 'faction'),
    budget: integer(row.budget, 'points limit', 9999999),
    detachments: rows(row.detachments, 'detachments', detachment)
  };
}
