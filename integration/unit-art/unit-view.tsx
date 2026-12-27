import { createContext, useContext, useState, useRef, useLayoutEffect, type ReactNode } from 'react';
import { dynamicFill } from './dynamic-fill';
import { LayoutGrid, List, Timer } from 'lucide-react';
import { GridProvider, GridSettings, gridStyle, useGridSettings, type Feature } from './grid-settings';
import UnitArt from './unit-art';
import '@/battle/quick-nav.css';
import './unit-view.css';
import './rules-views.css';

const preference = 'depot:unit-view';
const detachmentSummaryPreference = 'depot:roster-detachment-summaries';
export type View = 'list' | 'grid';
type Layout = View | 'quick';
const ViewContext = createContext<{
  view: Layout;
  choose: (view: Layout) => void;
  showDetachmentSummaries: boolean;
  setShowDetachmentSummaries: (show: boolean) => void;
}>({
  view: 'list',
  choose: () => {},
  showDetachmentSummaries: true,
  setShowDetachmentSummaries: () => {}
});

export const useUnitView = () => useContext(ViewContext);

export function UnitViewProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<Layout>(() => {
    try {
      const saved = localStorage.getItem(preference);
      return saved === 'grid' || saved === 'quick' ? saved : 'list';
    } catch {
      return 'list';
    }
  });
  const [showDetachmentSummaries, setSummaryVisibility] = useState(() => {
    try {
      return localStorage.getItem(detachmentSummaryPreference) !== 'false';
    } catch {
      return true;
    }
  });

  function choose(next: Layout) {
    setView(next);
    try {
      localStorage.setItem(preference, next);
    } catch {
      // In private browsing the choice can still last for this visit.
    }
  }

  function setShowDetachmentSummaries(show: boolean) {
    setSummaryVisibility(show);
    try {
      localStorage.setItem(detachmentSummaryPreference, String(show));
    } catch {
      // Keep the choice in memory when storage is blocked.
    }
  }

  return (
    <ViewContext.Provider value={{ view, choose, showDetachmentSummaries, setShowDetachmentSummaries }}>
      <GridProvider><GridRoot>{children}</GridRoot></GridProvider>
    </ViewContext.Provider>
  );
}

function GridRoot({ children }: { children: ReactNode }) {
  const { view } = useUnitView();
  const cards = useGridSettings(view === 'grid' ? 'cards' : view);
  const equipment = useGridSettings('equipment');
  const equipmentList = useGridSettings('equipmentList');
  const equipmentQuick = useGridSettings('equipmentQuick');
  const quick = useGridSettings('quick');
  const root = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const selectors = [];
    if (quick.fill) selectors.push('.quick-nav');
    if (equipment.fill) selectors.push('.equipment-grid');
    if (equipmentQuick.fill) selectors.push('.equipment-quick-grid');
    if (view !== 'list' && cards.fill) {
      selectors.push('#datasheet-results, .model-picker-tiles, .unit-group, .unit-summary, .unit-draft, [data-library-grid], [data-testid="collection-inventory"], [data-testid="collection-unit-cards"], [data-testid$="-previews"], [data-testid^="armies-recent-"] > .grid, .rules-reference-grid, .detachment-tiles, .faction-tiles');
      selectors.push(view === 'grid' ? '.roster-tiles, #rules-phase-grid' : '.quick-tiles:not(.equipment-quick-grid)');
    }
    return dynamicFill(root.current!, selectors.join(', '), grid => {
      if (grid.matches('.quick-nav')) return quick.stretch;
      if (grid.matches('.equipment-quick-grid')) return equipmentQuick.stretch;
      if (grid.matches('.equipment-grid')) return equipment.stretch;
      return cards.stretch;
    });
  }, [view, cards.fill, cards.stretch, quick.fill, quick.stretch, equipment.fill, equipment.stretch, equipmentQuick.fill, equipmentQuick.stretch]);
  return (
    <div ref={root} className="contents" data-unit-view={view}
      style={{
        ...gridStyle(cards.columns, view === 'quick' ? 'quick' : 'cards'),
        ...gridStyle(equipment.columns, 'equipment'),
        ...gridStyle(equipmentQuick.columns, 'equipmentQuick')
      }}
      data-equipment-icons={equipment.icons} data-equipment-thumbnails={equipment.thumbnails}
      data-equipment-details={equipment.details}
      data-equipment-list-icons={equipmentList.icons} data-equipment-list-thumbnails={equipmentList.thumbnails}
      data-equipment-list-details={equipmentList.details}
      data-equipment-quick-icons={equipmentQuick.icons} data-equipment-quick-thumbnails={equipmentQuick.thumbnails}
      data-equipment-quick-details={equipmentQuick.details}
      data-card-icons={cards.icons} data-card-thumbnails={cards.thumbnails} data-card-details={cards.details}>
      {children}
    </div>
  );
}

export interface ViewSwitchProps {
  view: View;
  choose: (view: View) => void;
  quickNav: { active: boolean; setActive: (active: boolean) => void };
  settings: ReactNode;
  label?: string;
  shortLabels?: boolean;
}

export function ViewSwitch({ view, choose, quickNav, settings, label = 'Card layout', shortLabels }: ViewSwitchProps) {
  return (
    <div className="unit-view-controls">
      {settings}
      <div className="unit-view-switch" role="group" aria-label={label}>
        {(['list', 'grid', 'quick'] as const).map(mode => {
          const Icon = mode === 'grid' ? LayoutGrid : mode === 'quick' ? Timer : List;
          const name = mode === 'grid' ? 'Grid' : mode === 'quick' ? 'Quick' : 'List';
          return (
            <button type="button" className="focus-ring-primary" key={mode}
              title={name + ' view'}
              aria-label={shortLabels ? name : mode === 'quick' ? 'Quick nav' : name + ' view'}
              aria-pressed={mode === (quickNav.active ? 'quick' : view)}
              onClick={() => {
                if (mode === 'quick') quickNav.setActive(!quickNav.active);
                else {
                  if (quickNav.active) quickNav.setActive(false);
                  choose(mode);
                }
              }}
            >
              <Icon size={20} aria-hidden />
              <span className="hidden lg:inline">{name}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function UnitViewSwitch({ quickNav, features, selector, detachmentSummaryOption }: {
  quickNav?: ViewSwitchProps['quickNav'];
  features?: readonly Feature[];
  selector?: string;
  detachmentSummaryOption?: boolean;
}) {
  const { view, choose, showDetachmentSummaries, setShowDetachmentSummaries } = useUnitView();
  const base = view === 'grid' ? 'grid' : 'list';
  const quick = quickNav ?? {
    active: view === 'quick',
    setActive: (active: boolean) => choose(active ? 'quick' : base)
  };
  const mode = quick.active ? 'quick' : base === 'grid' ? 'cards' : 'list';
  const options: readonly Feature[] = quickNav ? (quick.active ? ['icons', 'thumbnails', 'points'] : ['icons', 'thumbnails'])
    : features ?? ['icons', 'thumbnails', 'details'];
  return (
    <ViewSwitch view={base} choose={choose} quickNav={quick}
      settings={
        <GridSettings mode={mode} features={options} selector={quickNav && quick.active ? '.quick-nav' : selector}>
          {detachmentSummaryOption && (
            <label>
              <input
                type="checkbox"
                checked={showDetachmentSummaries}
                onChange={(event) => setShowDetachmentSummaries(event.target.checked)}
              />
              Show detachment summaries
            </label>
          )}
        </GridSettings>
      }
    />
  );
}

// Library covers are decorative; links and card actions retain their behaviour.
export function UnitCover({ sheet }: {
  sheet?: { factionSlug: string; slug: string; name: string }
}) {
  const { view } = useUnitView();
  const { thumbnails } = useGridSettings(view === 'grid' ? 'cards' : view);
  if (!thumbnails || !sheet) return null;
  return <UnitArt sheet={sheet} variant={view === 'list' ? 'bookmark' : 'cover'} interactive={false} />;
}

// Representative miniature for each faction in the Rules directory.
const representatives: Record<string, string> = {
  'adepta-sororitas': 'morvenn-vahl',
  'adeptus-custodes': 'trajann-valoris',
  'adeptus-mechanicus': 'belisarius-cawl',
  'adeptus-titanicus': 'reaver-titan',
  aeldari: 'asurmen',
  'astra-militarum': 'lord-solar-leontus',
  'chaos-daemons': 'be-lakor',
  'chaos-knights': 'knight-abominant',
  'chaos-space-marines': 'abaddon-the-despoiler',
  'death-guard': 'mortarion',
  drukhari: 'archon',
  'emperor-s-children': 'fulgrim',
  'genestealer-cults': 'abominant',
  'grey-knights': 'brother-captain',
  'imperial-agents': 'callidus-assassin',
  'imperial-knights': 'knight-paladin',
  'leagues-of-votann': 'uthar-the-destined',
  necrons: 'overlord',
  orks: 'ghazghkull-thraka',
  'space-marines': 'roboute-guilliman',
  't-au-empire': 'commander-shadowsun',
  'thousand-sons': 'ahriman',
  tyranids: 'hive-tyrant',
  'world-eaters': 'angron'
};

export function FactionCover({ faction }: { faction: { slug: string; name: string } }) {
  const slug = representatives[faction.slug];
  return slug ? <UnitCover sheet={{ factionSlug: faction.slug, slug, name: faction.name }} /> : null;
}
