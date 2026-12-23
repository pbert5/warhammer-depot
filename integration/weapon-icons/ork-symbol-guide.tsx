import { symbolColor } from './symbol-color';
import { useState } from 'react';
import { Search, SelectField } from '@/components/ui';
import { DefaultModelGlyph } from '@/unit-art/model-glyph';
import { orkGlyphRoles } from '@/unit-art/ork-glyph';
import { orkGlyphMask, orkGlyphs } from './ork-glyph';
import library from './ork-glyphs';
import { defaultSymbol, roleName, useAssignments } from './assignments';

const categories = [
  { value: 'clans and groups', label: 'Clans and groups' },
  { value: 'glyphs', label: 'Glyphs' },
  { value: 'runes', label: 'Runes and numerals' },
  { value: 'models', label: 'Depot model icons' }
];

const markMeanings = { boss: 'Boss or leader', mek: 'Mek', warp: 'Psyker' };

const entries = [
  ...orkGlyphs.map((glyph) => ({
    ...glyph,
    assignmentKey: `glyph:${glyph.id}`,
    symbol: (
      <div className="flex flex-wrap gap-1 text-accent" aria-hidden="true">
        {Array.from({ length: glyph.variants }, (_, variant) => (
          <span key={variant} data-symbol-color={symbolColor(glyph.id)} className="size-8 shrink-0 bg-current" style={orkGlyphMask(glyph, variant)} />
        ))}
      </div>
    )
  })),
  ...orkGlyphRoles.map(([, [role, ...aliases], mark]) => ({
    id: `model-${role}`,
    assignmentKey: `model:${role}`,
    category: 'models',
    label: roleName(role),
    meaning: [...aliases.map(roleName), mark && markMeanings[mark]].filter(Boolean).join(', '),
    symbol: <span className="text-accent"><DefaultModelGlyph faction="orks" role={role} size={32} /></span>
  }))
];

export const orkSymbolCount = entries.length;

const normalize = (value: string) => value.toLowerCase().replace(/[’']/g, '').trim();

export function OrkSymbolGuide() {
  const { data } = useAssignments();
  const assigned = new Map<string, string[]>();
  for (const group of ['models', 'weapons'] as const) {
    for (const [name, value] of Object.entries(data[group])) {
      const label = group === 'models' ? roleName(name) : name;
      for (const symbol of typeof value === 'string' ? [value] : new Set(value)) {
        if (symbol === defaultSymbol) continue;
        const [type, id, variant] = symbol.split(':');
        const key = `${type}:${id}`;
        const suffix = variant ? ` (form ${Number(variant) + 1})` : '';
        assigned.set(key, [...(assigned.get(key) ?? []), label + suffix]);
      }
    }
  }
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const search = normalize(query);
  const results = entries.filter((entry) =>
    (!category || entry.category === category) &&
    normalize(`${entry.label} ${entry.meaning} ${assigned.get(entry.assignmentKey)?.join(' ') ?? ''}`).includes(search)
  );

  return (
    <section className="flex flex-col gap-4" aria-labelledby="ork-symbol-guide-title">
      <h2 id="ork-symbol-guide-title" className="text-lg font-semibold text-foreground">Ork symbol guide</h2>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
        <Search
          label="Search symbols"
          placeholder="Search names and meanings"
          value={query}
          onChange={setQuery}
          clearable
        />
        <SelectField
          aria-label="Symbol category"
          value={category}
          onChange={(event) => setCategory(event.currentTarget.value)}
          options={[{ value: '', label: 'All categories' }, ...categories]}
        />
      </div>
      {results.length === 0 && <p role="status" className="text-muted">No symbols match your search.</p>}
      {categories.map(({ value, label }) => {
        const group = results.filter((entry) => entry.category === value);
        if (group.length === 0) return null;
        return (
          <div key={value} className="flex flex-col gap-2">
            <h3 className="font-semibold text-foreground">{label}</h3>
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {group.map((entry) => (
                <li key={entry.id} className="flex flex-col gap-2 rounded-sm border border-border-subtle bg-surface-soft p-3">
                  {entry.symbol}
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium text-foreground">{entry.label}</span>
                    {entry.meaning && <span className="text-sm text-muted">{entry.meaning}</span>}
                    {assigned.has(entry.assignmentKey) && (
                      <span className="text-sm text-accent [overflow-wrap:anywhere]">
                        Assigned to {assigned.get(entry.assignmentKey)?.join(', ')}
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {results.some((entry) => entry.category !== 'models') && (
        <p className="text-xs text-subtle">{library.source}</p>
      )}
    </section>
  );
}
