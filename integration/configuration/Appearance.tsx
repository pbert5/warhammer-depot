import { AssignedSymbol } from '@/unit-art/model-glyph';
import units from './units.json';
const preview = units.find((u) => u.faction === 'orks' && u.unit === 'breaka-boyz');
import { Fragment, useMemo, useState } from 'react';
import type { SheetProps } from './schema';
import { fields, defaults, validateCell } from './schema';
import './appearance.css';

type AppearanceProps = SheetProps & { preview?: boolean };
type Row = {
  key: string;
  label: string;
  group: string;
  unit?: string;
  min?: number;
  max?: number;
  options?: string[];
};
const rows = Object.entries(fields).map(([key, field]) => ({ key, ...field })) as Row[];
const display = (value: string | undefined, unit?: string) =>
  value == null || value === '' ? '—' : `${value}${unit ? ` ${unit}` : ''}`;
const packValues = (book: SheetProps['book'], personal: SheetProps['personal']) =>
  book.packs.find((pack) => pack.id === personal.packId && !pack.archived)?.values ?? {};
const source = (key: string, book: SheetProps['book'], personal: SheetProps['personal']) => {
  if (personal.values[key] !== undefined) return 'Mine';
  if (packValues(book, personal)[key] !== undefined)
    return book.packs.find((p) => p.id === personal.packId)?.name ?? 'Pack';
  if (book.base[key] !== undefined) return 'Shared';
  return 'Default';
};

export default function Appearance({
  book,
  personal,
  values,
  layer,
  scope,
  set,
  filter = ''
}: AppearanceProps) {
  const [query, setQuery] = useState(filter);
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkValue, setBulkValue] = useState('');
  const [notice, setNotice] = useState('');
  const pack = packValues(book, personal);
  const visible = useMemo(
    () =>
      rows.filter((row) =>
        `${row.key} ${row.label} ${row.group}`.toLowerCase().includes(query.toLowerCase().trim())
      ),
    [query]
  );
  const groups = [...new Set(visible.map((row) => row.group))];
  const change = (key: string, value: string | null) => {
    if (value != null && !fields[key]?.unit) {
      try {
        validateCell(key, value);
      } catch (error) {
        setNotice(error instanceof Error ? error.message : 'Value is outside the permitted range.');
        return;
      }
    }
    set({ [key]: value });
    setNotice('');
  };
  const paste = (event: React.ClipboardEvent<HTMLTableElement>) => {
    const text = event.clipboardData.getData('text/plain');
    if (!text.includes('\t') && !text.includes('\n')) return;
    event.preventDefault();
    const changes: Record<string, string | null> = {};
    try {
      for (const line of text.trimEnd().split(/\r?\n/)) {
        const [key, value = '', extra] = line.split('\t');
        if (!Object.hasOwn(fields, key) || extra !== undefined || Object.hasOwn(changes, key))
          throw new Error('Paste unique setting names and values in two columns.');
        if (value) validateCell(key, value);
        changes[key] = value || null;
      }
      set(changes);
      setNotice('Pasted ' + Object.keys(changes).length + ' settings.');
    } catch (error) {
      setNotice(String(error));
    }
  };
  const applyBulk = () => {
    try {
      if (bulkValue) for (const key of selected) validateCell(key, bulkValue);
      set(Object.fromEntries(selected.map((key) => [key, bulkValue || null])));
      setSelected([]);
      setBulkValue('');
      setNotice('');
    } catch (error) {
      setNotice(String(error));
    }
  };
  const focusNext = (
    event: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    key: string
  ) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    const index =
      visible.findIndex((row) => row.key === key) + (event.key === 'ArrowDown' ? 1 : -1);
    (
      document.querySelector(`[data-appearance-key="${visible[index]?.key}"]`) as HTMLElement | null
    )?.focus();
  };
  return (
    <div className="configuration-sheet appearance-sheet" data-testid="appearance-sheet">
      <div className="configuration-sheet-intro">
        <div>
          <h2>Appearance</h2>
          <p>
            Every editable value shows its inheritance path. Blank cells inherit. Paste setting
            names and values in two columns.
          </p>
        </div>
        <span className="configuration-layer-badge">
          Editing{' '}
          {scope === 'personal'
            ? 'My overrides'
            : scope === 'pack'
              ? 'This shared pack'
              : 'Shared defaults'}
        </span>
      </div>
      <div className="appearance-tools">
        <label className="appearance-search">
          Filter settings
          <input
            type="search"
            aria-label="Filter appearance settings"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search typography, spacing…"
          />
        </label>
        <div className="appearance-bulk">
          <span>{selected.length ? `${selected.length} selected` : 'Select rows'}</span>
          <input
            aria-label="Bulk appearance value"
            value={bulkValue}
            onChange={(event) => setBulkValue(event.target.value)}
            placeholder="Value or blank to reset"
          />
          <button type="button" disabled={!selected.length} onClick={applyBulk}>
            Apply
          </button>
          <button
            type="button"
            disabled={!selected.length}
            onClick={() => {
              set(Object.fromEntries(selected.map((key) => [key, null])));
              setSelected([]);
            }}
          >
            Reset selected
          </button>
        </div>
      </div>
      {notice ? (
        <p className="appearance-notice" role="status">
          {notice}
        </p>
      ) : null}
      <div className="appearance-workspace">
        <div className="appearance-grid-wrap">
          <table className="appearance-grid" onPaste={paste}>
            <caption className="sr-only">Editable appearance values</caption>
            <thead>
              <tr>
                <th scope="col">Select</th>
                <th scope="col">Setting</th>
                <th scope="col">Shared</th>
                <th scope="col">Pack</th>
                <th scope="col">Mine</th>
                <th scope="col">Effective</th>
                <th scope="col">Edit</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <Fragment key={group}>
                  {
                    <tr className="appearance-group" key={`group-${group}`}>
                      <th colSpan={8}>{group}</th>
                    </tr>
                  }
                  {visible
                    .filter((row) => row.group === group)
                    .map((row) => {
                      const current = layer[row.key] ?? '';
                      const effective = values[row.key] ?? defaults[row.key];
                      const error =
                        row.min != null &&
                        current !== '' &&
                        (Number(current) < row.min || Number(current) > row.max!);
                      return (
                        <tr key={row.key} className={error ? 'appearance-invalid' : undefined}>
                          <td>
                            <input
                              type="checkbox"
                              aria-label={`Select ${row.label}`}
                              checked={selected.includes(row.key)}
                              onChange={() =>
                                setSelected((items) =>
                                  items.includes(row.key)
                                    ? items.filter((item) => item !== row.key)
                                    : [...items, row.key]
                                )
                              }
                            />
                          </td>
                          <th scope="row">
                            <span>{row.label}</span>
                            <small>
                              {row.key}
                              {row.unit ? ` · ${row.unit}` : ''}
                            </small>
                          </th>
                          <td>{display(book.base[row.key], row.unit)}</td>
                          <td>{display(pack[row.key], row.unit)}</td>
                          <td>{display(personal.values[row.key], row.unit)}</td>
                          <td className="appearance-effective">{display(effective, row.unit)}</td>
                          <td>
                            {row.options ? (
                              <select
                                data-appearance-key={row.key}
                                aria-label={`Edit ${row.label}`}
                                value={current}
                                onKeyDown={(event) => focusNext(event, row.key)}
                                onChange={(event) => change(row.key, event.target.value || null)}
                              >
                                <option value="">Inherit ({effective})</option>
                                {row.options.map((option) => (
                                  <option value={option} key={option}>
                                    {option === 'true' ? 'On' : option === 'false' ? 'Off' : option}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                data-appearance-key={row.key}
                                aria-label={`Edit ${row.label}`}
                                type={
                                  row.key === 'accent'
                                    ? 'color'
                                    : row.min != null
                                      ? 'number'
                                      : 'text'
                                }
                                value={current || (row.key === 'accent' ? effective : '')}
                                min={row.min}
                                max={row.max}
                                step={row.unit === 'em' ? '0.01' : '1'}
                                onKeyDown={(event) => focusNext(event, row.key)}
                                onChange={(event) => change(row.key, event.target.value || null)}
                              />
                            )}
                          </td>
                          <td>
                            <span className="appearance-source">
                              {source(row.key, book, personal)}
                            </span>
                            {current !== '' ? (
                              <button
                                type="button"
                                className="appearance-reset"
                                onClick={() => change(row.key, null)}
                                aria-label={`Reset ${row.label}`}
                              >
                                Reset
                              </button>
                            ) : null}
                          </td>
                        </tr>
                      );
                    })}
                </Fragment>
              ))}
              {!visible.length ? (
                <tr>
                  <td colSpan={8}>No appearance settings match “{query}”.</td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <aside className="appearance-preview" aria-label="Appearance preview">
          <h3>Live preview</h3>
          <div
            className="appearance-preview-card"
            style={{
              fontSize: `${Number(values.textScale ?? 100) / 100}em`,
              gap: `${values.spacing ?? defaults.spacing}px`,
              color: values.accent ?? defaults.accent
            }}
          >
            <AssignedSymbol
              value={(values['model:breaka-boy'] || 'model:breaka-boy').split('|')[0]}
              size={Math.min(64, Number(values.orkSize) || 26)}
            />
            <div style={{ fontFamily: values.font }}>
              <strong>{preview?.name}</strong>
              <small>{preview?.composition}</small>
            </div>
          </div>
          <p>Preview uses the resolved values, including inherited settings.</p>
        </aside>
      </div>
    </div>
  );
}

export { rows as appearanceFields };
