import { useMemo } from 'react';
import { AssignedSymbol } from '@/unit-art/model-glyph';
import { symbolEntries, type SymbolIndexEntry } from './symbol-index';

export function SymbolPicker({ value, onChange, query = '', category = '', paired = false }: {
  value?: string;
  onChange: (value: string) => void;
  query?: string;
  category?: string;
  paired?: boolean;
}) {
  const entries = useMemo(() => {
    const result = symbolEntries(query, category);
    const family = value?.split('|')[0]?.split(':').slice(0, 2).join(':');
    return family ? result.sort((a, b) => Number(b.id === family) - Number(a.id === family)) : result;
  }, [query, category, value]);
  const selected = value?.split('|').filter(Boolean) ?? [];
  const choose = (next: string) => {
    if (!paired) return onChange(next);
    const pair = selected.includes(next) ? selected.filter((item) => item !== next) : [...selected, next].slice(-2);
    onChange(pair.join('|'));
  };
  return <div className="configuration-symbol-picker" role="listbox" aria-label="Symbols" aria-multiselectable={paired}>
    {entries.map((entry) => <SymbolFamily key={entry.id} entry={entry} selected={selected} onChoose={choose} />)}
    {!entries.length && <p role="status">No symbols match this search.</p>}
  </div>;
}

function SymbolFamily({ entry, selected, onChoose }: { entry: SymbolIndexEntry; selected: string[]; onChoose: (value: string) => void }) {
  return <section className="configuration-symbol-family" aria-label={entry.label}>
    <header><strong>{entry.label}</strong>{entry.meaning && <small>{entry.meaning}</small>}</header>
    <div className="configuration-symbol-variants">
      {entry.values.map((symbol) => <button key={symbol} type="button" aria-pressed={selected.includes(symbol)} title={entry.meaning}
        onClick={() => onChoose(symbol)}>{<AssignedSymbol value={symbol} size={36} />}<span>{symbol.split(':').at(-1) === '0' ? entry.label : `${entry.label} · ${Number(symbol.split(':').at(-1)) + 1}`}</span></button>)}
    </div>
  </section>;
}
