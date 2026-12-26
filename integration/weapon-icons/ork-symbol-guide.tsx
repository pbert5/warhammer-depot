import { symbolColor } from './symbol-color';
import { useState } from 'react';
import { UnitViewSwitch, useUnitView } from '@/unit-art/unit-view';
import { useGridSettings } from '@/unit-art/grid-settings';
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
  const { view } = useUnitView();
  const { details } = useGridSettings(view === 'grid' ? 'cards' : view);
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
      <UnitViewSwitch features={['details']} selector=".symbol-results" />
      {results.length === 0 && <p role="status" className="text-muted">No symbols match your search.</p>}
      {categories.map(({ value, label }) => {
        const group = results.filter((entry) => entry.category === value);
        if (group.length === 0) return null;
        return (
          <div key={value} className="flex flex-col gap-2">
            <h3 className="font-semibold text-foreground">{label}</h3>
            <ul className={'symbol-results ' + (view === 'quick' ? 'quick-tiles' : 'rules-reference-grid')}>
              {group.map(entry => {
                const usage = assigned.get(entry.assignmentKey);
                const description = (
                  <>
                    {entry.meaning && <span className="text-sm text-muted">{entry.meaning}</span>}
                    {usage && <span className="text-sm text-accent">Assigned to {usage.join(', ')}</span>}
                  </>
                );
                return (
                  <li key={entry.id} className="min-w-0 rounded-sm border border-border-subtle bg-surface-card [overflow-wrap:anywhere]">
                    <details open={view !== 'quick' && details}>
                      <summary className="focus-ring-primary min-h-11 cursor-pointer p-2 text-sm font-semibold">
                        {entry.symbol}
                        {entry.label}
                        {view === 'quick' && details && usage && <span className="block text-xs text-accent">{usage.length} assigned</span>}
                      </summary>
                      <div className="flex flex-col px-2 pb-2">
                        {description}
                        {!entry.meaning && !usage && <span className="text-sm text-muted">No assignments</span>}
                      </div>
                    </details>
                  </li>
                );
              })}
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
