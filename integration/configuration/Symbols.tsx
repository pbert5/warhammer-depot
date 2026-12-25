import { ListChecks } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AssignedSymbol } from '@/unit-art/model-glyph';
import { byValue } from '@/weapon-icons/assignments';
import { SymbolPicker } from './symbol-picker';
import {
  automaticSymbols,
  effectiveSymbol,
  indexUsage,
  targets,
  symbolIndex,
  targetSheet
} from './symbol-index';
import type { SheetProps } from './schema';
import './configuration-symbols.css';

function SymbolPreview({ value, size = 32 }: { value: string; size?: number }) {
  const artwork = automaticSymbols.get(value);
  if (artwork)
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="currentColor"
        aria-label={artwork.label}
      >
        <path d={artwork.path} fillRule="evenodd" />
      </svg>
    );
  if (value === 'default') return <span>Auto</span>;
  return <AssignedSymbol value={value} size={size} />;
}

function Usage({ values, filter, go, layer, set }: SheetProps) {
  const usage = useMemo(() => indexUsage(values), [values]);
  const [show, select] = useState('all');
  const [selected, setSelected] = useState('');
  const [query, setQuery] = useState(filter);
  const rows = useMemo(
    () =>
      [...symbolIndex, ...automaticSymbols.values()]
        .flatMap((entry) =>
          entry.values.map((value) => ({
            entry,
            value,
            uses: usage.get(value) ?? []
          }))
        )
        .filter(
          ({ entry, uses }) =>
            (show === 'all' || (show === 'used') === Boolean(uses.length)) &&
            [
              entry.label,
              entry.meaning,
              entry.category,
              values['alias:' + entry.id] ?? '',
              ...uses
            ].some((text) => text.toLowerCase().includes(query.toLowerCase()))
        ),
    [usage, show, query, values]
  );
  const item = rows.find((row) => row.value === selected) ?? rows[0];
  const key = item && 'alias:' + item.entry.id;
  return (
    <section className="configuration-symbol-sheet">
      <div className="cfg-tools configuration-symbol-local-tools">
        <h2>Where used</h2>
        <input
          type="search"
          aria-label="Search configuration"
          placeholder="Search symbols or targets"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <select aria-label="Filter use" value={show} onChange={(e) => select(e.target.value)}>
          <option value="all">All forms</option>
          <option value="used">In use</option>
          <option value="unused">Unused</option>
        </select>
        <span>{rows.length} forms</span>
      </div>

      <div className="configuration-symbol-layout">
        <div className="configuration-symbol-targets">
          {rows.map((row) => (
            <button
              key={row.value}
              type="button"
              aria-pressed={item?.value === row.value}
              onClick={() => setSelected(row.value)}
            >
              <SymbolPreview value={row.value} size={22} />{' '}
              {byValue.get(row.value)?.label ?? row.entry.label}
              <small>{row.uses.length}</small>
            </button>
          ))}
        </div>
        {item && (
          <div className="configuration-symbol-editor">
            <div className="cfg-tools">
              <SymbolPreview value={item.value} size={48} />
              <h3>{byValue.get(item.value)?.label ?? item.entry.label}</h3>
            </div>
            <p>{item.entry.meaning}</p>
            {!automaticSymbols.has(item.value) && (
              <label>
                Family aliases{' '}
                <input
                  value={layer[key] ?? ''}
                  placeholder={values[key] ?? 'Search terms'}
                  onChange={(e) => set({ [key]: e.target.value || null })}
                />
              </label>
            )}
            <h3>{item.uses.length} matching targets</h3>
            <div className="configuration-symbol-targets">
              {item.uses.map((target) => (
                <button key={target} type="button" onClick={() => go(targetSheet(target), target)}>
                  {targets.get(target)?.name} <small>{targets.get(target)?.kind}</small>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function Assignments(props: SheetProps) {
  const { values, layer, set, filter } = props;
  const [category, setCategory] = useState('');
  const [selected, setSelected] = useState('');
  const [checked, setChecked] = useState<string[]>([]);
  const [limit, setLimit] = useState(80);
  const [query, setQuery] = useState(filter);
  const [multiSelect, setMultiSelect] = useState(false);
  const keys = useMemo(
    () =>
      [...targets]
        .filter(
          ([key, target]) =>
            targetSheet(key) === 'symbols' &&
            (!category || target.kind === category) &&
            (targets.has(query)
              ? key === query
              : (key + ' ' + target.name).toLowerCase().includes(query.toLowerCase()))
        )
        .sort((a, b) => a[1].name.localeCompare(b[1].name)),
    [query, category]
  );
  const key = keys.find(([k]) => selected === k)?.[0] ?? keys[0]?.[0];
  const target = targets.get(key);
  const effective = key ? effectiveSymbol(key, values) : '';
  const current = effective.split('|').some((value) => automaticSymbols.has(value))
    ? ''
    : effective;
  const usage = useMemo(() => indexUsage(values), [values]);
  return (
    <section className="configuration-symbol-sheet">
      <div className="configuration-symbol-layout">
        <div className="cfg-target-panel">
          <div className="cfg-target-heading">
            <h2>Symbol assignments</h2>
            <span>{keys.length.toLocaleString()}</span>
          </div>
          <div className="configuration-symbol-local-tools">
            <input
              type="search"
              aria-label="Search configuration"
              placeholder="Search targets"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setSelected('');
              }}
            />
            <select
              aria-label="Assignment type"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">All targets</option>
              {['Models', 'Weapons', 'Factions', 'Navigation'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
            <button
              type="button"
              aria-pressed={multiSelect}
              aria-label="Select multiple"
              title="Select multiple"
              onClick={() => {
                setMultiSelect(!multiSelect);
                setChecked([]);
              }}
            >
              <ListChecks size={17} aria-hidden="true" />
            </button>
          </div>
          <div
            className="configuration-symbol-targets"
            key={query + category}
            aria-label="Symbol assignments"
          >
            {keys.slice(0, limit).map(([k, row]) => (
              <div key={k} className="configuration-symbol-target-row">
                {multiSelect && (
                  <input
                    type="checkbox"
                    aria-label={'Select ' + row.name}
                    checked={checked.includes(k)}
                    onChange={() =>
                      setChecked((old) =>
                        old.includes(k) ? old.filter((id) => id !== k) : [...old, k]
                      )
                    }
                  />
                )}
                <button type="button" aria-pressed={key === k} onClick={() => setSelected(k)}>
                  <span className="cfg-target-art">
                    {effectiveSymbol(k, values)
                      .split('|')
                      .filter(Boolean)
                      .map((symbol, i) => (
                        <SymbolPreview key={i} value={symbol} size={21} />
                      ))}
                  </span>
                  <span>
                    {row.name}
                    <small>
                      {row.kind}
                      {layer[k] && ' · Edited'}
                    </small>
                  </span>
                </button>
              </div>
            ))}
            {keys.length > limit && (
              <button type="button" onClick={() => setLimit((n) => n + 100)}>
                Show more targets
              </button>
            )}
            {!keys.length && <p role="status">No assignments match this search.</p>}
          </div>
        </div>
        {target && (
          <div className="configuration-symbol-editor cfg-assignment-editor">
            <div className="cfg-tools cfg-current-target">
              <h3>{target.name}</h3>
              {layer[key] && (
                <button type="button" onClick={() => set({ [key]: null })}>
                  Reset
                </button>
              )}
              {checked.length > 0 && (
                <button
                  type="button"
                  disabled={!current || current.startsWith('default|')}
                  onClick={() => {
                    set(Object.fromEntries(checked.map((k) => [k, current])));
                    setChecked([]);
                  }}
                >
                  Apply current to {checked.length} selected
                </button>
              )}
            </div>
            <details key={key}>
              <summary>
                {values[key] ? 'Configured' : 'Default'} · {target.uses.size}{' '}
                {target.uses.size === 1 ? 'reference' : 'references'} · Notes
              </summary>
              <div className="max-h-36 overflow-y-auto text-sm">
                {[...target.uses].map((u) => (
                  <div key={u}>{u}</div>
                ))}
              </div>

              <label className="text-sm">
                Reason for exception
                <input
                  value={layer['reason:' + key] ?? ''}
                  placeholder={values['reason:' + key] ?? 'Optional'}
                  onChange={(e) => set({ ['reason:' + key]: e.target.value || null })}
                />
              </label>
            </details>
            <SymbolPicker
              key={key}
              sheet={props}
              usage={usage}
              value={current}
              onChange={(v) => set({ [key]: v || null })}
            />
          </div>
        )}
      </div>
    </section>
  );
}

export default function Symbols(props: SheetProps & { sheet: string }) {
  return props.sheet === 'usage' ? <Usage {...props} /> : <Assignments {...props} />;
}
