import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Minus, Plus, Search } from 'lucide-react';
import { Drawer } from '@/components/ui';

type Mode = 'list' | 'cards' | 'quick' | 'equipment' | 'equipmentList' | 'equipmentQuick';
export type Feature = 'icons' | 'thumbnails' | 'details' | 'points';
const limit = 24;
export const defaultStretch = 150;

export function readStretch(value: unknown) {
  return typeof value === 'number' && value >= 100 && value <= 200 && value % 5 === 0
    ? value : defaultStretch;
}

export function StretchLimit({ value, change }: { value: number; change: (value: number) => void }) {
  return (
    <div className="my-2">
      <label className="flex-wrap">
        <span className="grow">Stretch limit</span>
        <span className="font-semibold tabular-nums">{value}%</span>
        <input type="range" min="100" max="200" step="5" value={value}
          aria-label="Stretch limit" aria-valuetext={value + '%'}
          onChange={event => change(Number(event.target.value))} />
      </label>
      <p className="text-xs text-muted">Cards below this percentage of the shortest card’s height line up. Taller cards form separate groups.</p>
    </div>
  );
}

const defaults = { columns: 0, icons: true, thumbnails: true, details: true, points: false, fill: true, stretch: defaultStretch };
function initial(mode: Mode) {
  return { ...defaults, thumbnails: mode !== 'quick' && mode !== 'equipmentQuick' };
}
type Settings = typeof defaults;

function read(mode: Mode): Settings {
  const fallback = initial(mode);
  try {
    const saved = JSON.parse(localStorage.getItem('depot:grid:' + mode) || 'null');
    return {
      columns: Number.isInteger(saved?.columns) && saved.columns > 0 && saved.columns <= limit ? saved.columns : 0,
      icons: saved?.icons !== false,
      details: saved?.details !== false,
      points: saved?.points === true,
      fill: saved?.fill !== false,
      stretch: readStretch(saved?.stretch),
      thumbnails: typeof saved?.thumbnails === 'boolean' ? saved.thumbnails : fallback.thumbnails
    };
  } catch {
    return fallback;
  }
}

const GridContext = createContext({
  cards: defaults,
  list: defaults,
  quick: initial('quick'),
  equipmentList: defaults,
  equipmentQuick: initial('equipmentQuick'),
  equipment: defaults,
  update: (_mode: Mode, _settings: Settings) => {}
});

export function GridProvider({ children }: { children: ReactNode }) {
  const [grids, setGrids] = useState(() => ({
    list: read('list'), cards: read('cards'), quick: read('quick'),
    equipment: read('equipment'), equipmentList: read('equipmentList'), equipmentQuick: read('equipmentQuick')
  }));
  function update(mode: Mode, settings: Settings) {
    setGrids(current => ({ ...current, [mode]: settings }));
    try {
      localStorage.setItem('depot:grid:' + mode, JSON.stringify(settings));
    } catch {
      // Keep the in-memory preference when storage is blocked.
    }
  }
  return <GridContext.Provider value={{ ...grids, update }}>{children}</GridContext.Provider>;
}

export function useGridSettings(mode: Mode) {
  return useContext(GridContext)[mode];
}

export function gridStyle(columns: number, mode: Mode): CSSProperties {
  if (!columns) return {};
  if (mode === 'quick' || mode === 'equipmentQuick') {
    const width = `calc((100% + 0.375rem) / ${columns} - 0.375rem)`;
    return {
      [mode === 'quick' ? '--quick-tiles' : '--equipment-quick-tiles']: `repeat(auto-fill, minmax(min(100%, max(4.25rem, ${width})), 1fr))`
    } as CSSProperties;
  }
  return {
    ['--' + mode + '-columns']: columns,
    ['--' + mode + '-tiles']: `repeat(${columns}, minmax(0, 1fr))`,
    ['--' + mode + '-container']: 'inline-size'
  } as CSSProperties;
}

// Start the stepper at the responsive layout's current count, including inside a drawer.
function visibleColumns(trigger: HTMLElement, selector: string) {
  const scope = trigger.closest('dialog') ?? document;
  const grids = scope.querySelectorAll<HTMLElement>(selector);
  for (const grid of grids) {
    if (!grid.clientWidth) continue;
    const style = getComputedStyle(grid);
    if (style.display === 'grid') {
      return style.gridTemplateColumns.split(' ').filter(track => track !== '0px').length || 1;
    }
  }
  return 1;
}

export interface ColumnSettingsProps {
  columns: number;
  onChange: (columns: number) => void;
  selector: string;
  children?: ReactNode;
  hideColumns?: boolean;
  onReset?: () => void;
  description?: string;
}

/** Grid column controls shared by card views, including catalogue-specific cards. */
export function ColumnSettings({
  columns, onChange, selector, children, hideColumns = false, onReset, description
}: ColumnSettingsProps) {
  const label = description ?? (hideColumns ? 'List settings' : 'Grid settings');
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [actual, setActual] = useState(1);
  useLayoutEffect(() => {
    if (!open || hideColumns || !trigger.current) return;
    const button = trigger.current;
    const measure = () => setActual(visibleColumns(button, selector));
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, columns, selector, hideColumns]);
  const count = columns || actual;
  return (
    <>
      <button
        type="button"
        className="focus-ring-primary grid size-11 shrink-0 place-items-center rounded-sm text-muted hover:bg-surface-soft"
        aria-label={label}
        title={label}
        aria-haspopup="dialog"
        ref={trigger}
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Search size={20} aria-hidden />
      </button>
      <Drawer isOpen={open} onClose={() => setOpen(false)} position="center" aria-label={label}>
        <div className="grid-settings overflow-y-auto p-4 text-left text-sm text-foreground">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{label}</h2>
            <button type="button" className="focus-ring-primary" onClick={() => setOpen(false)}>Done</button>
          </header>
          {!hideColumns && <>
            <div className="my-2 flex items-center justify-between gap-2">
              <button type="button" className="focus-ring-primary" aria-label="Fewer columns" disabled={count <= 1}
                onClick={() => onChange(count - 1)}><Minus aria-hidden size={18} /></button>
              <output className="font-semibold tabular-nums">{count} per row</output>
              <button type="button" className="focus-ring-primary" aria-label="More columns" disabled={count >= limit}
                onClick={() => onChange(count + 1)}><Plus aria-hidden size={18} /></button>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[0, 1, 2, 3].map(value => (
                <button key={value} type="button" className="focus-ring-primary"
                  aria-label={value ? value + ' per row' : 'Auto'}
                  aria-pressed={columns === value} onClick={() => onChange(value)}>
                  {value || 'Auto'}
                </button>
              ))}
            </div>
            <p className="my-2 text-xs text-muted">{count > actual ? `Only ${actual} fit per row at this width.` : 'Use fewer columns for larger cards.'}</p>
          </>}
          {children}
          {onReset && <button type="button" className="focus-ring-primary mt-3 w-full" onClick={onReset}>
            Reset this view
          </button>}
        </div>
      </Drawer>
    </>
  );
}

const labels: Record<Feature, string> = {
  icons: 'Show icons', thumbnails: 'Show thumbnails', details: 'Show details', points: 'Show points'
};

export function GridSettings({ mode, features = ['icons', 'thumbnails'], selector, children }: {
  mode: Mode;
  features?: readonly Feature[];
  selector?: string;
  children?: ReactNode;
}) {
  const grids = useContext(GridContext);
  const settings = grids[mode];
  function change(patch: Partial<Settings>) {
    grids.update(mode, { ...settings, ...patch });
  }
  const quick = mode === 'quick' || mode === 'equipmentQuick';
  const list = mode === 'list' || mode === 'equipmentList';
  const results = mode === 'equipment' ? '.equipment-grid' : mode === 'equipmentQuick' ? '.equipment-quick-grid' :
    '.quick-nav, .quick-tiles, #datasheet-results, .roster-tiles, .unit-summary, .unit-draft, [data-library-grid], [data-testid="collection-inventory"], [data-testid="collection-unit-cards"], [data-testid$="-previews"], [data-testid^="armies-recent-"] > .grid, .rules-reference-grid, .detachment-tiles, .faction-tiles';
  return (
    <ColumnSettings columns={settings.columns} onChange={columns => change({ columns })}
      hideColumns={list} selector={selector ?? results} description={quick ? 'Quick view settings' : undefined}
      onReset={() => {
        const reset = initial(mode);
        const patch: Partial<Settings> = { columns: 0, fill: reset.fill, stretch: reset.stretch };
        for (const feature of features) patch[feature] = reset[feature];
        change(patch);
      }}>
      {!list && <label>
        <input type="checkbox" checked={settings.fill} onChange={e => change({ fill: e.target.checked })} />
        Dynamic fill
      </label>}
      {!list && settings.fill && <StretchLimit value={settings.stretch} change={stretch => change({ stretch })} />}
      {features.map(feature => (
        <label key={feature}>
          <input type="checkbox" checked={settings[feature]} onChange={e => change({ [feature]: e.target.checked })} />
          {labels[feature]}
        </label>
      ))}
      {children}
    </ColumnSettings>
  );
}
