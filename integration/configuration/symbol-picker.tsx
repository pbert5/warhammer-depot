import { LayoutGrid, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AssignedSymbol } from '@/unit-art/model-glyph';
import { byValue, defaultSymbol } from '@/weapon-icons/assignments';
import { symbolEntries, symbolIndex } from './symbol-index';
import type { SheetProps } from './schema';

const categories = [...new Set(symbolIndex.map((entry) => entry.category))];
export function assignmentParts(value: string): string[] {
  return value.split('|').filter(Boolean);
}
export function normalizeAssignment(parts: string[] | string): string {
  const values = (Array.isArray(parts) ? parts : assignmentParts(parts)).filter(Boolean);
  if (!values.length || values.every((part) => part === defaultSymbol)) return '';
  if (values.length === 1) return values[0] === defaultSymbol ? '' : values[0];
  if (values[1] === defaultSymbol) return values[0] === defaultSymbol ? '' : values[0];
  return values.slice(0, 2).join('|');
}
export function removeAssignmentPart(value: string, index: number): string {
  const parts = assignmentParts(value);
  if (parts.length < 2) return '';
  return normalizeAssignment(parts.filter((_, i) => i !== index));
}

function Preview({ value, size = 32 }: { value: string; size?: number }) {
  if (
    !value ||
    value === defaultSymbol ||
    value.startsWith('aeldari:') ||
    value.startsWith('drukhari:')
  )
    return (
      <span className="configuration-symbol-default" title="Automatic faction default">
        ◎
      </span>
    );
  return <AssignedSymbol value={value} size={size} />;
}
export function SymbolPicker({
  value,
  onChange,
  sheet,
  usage
}: {
  value: string;
  onChange: (value: string) => void;
  sheet: SheetProps;
  usage: Map<string, string[]>;
}) {
  const [query, search] = useState('');
  const [category, filter] = useState('');
  const [flat, setFlat] = useState(false);
  const [onlyStars, setStars] = useState(false);
  const [slot, setSlot] = useState(0);
  const parts = assignmentParts(value);
  const active = parts[slot];
  const { personal, values, updatePersonal, scope } = sheet;
  const family = active?.replace(/:\d+$/, '');
  const entries = useMemo(() => {
    const found = symbolEntries(query, category, values).filter(
      (entry) => !onlyStars || personal.favourites.includes(entry.id)
    );
    if (!query && family) found.sort((a, b) => Number(b.id === family) - Number(a.id === family));
    return found;
  }, [query, category, family, onlyStars, personal.favourites, values]);
  function choose(next: string) {
    const result = [...parts];
    result[slot] = next;
    onChange(normalizeAssignment(result));
  }
  function star(id: string) {
    const favourites = personal.favourites.includes(id)
      ? personal.favourites.filter((key) => key !== id)
      : [...personal.favourites, id];
    updatePersonal({ ...personal, favourites });
  }
  return (
    <>
      <div className="cfg-tools cfg-slots">
        {parts.map((v, i) => (
          <button key={i} type="button" aria-pressed={slot === i} onClick={() => setSlot(i)}>
            <Preview value={v} size={24} /> {byValue.get(v)?.label ?? v.replace(/^[^:]+:/, '')}
          </button>
        ))}
        {parts.length === 1 && (
          <button type="button" aria-pressed={slot === 1} onClick={() => setSlot(1)}>
            + Pair
          </button>
        )}
        {parts.length === 2 && (
          <button
            type="button"
            onClick={() => {
              onChange(removeAssignmentPart(value, slot));
              setSlot(0);
            }}
          >
            Remove selected
          </button>
        )}
      </div>
      <div className="cfg-picker-tools">
        <input
          type="search"
          placeholder="Find a symbol"
          aria-label="Search symbols"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Symbol category"
          value={category}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="button"
          title="Favourites"
          aria-label="Favourites"
          aria-pressed={onlyStars}
          onClick={() => setStars(!onlyStars)}
        >
          <Star size={16} fill={onlyStars ? 'currentColor' : 'none'} />
        </button>
        <button
          type="button"
          aria-label="All variants"
          title="All variants"
          aria-pressed={flat}
          onClick={() => setFlat(!flat)}
        >
          <LayoutGrid size={16} />
        </button>
      </div>
      <div
        key={query + category + flat + onlyStars}
        className={'configuration-symbol-picker' + (flat ? ' cfg-flat' : '')}
      >
        {entries.map((entry) => {
          const variants = entry.values.map((symbol) => (
            <button
              key={symbol}
              type="button"
              aria-pressed={active === symbol}
              aria-label={byValue.get(symbol)?.label}
              title={[
                byValue.get(symbol)?.label,
                entry.meaning,
                (usage.get(symbol)?.length ?? 0) + ' targets'
              ]
                .filter(Boolean)
                .join(' · ')}
              onClick={() => choose(symbol)}
            >
              <Preview value={symbol} size={30} />
              {flat && <span>{byValue.get(symbol)?.label ?? symbol}</span>}
            </button>
          ));
          if (flat) return variants;
          return (
            <section key={entry.id} className="configuration-symbol-family">
              <header>
                <strong>{entry.label}</strong>
                {entry.meaning && <small>{entry.meaning}</small>}
                {scope === 'personal' && (
                  <button
                    type="button"
                    aria-label={'Favourite ' + entry.label}
                    aria-pressed={personal.favourites.includes(entry.id)}
                    onClick={() => star(entry.id)}
                  >
                    <Star
                      size={14}
                      fill={personal.favourites.includes(entry.id) ? 'currentColor' : 'none'}
                    />
                  </button>
                )}
              </header>
              <div className="configuration-symbol-variants">{variants}</div>
            </section>
          );
        })}
        {!entries.length && <p>No matching symbols.</p>}
      </div>
    </>
  );
}
