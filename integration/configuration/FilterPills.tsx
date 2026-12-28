import { cx } from '@/utils/cx';

type Tab<T extends string> = {
  value: T;
  label: string;
  count: number;
  activeClassName?: string;
};

export default function FilterPills<T extends string>({
  tabs,
  active,
  onChange,
  ariaLabel,
  testIdPrefix
}: {
  tabs: Tab<T>[];
  active: ReadonlySet<T>;
  onChange: (value: T) => void;
  ariaLabel?: string;
  testIdPrefix?: string;
}) {
  return (
    <div className="filter-pills flex flex-wrap items-center gap-0.5 rounded-sm bg-surface-muted p-0.5" role="group" aria-label={ariaLabel}>
      {tabs.map((tab) => {
        const selected = tab.value === 'all' ? active.size === 0 : active.has(tab.value);
        return (
          <button
            key={tab.value}
            type="button"
            aria-pressed={selected}
            className={cx(
              'flex items-center gap-2 rounded-sm border px-3 min-h-11 text-sm font-medium transition-colors',
              selected
                ? (tab.activeClassName ?? 'bg-surface-soft text-foreground border-border-strong')
                : 'border-transparent text-muted hover:text-foreground'
            )}
            onClick={() => onChange(tab.value)}
            data-testid={testIdPrefix ? `${testIdPrefix}-${tab.value}` : undefined}
          >
            <span>{tab.label}</span>
            <span className={cx('inline-flex items-center justify-center font-mono text-xs font-bold', selected ? 'text-accent' : 'text-subtle')}>
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
