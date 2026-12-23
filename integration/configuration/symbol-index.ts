import { orkGlyphRoles } from '@/unit-art/ork-glyph';
import { byValue, symbolGroups } from '@/weapon-icons/assignments';
import { weaponGlyphs } from '@/weapon-icons/weapon-glyph';
import weapons from './weapons.json';
import units from './units.json';
import { slugify } from '@depot/core/utils/slug';
import { orkIconFor } from '@/unit-art/ork-glyph';
import type { Values } from './schema';

export type SymbolIndexEntry = {
  id: string;
  family: string;
  label: string;
  meaning: string;
  category: string;
  values: string[];
  aliases: string[];
};

const title = (value: string) =>
  value.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export const symbolIndex: SymbolIndexEntry[] = symbolGroups.map((group) => ({
  id: group.id,
  family: group.id,
  label: group.label,
  meaning: group.meaning,
  category: group.category,
  values: group.options.map((option) => option.value),
  aliases: []
}));

for (const [, [role, ...aliases]] of orkGlyphRoles) {
  const id = `model:${role}`;
  const entry = symbolIndex.find((item) => item.id === id);
  if (entry) entry.aliases.push(...aliases.map(title));
}

export const symbolByValue = byValue;

export function fuzzyScore(
  query: string,
  entry: Pick<SymbolIndexEntry, 'label' | 'meaning' | 'aliases'>
): number {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return 0;
  const fields = [entry.label, entry.meaning, ...entry.aliases].map((field) =>
    field.toLocaleLowerCase()
  );
  let best = -1;
  for (const field of fields) {
    if (field === needle) best = Math.max(best, 1000);
    else if (field.startsWith(needle)) best = Math.max(best, 700 - field.length);
    else if (field.includes(needle)) best = Math.max(best, 400 - field.length);
    else {
      let cursor = 0;
      for (const char of needle) {
        cursor = field.indexOf(char, cursor);
        if (cursor < 0) break;
        cursor++;
      }
      if (cursor >= needle.length) best = Math.max(best, 100 - field.length);
    }
  }
  return best;
}

export type Target = { name: string; kind: string; fallback: string; uses: Set<string> };
export const targets = new Map<string, Target>();
function add(key: string, name: string, kind: string, fallback: string, source: string) {
  if (!targets.has(key)) targets.set(key, { name, kind, fallback, uses: new Set() });
  targets.get(key)!.uses.add(source);
}
function model(name: string, source: string) {
  const icon = orkIconFor(name);
  const role = orkGlyphRoles.find(([glyph, , mark]) => glyph === icon.glyph && mark === icon.mark);
  add('model:' + slugify(name), name, 'Models', 'model:' + (role?.[1][0] ?? 'boy'), source);
}
for (const u of units) {
  const unit = u.faction + '/' + u.unit;
  if (u.faction === 'orks') {
    model(u.name, unit);
    for (const role of u.roles) model(role.name, unit);
  }
  add('faction:' + u.faction, title(u.faction), 'Factions', '', unit);
}
for (const [name, kind, source] of weapons) {
  const fallback = weaponGlyphs(name, kind === 'melee' ? 'melee' : 'ranged')
    .map(({ id, variant }) => 'glyph:' + id + ':' + variant)
    .join('|');
  add('weapon:' + name.trim().toLowerCase(), name, 'Weapons', fallback, source);
  const base = name.split(' – ')[0];
  if (base !== name)
    add(
      'weapon:' + base.trim().toLowerCase(),
      base,
      'Weapons',
      weaponGlyphs(base)
        .map(({ id, variant }) => 'glyph:' + id + ':' + variant)
        .join('|'),
      source
    );
}
for (const name of ['Home', 'Rules', 'Armies', 'Settings']) {
  add('action:' + name.toLowerCase(), name, 'Navigation', '', 'Navigation bar');
}

export function effectiveSymbol(key: string, values: Values) {
  return (
    values[key] ??
    (key.startsWith('model:') ? values['faction:orks'] : undefined) ??
    targets.get(key)?.fallback ??
    ''
  );
}
export function indexUsage(values: Values) {
  const usage = new Map<string, string[]>();
  for (const key of targets.keys()) {
    for (const part of effectiveSymbol(key, values).split('|')) {
      if (!part) continue;
      if (!usage.has(part)) usage.set(part, []);
      usage.get(part)!.push(key);
    }
  }
  return usage;
}

export function symbolEntries(
  query: string,
  category = '',
  values: Values = {}
): SymbolIndexEntry[] {
  return symbolIndex
    .filter((entry) => !category || entry.category === category)
    .map((entry, order) => ({
      entry,
      score: fuzzyScore(query, {
        ...entry,
        aliases: [...entry.aliases, entry.category, values['alias:' + entry.id] ?? '']
      }),
      order
    }))
    .filter(({ score }) => !query.trim() || score >= 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ entry }) => entry);
}
