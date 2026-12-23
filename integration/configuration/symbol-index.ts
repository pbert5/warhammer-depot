import { orkGlyphRoles } from '@/unit-art/ork-glyph';
import { orkGlyphs } from '@/weapon-icons/ork-glyph';
import { byValue, symbolGroups, type Assignments } from '@/weapon-icons/assignments';
import { weaponGlyphs } from '@/weapon-icons/weapon-glyph';
import catalogue from '@/weapon-icons/catalogue.json';

export type SymbolIndexEntry = {
  id: string;
  family: string;
  label: string;
  meaning: string;
  category: string;
  values: string[];
  aliases: string[];
};

const title = (value: string) => value.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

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

export function fuzzyScore(query: string, entry: Pick<SymbolIndexEntry, 'label'|'meaning'|'aliases'>): number {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return 0;
  const fields = [entry.label, entry.meaning, ...entry.aliases].map((field) => field.toLocaleLowerCase());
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

export function symbolUsage(assignments: Assignments): Map<string, string[]> {
  const usage = new Map<string, string[]>();
  for (const [kind, rows] of Object.entries(assignments)) {
    if (kind === 'version') continue;
    for (const [target, value] of Object.entries(rows as Record<string, string>)) {
      for (const part of value.split('|')) {
        if (!part) continue;
        usage.set(part, [...(usage.get(part) ?? []), `${kind}:${target}`]);
      }
    }
  }
  return usage;
}

/** Reverse index from the production catalogue, including fallback weapon
 * inference. It intentionally starts from catalogue rows so an empty workbook
 * still explains every symbol currently in use. */
export function catalogueUsage(values: Record<string, string> = {}): Map<string, string[]> {
  const usage = new Map<string, string[]>();
  const add = (symbol: string, target: string) => usage.set(symbol, [...(usage.get(symbol) ?? []), target]);
  for (const name of catalogue.models) {
    const key = `model:${name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    add(values[key] ?? key, `model:${name}`);
  }
  for (const [name, kind] of Object.entries(catalogue.weapons)) {
    const key = `weapon:${name.toLocaleLowerCase()}`;
    const configured = values[key];
    if (configured) configured.split('|').forEach(symbol => add(symbol, `weapon:${name}`));
    else weaponGlyphs(name, kind as 'melee' | 'ranged').forEach(({ id, variant }) => add(`glyph:${id}:${variant}`, `weapon:${name}`));
  }
  return usage;
}

export function symbolEntries(query = '', category = ''): SymbolIndexEntry[] {
  return symbolIndex
    .filter((entry) => !category || entry.category === category)
    .map((entry, order) => ({ entry, score: fuzzyScore(query, entry), order }))
    .filter(({ score }) => !query.trim() || score >= 0)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map(({ entry }) => entry);
}
