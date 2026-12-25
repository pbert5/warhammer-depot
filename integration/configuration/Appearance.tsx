import { AssignedSymbols } from '@/unit-art/model-glyph';
import { assignmentsFromValues } from '@/weapon-icons/assignments';
import units from './units.json';
import { useMemo, useState } from 'react';
import { CheckSquare, Eye, Layers, Palette, Ruler, Search, Type, RotateCcw } from 'lucide-react';
import type { SheetProps } from './schema';
import { fields, defaults, validateCell } from './schema';
import './appearance.css';

const preview = units.find((u) => u.faction === 'orks' && u.unit === 'breaka-boyz');
const groupIcons = { Typography: Type, Colours: Palette, Sizes: Ruler, Visibility: Eye };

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
  preview: ignoreMine,
  set,
  filter = ''
}: AppearanceProps) {
  const [compare, setCompare] = useState(false);
  const [bulk, setBulk] = useState(false);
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
  const focusNext = (event: React.KeyboardEvent<HTMLInputElement>, key: string) => {
    if (!compare) return;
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
      <div className="appearance-tools">
        <h2>Appearance</h2>
        <label className="appearance-search">
          <Search size={15} aria-hidden="true" />
          <input
            type="search"
            aria-label="Filter appearance settings"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Find a setting"
          />
        </label>
        <button type="button" aria-pressed={compare} onClick={() => setCompare(!compare)}>
          <Layers size={15} aria-hidden="true" />
          Compare layers
        </button>
        <button
          type="button"
          aria-pressed={bulk}
          onClick={() => {
            setBulk(!bulk);
            setSelected([]);
            setBulkValue('');
          }}
        >
          <CheckSquare size={15} aria-hidden="true" />
          Bulk edit
        </button>
      </div>
      {bulk && (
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
      )}
      {notice ? (
        <p className="appearance-notice" role="status">
          {notice}
        </p>
      ) : null}
      {compare && (
        <p className="appearance-help">
          Blank cells inherit. Paste setting keys and values in two columns to edit multiple rows.
        </p>
      )}
      <table
        className={
          'appearance-grid' +
          (compare ? ' is-comparing' : '') +
          (bulk ? ' is-selecting' : '') +
          (query ? ' is-filtered' : '')
        }
        onPaste={paste}
      >
        <caption className="sr-only">Editable appearance values</caption>
        {compare && (
          <thead>
            <tr>
              <th scope="col">Setting</th>
              <th scope="col">Shared</th>
              <th scope="col">Pack</th>
              <th scope="col">Mine</th>
              <th scope="col">Effective</th>
              <th scope="col">Edit</th>
            </tr>
          </thead>
        )}
        {groups.map((group) => {
          const Icon = groupIcons[group as keyof typeof groupIcons];
          return (
            <tbody className={'appearance-section appearance-' + group.toLowerCase()} key={group}>
              <tr className="appearance-group">
                <th colSpan={6} scope="rowgroup">
                  <span>
                    <Icon size={16} aria-hidden="true" />
                    {group}
                  </span>
                </th>
              </tr>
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
                      <th scope="row">
                        <div className="appearance-label">
                          {bulk && (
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
                          )}
                          <span>
                            {row.label}
                            {compare && <small>{row.key}</small>}
                          </span>
                        </div>
                      </th>
                      {compare && (
                        <>
                          <td data-source="Shared">{display(book.base[row.key], row.unit)}</td>
                          <td data-source="Pack">{display(pack[row.key], row.unit)}</td>
                          <td data-source="Mine">{display(personal.values[row.key], row.unit)}</td>
                          <td data-source="Effective" className="appearance-effective">
                            {display(effective, row.unit)}
                            <small>
                              {source(
                                row.key,
                                book,
                                ignoreMine ? { ...personal, values: {} } : personal
                              )}
                            </small>
                          </td>
                        </>
                      )}
                      <td className="appearance-edit">
                        <div className={'appearance-control' + (current ? ' is-edited' : '')}>
                          {row.options?.includes('true') ? (
                            <button
                              type="button"
                              role="switch"
                              className="appearance-switch"
                              aria-label={`Edit ${row.label}`}
                              aria-checked={(current || effective) === 'true'}
                              data-appearance-key={row.key}
                              onClick={() =>
                                change(
                                  row.key,
                                  (current || effective) === 'true' ? 'false' : 'true'
                                )
                              }
                            >
                              <span />
                            </button>
                          ) : row.options ? (
                            <select
                              data-appearance-key={row.key}
                              aria-label={`Edit ${row.label}`}
                              value={current}
                              onChange={(event) => change(row.key, event.target.value || null)}
                            >
                              <option value="">
                                {current
                                  ? 'Inherit'
                                  : effective === 'true'
                                    ? 'On'
                                    : effective === 'false'
                                      ? 'Off'
                                      : effective}
                              </option>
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
                                row.key === 'accent' ? 'color' : row.min != null ? 'number' : 'text'
                              }
                              value={current || (row.key === 'accent' ? effective : '')}
                              placeholder={effective}
                              min={row.min}
                              max={row.max}
                              step={row.unit === 'em' ? '0.01' : '1'}
                              onKeyDown={(event) => focusNext(event, row.key)}
                              onChange={(event) => change(row.key, event.target.value || null)}
                            />
                          )}
                          {row.unit && <span className="appearance-unit">{row.unit}</span>}
                          {row.key === 'accent' && (
                            <span className="appearance-hex">{current || effective}</span>
                          )}
                          {current !== '' ? (
                            <button
                              type="button"
                              className="appearance-reset"
                              onClick={() => change(row.key, null)}
                              aria-label={`Reset ${row.label}`}
                            >
                              <RotateCcw size={14} aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          );
        })}
        {!visible.length && (
          <tbody>
            <tr>
              <td colSpan={6}>No appearance settings match “{query}”.</td>
            </tr>
          </tbody>
        )}
        {!query && !compare && (
          <tbody className="appearance-preview">
            <tr>
              <td colSpan={6}>
                <aside aria-label="Appearance preview">
                  <h3>Live preview</h3>
                  <div
                    className="appearance-preview-card"
                    style={{
                      fontSize: `${Number(values.textScale ?? 100) / 100}em`,
                      gap: `${values.spacing ?? defaults.spacing}px`,
                      color: values.accent ?? defaults.accent
                    }}
                  >
                    <AssignedSymbols
                      value={
                        assignmentsFromValues(values).models['breaka-boy'] ?? 'model:breaka-boy'
                      }
                      size={Math.min(64, Number(values.orkSize) || 26)}
                      renderDefault={(size) => (
                        <AssignedSymbols value="model:breaka-boy" size={size} />
                      )}
                    />
                    <div style={{ fontFamily: values.font }}>
                      <strong>{preview?.name}</strong>
                      <small>{preview?.composition}</small>
                    </div>
                  </div>
                </aside>
              </td>
            </tr>
          </tbody>
        )}
      </table>
    </div>
  );
}

export { rows as appearanceFields };
