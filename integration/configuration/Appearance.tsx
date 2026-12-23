import { useMemo, useState } from 'react';
import type { SheetProps } from './schema';
import { fields } from './schema';

type AppearanceProps = SheetProps & { preview?: boolean };


const pretty = (value: string | undefined, unit?: string) =>
  value == null || value === '' ? 'Inherited' : `${value}${unit ? ` ${unit}` : ''}`;

export default function Appearance({ values, layer, scope, set }: AppearanceProps) {
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkValue, setBulkValue] = useState('');
  const groups = useMemo(() => [...new Set(Object.values(fields).map((field) => field.group))], []);
  const toggle = (key: string) => setSelected((items) => items.includes(key) ? items.filter((item) => item !== key) : [...items, key]);
  const applyBulk = () => { if (!selected.length) return; const changes = Object.fromEntries(selected.map((key) => [key, bulkValue || null])); set(changes); setSelected([]); setBulkValue(''); };
  return (
    <div className="configuration-sheet" data-testid="appearance-sheet">
      <div className="configuration-sheet-intro">
        <div><h2>Appearance</h2><p>Typography, surfaces and display preferences use the same settings as Depot.</p></div>
        <span className="configuration-layer-badge">Editing {scope === 'personal' ? 'My overrides' : scope === 'pack' ? 'This shared pack' : 'Shared defaults'}</span>
      </div>
      <div className="configuration-review-actions" aria-label="Bulk edit controls">
        <span>{selected.length ? `${selected.length} selected` : 'Select rows for a bulk edit'}</span>
        <input aria-label="Bulk value" placeholder="Value or blank to reset" value={bulkValue} onChange={(event) => setBulkValue(event.target.value)} />
        <button type="button" disabled={!selected.length} onClick={applyBulk}>Apply to selected</button>
        <button type="button" disabled={!selected.length} onClick={() => { set(Object.fromEntries(selected.map((key) => [key, null]))); setSelected([]); }}>Reset selected</button>
      </div>
      {groups.map((group) => (
        <section className="configuration-group" key={group}>
          <h3>{group}</h3>
          <div className="configuration-fields">
            {Object.entries(fields).filter(([, field]) => field.group === group).map(([key, field]) => {
              const value = layer[key] ?? '';
              const effective = values[key];
              return (
                <label className="configuration-field" key={key}>
                  <input type="checkbox" aria-label={`Select ${field.label}`} checked={selected.includes(key)} onChange={() => toggle(key)} />
                  <span className="configuration-field-label">{field.label}<small>{pretty(effective, field.unit)}</small></span>
                  {field.options ? (
                    <select aria-label={field.label} value={value} onChange={(event) => set({ [key]: event.target.value || null })}>
                      <option value="">Inherited ({effective ?? 'default'})</option>
                      {field.options.map((option) => <option value={option} key={option}>{option === 'true' ? 'On' : option === 'false' ? 'Off' : option}</option>)}
                    </select>
                  ) : (
                    <span className="configuration-input-wrap">
                      <input aria-label={field.label} type={key === 'accent' ? 'color' : field.min != null ? 'number' : 'text'} value={value || (key === 'accent' ? '#000000' : '')} min={field.min} max={field.max} onChange={(event) => set({ [key]: event.target.value || null })} />
                      {field.unit ? <span>{field.unit}</span> : null}
                    </span>
                  )}
                  {value !== '' ? <button type="button" className="configuration-reset-cell" onClick={() => set({ [key]: null })} aria-label={`Reset ${field.label}`}>Reset</button> : null}
                </label>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

export { fields as appearanceFields };
