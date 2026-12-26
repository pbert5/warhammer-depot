import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Minus, Plus, Search } from 'lucide-react';
import { Drawer } from '@/components/ui';

type Mode = 'cards' | 'quick' | 'equipment';
const limit = 24;
const defaults = { columns: 0, icons: true, thumbnails: true };
type Settings = typeof defaults;

function read(mode: Mode): Settings {
  const fallback = { ...defaults, thumbnails: mode !== 'quick' };
  try {
    const saved = JSON.parse(localStorage.getItem('depot:grid:' + mode) || 'null');
    return {
      columns: Number.isInteger(saved?.columns) && saved.columns > 0 && saved.columns <= limit ? saved.columns : 0,
      icons: saved?.icons !== false,
      thumbnails: typeof saved?.thumbnails === 'boolean' ? saved.thumbnails : fallback.thumbnails
    };
  } catch {
    return fallback;
  }
}

const GridContext = createContext({
  cards: defaults,
  quick: { ...defaults, thumbnails: false },
  equipment: defaults,
  update: (_mode: Mode, _settings: Settings) => {}
});

export function GridProvider({ children }: { children: ReactNode }) {
  const [grids, setGrids] = useState(() => ({
    cards: read('cards'), quick: read('quick'), equipment: read('equipment')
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
  // Account for gaps and let auto-fill drop tracks below the safe card width.
  const gap = mode === 'quick' ? '0.375rem' : mode === 'equipment' ? '0.5rem' : '0.75rem';
  const width = `calc((100% + ${gap}) / ${columns} - ${gap})`;
  const tiles = (min: string) => `repeat(auto-fill, minmax(min(100%, max(${min}, ${width})), 1fr))`;
  return {
    ['--' + mode + '-tiles']: tiles(mode === 'quick' ? '4.25rem' : mode === 'equipment' ? '13rem' : '9rem'),
    ...(mode === 'cards' && { '--battle-tiles': tiles('18rem') })
  } as CSSProperties;
}

// Start the stepper at the responsive layout's current count, including inside a drawer.
function visibleColumns(trigger: HTMLElement, mode: Mode) {
  const scope = trigger.closest('dialog') ?? document;
  const grids = scope.querySelectorAll<HTMLElement>(mode === 'quick' ? '.quick-nav' : mode === 'equipment' ? '.equipment-grid' :
    '#datasheet-results, .roster-tiles, .unit-summary, .unit-draft, [data-library-grid], [data-testid="collection-inventory"], [data-testid="collection-unit-cards"], [data-testid$="-previews"], [data-testid^="armies-recent-"] > .grid, .detachment-tiles, .faction-tiles');
  for (const grid of grids) {
    if (!grid.clientWidth) continue;
    const style = getComputedStyle(grid);
    if (style.display === 'grid') {
      return style.gridTemplateColumns.split(' ').filter(track => track !== '0px').length || 1;
    }
  }
  return 1;
}

export function GridSettings({ mode }: { mode: Mode }) {
  const grids = useContext(GridContext);
  const settings = grids[mode];
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [actual, setActual] = useState(1);
  useLayoutEffect(() => {
    if (!open || !trigger.current) return;
    const button = trigger.current;
    const measure = () => setActual(visibleColumns(button, mode));
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, [open, settings.columns, mode]);
  const count = settings.columns || actual;
  function change(patch: Partial<Settings>) {
    grids.update(mode, { ...settings, ...patch });
  }
  return (
    <>
      <button
        type="button"
        className="focus-ring-primary grid size-11 shrink-0 place-items-center rounded-sm text-muted hover:bg-surface-soft"
        aria-label="Grid settings"
        title="Grid settings"
        aria-haspopup="dialog"
        ref={trigger}
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Search size={20} aria-hidden />
      </button>
      <Drawer isOpen={open} onClose={() => setOpen(false)} position="center" aria-label="Grid settings">
        <div className="grid-settings overflow-y-auto p-4 text-left text-sm text-foreground">
          <header className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-bold">Grid settings</h2>
            <button type="button" className="focus-ring-primary" onClick={() => setOpen(false)}>Done</button>
          </header>
          <div className="my-2 flex items-center justify-between gap-2">
            <button type="button" className="focus-ring-primary" aria-label="Fewer columns" disabled={count <= 1}
              onClick={() => change({ columns: count - 1 })}><Minus aria-hidden size={18} /></button>
            <output className="font-semibold tabular-nums">{count} per row</output>
            <button type="button" className="focus-ring-primary" aria-label="More columns" disabled={count >= limit}
              onClick={() => change({ columns: count + 1 })}><Plus aria-hidden size={18} /></button>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[0, 1, 2, 3].map(columns => (
              <button key={columns} type="button" className="focus-ring-primary"
                aria-label={columns ? columns + ' per row' : 'Auto'}
                aria-pressed={settings.columns === columns} onClick={() => change({ columns })}>
                {columns || 'Auto'}
              </button>
            ))}
          </div>
          <p className="my-2 text-xs text-muted">{count > actual ? `Only ${actual} fit per row at this width.` : 'Use fewer columns for larger cards.'}</p>
          <label>
            <input type="checkbox" checked={settings.icons} onChange={e => change({ icons: e.target.checked })} />
            Show icons
          </label>
          <label>
            <input type="checkbox" checked={settings.thumbnails} onChange={e => change({ thumbnails: e.target.checked })} />
            Show thumbnails
          </label>
        </div>
      </Drawer>
    </>
  );
}
