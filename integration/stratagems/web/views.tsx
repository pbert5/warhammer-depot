import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import type { depot } from '@depot/core';
import StratagemCard from '@/components/shared/stratagem-card';
import { Drawer } from '@/components/ui';
import { ViewSwitch, type View } from '@/unit-art/unit-view';
import { dynamicFill } from '@/unit-art/dynamic-fill';
import { ColumnSettings, defaultStretch, readStretch, StretchLimit } from '@/unit-art/grid-settings';
import { getStratagemTurnStyle } from '@/utils/stratagem-styles';
import { CardNavigation } from '@/components/shared/card-navigation';
import '@/battle/quick-nav.css';

const key = 'depot:stratagem-views';
const defaults = {
  view: 'grid' as View,
  quick: false,
  listDetails: { columns: 0, fill: true, stretch: defaultStretch, timing: true, type: true },
  gridDetails: { columns: 0, fill: true, stretch: defaultStretch, timing: true, type: true },
  quickDetails: { columns: 0, fill: true, stretch: defaultStretch, timing: true, type: false }
};

function readPreferences() {
  try {
    const saved = JSON.parse(localStorage.getItem(key) || 'null');
    const details = (mode: 'listDetails' | 'gridDetails' | 'quickDetails') => {
      const value = saved?.[mode];
      return {
        columns: Number.isInteger(value?.columns) && value.columns > 0 && value.columns <= 24 ? value.columns : 0,
        fill: value?.fill !== false,
        stretch: readStretch(value?.stretch),
        timing: value?.timing !== false,
        type: typeof value?.type === 'boolean' ? value.type : defaults[mode].type
      };
    };
    return {
      view: saved?.view === 'list' ? 'list' as const : defaults.view,
      quick: saved?.quick === true,
      listDetails: details('listDetails'),
      gridDetails: details('gridDetails'),
      quickDetails: details('quickDetails')
    };
  } catch {
    return defaults;
  }
}

const Preferences = createContext(defaults);

export function StratagemViews({ children, testId }: { children: ReactNode; testId?: string }) {
  const [prefs, setPrefs] = useState(readPreferences);
  const { quick, view } = prefs;
  const mode = quick ? 'quickDetails' : view === 'list' ? 'listDetails' : 'gridDetails';
  const details = prefs[mode];
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (mode !== 'listDetails' && details.fill) return dynamicFill(root.current!, '.stratagem-grid', details.stretch);
  }, [mode, details.fill, details.stretch]);
  function update(change: Partial<typeof defaults>) {
    const next = { ...prefs, ...change };
    setPrefs(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // Settings still work for this visit when storage is blocked.
    }
  }
  function customize(change: Partial<typeof details>) {
    update({ [mode]: { ...details, ...change } });
  }
  return (
    <Preferences.Provider value={prefs}>
      <div ref={root} className="flex min-w-0 flex-col gap-3" data-testid={testId}>
        <ViewSwitch view={view} choose={view => update({ view, quick: false })}
          quickNav={{ active: quick, setActive: quick => update({ quick }) }}
          settings={(
            <ColumnSettings columns={details.columns} onChange={columns => customize({ columns })}
              selector=".stratagem-grid" description={quick ? 'Quick view settings' : undefined} hideColumns={!quick && view === 'list'}
              onReset={() => update({ [mode]: { ...defaults[mode] } })}>
              {mode !== 'listDetails' && <label>
                <input type="checkbox" checked={details.fill} onChange={e => customize({ fill: e.target.checked })} />
                Dynamic fill
              </label>}
              {mode !== 'listDetails' && details.fill && (
                <StretchLimit value={details.stretch} change={stretch => customize({ stretch })} />
              )}
              <label>
                <input type="checkbox" checked={details.timing} onChange={e => customize({ timing: e.target.checked })} />
                Show timing
              </label>
              <label>
                <input type="checkbox" checked={details.type} onChange={e => customize({ type: e.target.checked })} />
                Show stratagem type
              </label>
            </ColumnSettings>
          )}
        />
        {children}
      </div>
    </Preferences.Provider>
  );
}

type Entries = { stratagems: depot.Stratagem[] };

export function StratagemSection({ stratagems }: Entries) {
  return <StratagemViews><StratagemGrid stratagems={stratagems} /></StratagemViews>;
}

export function StratagemGrid({ stratagems, testId, unitNames }: Entries & {
  testId?: string;
  unitNames?: (entry: depot.Stratagem) => string[];
}) {
  const { quick, view, quickDetails, gridDetails, listDetails } = useContext(Preferences);
  const [previewKey, setPreviewKey] = useState<string>();
  const entries = stratagems.map((entry, index) => ({
    entry,
    key: entry.id || `${entry.name}-${index}`
  }));
  const preview = entries.find(({ key }) => key === previewKey)?.entry;
  const list = !quick && view === 'list';
  const { columns, timing, type } = quick ? quickDetails : list ? listDetails : gridDetails;
  const gap = quick ? '0.375rem' : '1rem';
  const width = columns
    ? `max(${quick ? '5.5rem' : '13rem'}, calc((100% + ${gap}) / ${columns} - ${gap}))`
    : quick ? '8rem' : '21rem';
  const gridTemplateColumns = list ? 'minmax(0, 1fr)' : `repeat(auto-fill, minmax(min(100%, ${width}), 1fr))`;
  return (
    <>
      <div className="stratagem-grid grid min-w-0 [overflow-wrap:anywhere]" data-testid={testId}
        style={{ gridTemplateColumns, gap }}>
        {entries.map(({ entry, key }) => {
          if (!quick) {
            return <StratagemCard key={key} stratagem={entry} unitNames={unitNames?.(entry)}
              showTiming={timing} showType={type}
              onInspect={!timing || !type ? () => setPreviewKey(key) : undefined} />;
          }
          return (
            <button key={key} type="button" className="quick-unit focus-ring-primary"
              aria-haspopup="dialog" onClick={() => setPreviewKey(key)}>
              <strong className={getStratagemTurnStyle(entry.turn).cp}>{entry.cpCost} CP</strong>
              <span className="capitalize">{entry.name.toLowerCase()}</span>
              {timing && <span className="text-xs text-muted">{[entry.turn, entry.phase].filter(Boolean).join(' · ')}</span>}
              {type && entry.type && <span className="text-xs text-muted">{entry.type}</span>}
            </button>
          );
        })}
      </div>
      <Drawer isOpen={!!preview} position="center" aria-label={preview?.name} onClose={() => setPreviewKey(undefined)}>
        <button type="button" className="focus-ring-primary min-h-11 self-start px-3 font-semibold"
          onClick={() => setPreviewKey(undefined)}>Back to stratagems</button>
        <div key={previewKey} className="min-h-0 flex-1 overflow-y-auto overscroll-contain [overflow-wrap:anywhere]">
          {preview && <StratagemCard stratagem={preview} unitNames={unitNames?.(preview)} />}
        </div>
        {preview && previewKey && (
          <CardNavigation
            ids={entries.map(({ key }) => key)}
            selectedId={previewKey}
            onSelect={setPreviewKey}
            label="Stratagem navigation"
            currentLabel={preview.name}
          />
        )}
      </Drawer>
    </>
  );
}
