import { useMemo, useState } from 'react';
import { SymbolPicker } from './symbol-picker';
import { symbolEntries, symbolUsage } from './symbol-index';
import './configuration-symbols.css';
import catalogue from '@/weapon-icons/catalogue.json';

type SheetProps = {
  values: Record<string, string>;
  layer?: Record<string, string>;
  set: (changes: Record<string, string | null>) => void;
  filter?: string;
};

const symbolKeys = ['model:', 'weapon:', 'faction:', 'action:', 'alias:'];
const readable = (key: string) => key.split(':').slice(1).join(':').replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function Symbols({ values, layer = {}, set, filter = '' }: SheetProps) {
  const [query, setQuery] = useState(filter);
  const [category, setCategory] = useState('');
  const [selected, setSelected] = useState('');
  const catalogueKeys = useMemo(() => [
    ...catalogue.models.map((name) => ['model:' + name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''), name] as const),
    ...Object.keys(catalogue.weapons).map((name) => ['weapon:' + name.toLocaleLowerCase(), name] as const)
  ], []);
  const keys = useMemo(() => [...new Map([
    ...catalogueKeys,
    ...Object.keys(values).filter((key) => symbolKeys.some((prefix) => key.startsWith(prefix))).map((key) => [key, readable(key)] as const)
  ])].filter(([key, label]) => !query || `${key} ${label}`.toLocaleLowerCase().includes(query.toLocaleLowerCase()))
    .map(([key]) => key).sort(), [values, query, catalogueKeys]);
  const current = selected ? values[selected] : undefined;
  const usage = useMemo(() => symbolUsage({ version: 1, models: Object.fromEntries(Object.entries(values).filter(([key]) => key.startsWith('model:')).map(([key, value]) => [key.slice(6), value])), weapons: Object.fromEntries(Object.entries(values).filter(([key]) => key.startsWith('weapon:')).map(([key, value]) => [key.slice(7), value])) }), [values]);
  const families = symbolEntries('', category);

  return <section className="configuration-symbol-sheet" aria-labelledby="configuration-symbols-title">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 id="configuration-symbols-title">Symbols</h2><p>Assign readable model and weapon targets to ordered symbol families.</p></div>
      <label>Search assignments<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    </header>
    <div className="configuration-symbol-layout">
      <div className="configuration-symbol-targets" role="listbox" aria-label="Symbol assignments">
        {keys.map((key) => <button type="button" key={key} role="option" aria-selected={selected === key} onClick={() => setSelected(key)}>
          <span>{readable(key)}</span><small>{usage.get(values[key])?.length ?? 0} uses</small>{layer[key] && <mark>Override</mark>}
        </button>)}
        {!keys.length && <p role="status">No assignments match this search.</p>}
      </div>
      <div className="configuration-symbol-editor">
        {selected ? <><h3>{readable(selected)}</h3><p>Current: {current || 'Inherited default'}</p>
          <label>Filter symbol families<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{[...new Set(families.map((entry) => entry.category))].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <SymbolPicker value={current} paired={selected.startsWith('weapon:')} onChange={(value) => set({ [selected]: value })} query="" category={category} />
          <button type="button" disabled={!layer[selected]} onClick={() => set({ [selected]: null })}>Reset override</button>
        </> : <p>Select an assignment to edit its symbol.</p>}
      </div>
    </div>
  </section>;
}

export { Symbols };
