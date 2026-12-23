import { useMemo, useState } from 'react';
import { SymbolPicker } from './symbol-picker';
import { catalogueUsage, symbolEntries } from './symbol-index';
import './configuration-symbols.css';
import catalogue from '@/weapon-icons/catalogue.json';

type SheetProps = {
  values: Record<string, string>;
  layer?: Record<string, string>;
  set: (changes: Record<string, string | null>) => void;
  filter?: string;
  personal?: { favourites: string[]; [key: string]: unknown };
  updatePersonal?: (personal: { favourites: string[]; [key: string]: unknown }) => void;
};

const symbolKeys = ['model:', 'weapon:', 'faction:', 'action:', 'alias:'];
const readable = (key: string) => key.split(':').slice(1).join(':').replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function Symbols({ values, layer = {}, set, filter = '', personal, updatePersonal }: SheetProps) {
  const [query, setQuery] = useState(filter);
  const [category, setCategory] = useState('');
  const [selected, setSelected] = useState('');
  const [checked, setChecked] = useState<string[]>([]);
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
  const usage = useMemo(() => catalogueUsage(values), [values]);
  const families = symbolEntries('', category);

  return <section className="configuration-symbol-sheet" aria-labelledby="configuration-symbols-title">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div><h2 id="configuration-symbols-title">Symbols</h2><p>Assign readable model and weapon targets to ordered symbol families.</p></div>
      <label>Search assignments<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} /></label>
    </header>
    <div className="configuration-symbol-layout">
      <div className="configuration-symbol-targets" role="listbox" aria-label="Symbol assignments">
        {keys.map((key) => <div key={key} className="configuration-symbol-target-row"><input type="checkbox" aria-label={`Select ${readable(key)}`} checked={checked.includes(key)} onChange={() => setChecked((current) => current.includes(key) ? current.filter((item) => item !== key) : [...current, key])} /><button type="button" role="option" aria-selected={selected === key} onClick={() => setSelected(key)}>
          <span>{readable(key)}</span><small>{usage.get(values[key])?.length ?? 0} uses</small>{layer[key] && <mark>Override</mark>}
        </button></div>)}
        {!keys.length && <p role="status">No assignments match this search.</p>}
      </div>
      <div className="configuration-symbol-editor">
        {selected ? <><h3>{readable(selected)}</h3><p>Current: {current || 'Inherited default'}</p>
          <label>Filter symbol families<select value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{[...new Set(families.map((entry) => entry.category))].map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <div className="flex gap-2"><SymbolPicker value={current} paired={selected.startsWith('weapon:')} onChange={(value) => set({ [selected]: value })} query="" category={category} /><button type="button" disabled={!checked.length} onClick={() => current && set(Object.fromEntries(checked.map((key) => [key, current])))}>Apply current to selected ({checked.length})</button></div>
          {personal && updatePersonal && <button type="button" onClick={() => updatePersonal({ ...personal, favourites: personal.favourites.includes(selected) ? personal.favourites.filter((item) => item !== selected) : [...personal.favourites, selected] })}>{personal.favourites.includes(selected) ? 'Remove favourite' : 'Favourite assignment'}</button>}
          <button type="button" disabled={!layer[selected]} onClick={() => set({ [selected]: null })}>Reset override</button>
        </> : <p>Select an assignment to edit its symbol.</p>}
      </div>
    </div>
  </section>;
}

export { Symbols };
