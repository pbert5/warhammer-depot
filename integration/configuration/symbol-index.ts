import { orkGlyphRoles } from '@/unit-art/ork-glyph';
import { byValue, symbolGroups } from '@/weapon-icons/assignments';
import { weaponGlyphs } from '@/weapon-icons/weapon-glyph';
import weapons from './weapons.json';
import units from './units.json';
import { slugify } from '@depot/core/utils/slug';
import { orkIconFor } from '@/unit-art/ork-glyph';
import { aeldariModelSymbol, aeldariWeaponSymbol } from '@/weapon-icons/aeldari-defaults';
import { defaultDrukhariSymbol } from '@/weapon-icons/drukhari-defaults';
import { orkModelKeys } from '@/unit-art/ork-model-names';
import atlas from '@/weapon-icons/drukhari-symbols.json';
import catalogue from '@/weapon-icons/catalogue.json';
import { weaponClass } from '@/weapon-icons/weapon-class';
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

// Faction-specific artwork is read-only in the general picker. Usage links to its controls.
export const automaticSymbols = new Map<string, SymbolIndexEntry & { path: string }>();
function artwork(category: string, id: string, path: string, label = title(id)) {
  const key = category.toLowerCase() + ':' + id;
  if (!automaticSymbols.has(key))
    automaticSymbols.set(key, {
      id: key,
      family: key,
      category,
      label,
      path,
      meaning: category + ' symbol',
      values: [key],
      aliases: []
    });
  return key;
}
for (const [id, symbol] of Object.entries(atlas))
  artwork('Drukhari', id, symbol.path, symbol.label);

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

export type Target = {
  name: string;
  kind: string;
  fallback: string;
  aeldari?: string;
  uses: Set<string>;
};
export const targets = new Map<string, Target>();
function add(key: string, name: string, kind: string, fallback: string, source: string) {
  if (!targets.has(key)) targets.set(key, { name, kind, fallback, uses: new Set() });
  targets.get(key)!.uses.add(source);
}
function model(name: string, source: string) {
  if (!name.trim()) return;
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
  if (u.faction === 'aeldari') {
    const matches = new Set<string>();
    for (const name of [u.name, ...u.roles.map((role) => role.name)]) {
      const symbol = aeldariModelSymbol(name, u.name);
      if (symbol) matches.add(artwork('Aeldari', symbol.id, symbol.path));
    }
    if (matches.size) add('aeldari:' + u.unit, u.name, 'Aeldari', [...matches].join('|'), unit);
  }
  if (u.faction === 'drukhari') {
    const id = defaultDrukhariSymbol(u.name);
    add('drukhari:' + slugify(u.name), u.name, 'Drukhari', id ? 'drukhari:' + id : '', unit);
  }
  add('faction:' + u.faction, title(u.faction), 'Factions', '', unit);
}
for (const [name, kind, source] of weapons) {
  const glyphFallback = weaponGlyphs(name, kind === 'melee' ? 'melee' : 'ranged')
    .map(({ id, variant }) => 'glyph:' + id + ':' + variant)
    .join('|');
  const base = name.split(' – ')[0];
  const key = 'weapon:' + name.trim().toLowerCase();
  if (source.startsWith('aeldari/')) {
    const profiles: Record<string, { keywords: string[] }> = catalogue.aeldariWeapons;
    const primary = weaponClass(
      name,
      kind === 'melee' ? 'melee' : 'ranged',
      profiles[name]?.keywords ?? profiles[base]?.keywords ?? []
    );
    const badge = aeldariWeaponSymbol(base);
    const forms = [artwork('Class', primary.id, primary.path)];
    if (badge) forms.push(artwork('Aeldari', badge.id, badge.path));
    add(key, name, 'Weapons', forms.join('|'), source);
    targets.get(key)!.aeldari = forms.join('|');
  } else {
    add(key, name, 'Weapons', glyphFallback, source);
    targets.get(key)!.fallback = glyphFallback;
  }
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
  const target = targets.get(key);
  if (key.startsWith('drukhari:'))
    return values[key]
      ? 'drukhari:' + values[key]
      : (values['faction:drukhari'] ?? target?.fallback ?? '');
  if (key.startsWith('aeldari:')) return values['faction:aeldari'] ?? target?.fallback ?? '';
  const inherited = key.startsWith('model:')
    ? (orkModelKeys(key.slice(6))
        .map((name) => values['model:' + name])
        .find(Boolean) ?? values['faction:orks'])
    : undefined;
  return values[key] ?? inherited ?? target?.fallback ?? '';
}
export function indexUsage(values: Values) {
  const usage = new Map<string, string[]>();
  for (const [key, target] of targets) {
    const active = effectiveSymbol(key, values);
    const forms = new Set(active.split('|'));
    if (forms.delete('default') || !values[key]) {
      if (active.startsWith('default|')) target.fallback.split('|').forEach((id) => forms.add(id));
      target.aeldari?.split('|').forEach((id) => forms.add(id));
    }
    for (const part of forms) {
      if (!part) continue;
      if (!usage.has(part)) usage.set(part, []);
      usage.get(part)!.push(key);
    }
  }
  return usage;
}

export function targetSheet(key: string) {
  return /^(aeldari|drukhari):/.test(key) ? 'factions' : 'symbols';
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
