import { useId } from 'react';

interface FilterChoicesProps<T extends string> {
  label: string;
  options: readonly { value: T; label: string }[];
  selected: readonly T[];
  onChange: (next: T[]) => void;
}

/** A compact multi-select that supports touch and keyboard without modifier keys. */
export function FilterChoices<T extends string>({ label, options, selected, onChange }: FilterChoicesProps<T>) {
  const title = useId();
  return (
    <details className="min-w-0 self-start rounded-sm border border-border-subtle bg-surface-card">
      <summary className="focus-ring-primary min-h-11 cursor-pointer content-center px-3 py-2 text-sm font-semibold">
        {label} · {selected.length ? selected.length + ' selected' : 'All'}
      </summary>
      <fieldset className="max-h-64 overflow-auto border-t border-border-subtle p-2" aria-labelledby={title}>
        <legend id={title} className="sr-only">{label}</legend>
        <button type="button" disabled={!selected.length} onClick={() => onChange([])}
          className="focus-ring-primary min-h-9 px-2 text-sm text-accent disabled:text-muted">Clear {label.toLowerCase()}</button>
        {options.map(option => (
          <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-2 px-2 text-sm">
            <input type="checkbox" checked={selected.includes(option.value)}
              onChange={event => onChange(event.target.checked ? [...selected, option.value] : selected.filter(value => value !== option.value))} />
            {option.label}
          </label>
        ))}
      </fieldset>
    </details>
  );
}
