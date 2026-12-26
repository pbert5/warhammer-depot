import { createContext, useContext, useState, type ReactNode } from 'react';
import { LayoutGrid, List, Timer } from 'lucide-react';
import { GridProvider, GridSettings, gridStyle, useGridSettings } from './grid-settings';
import UnitArt from './unit-art';
import './unit-view.css';

const preference = 'depot:unit-view';
export type View = 'list' | 'grid';
const ViewContext = createContext<{ view: View; choose: (view: View) => void }>({
  view: 'list', choose: () => {}
});

export function UnitViewProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>(() => {
    try {
      return localStorage.getItem(preference) === 'grid' ? 'grid' : 'list';
    } catch {
      return 'list';
    }
  });
  function choose(next: View) {
    setView(next);
    try {
      localStorage.setItem(preference, next);
    } catch {
      // In private browsing the choice can still last for this visit.
    }
  }
  return (
    <ViewContext.Provider value={{ view, choose }}>
      <GridProvider><GridRoot>{children}</GridRoot></GridProvider>
    </ViewContext.Provider>
  );
}

function GridRoot({ children }: { children: ReactNode }) {
  const { view } = useContext(ViewContext);
  const cards = useGridSettings('cards');
  const equipment = useGridSettings('equipment');
  return (
    <div className="contents" data-unit-view={view}
      style={{ ...gridStyle(cards.columns, 'cards'), ...gridStyle(equipment.columns, 'equipment') }}
      data-equipment-icons={equipment.icons} data-equipment-thumbnails={equipment.thumbnails}
      data-card-icons={cards.icons} data-card-thumbnails={cards.thumbnails}>
      {children}
    </div>
  );
}

export interface ViewSwitchProps {
  view: View;
  choose: (view: View) => void;
  quickNav?: { active: boolean; setActive: (active: boolean) => void };
  settings?: ReactNode;
}

/** Shared list/grid controls. The caller supplies any view-specific settings. */
export function ViewSwitch({ view, choose, quickNav, settings }: ViewSwitchProps) {
  return (
    <div className="unit-view-switch" role="group" aria-label="Card layout">
      {(['list', 'grid'] as const).map(mode => {
        const Icon = mode === 'grid' ? LayoutGrid : List;
        const label = mode === 'grid' ? 'Grid' : 'List';
        return (
          <button
            type="button"
            className="focus-ring-primary"
            key={mode}
            title={label + ' view'}
            aria-label={label + ' view'}
            aria-pressed={!quickNav?.active && mode === view}
            onClick={() => {
              if (quickNav?.active) quickNav.setActive(false);
              choose(mode);
            }}
          >
            <Icon size={20} aria-hidden />
            <span className="hidden sm:inline">{label}</span>
          </button>
        );
      })}
      {quickNav && (
        <button
          type="button"
          className="focus-ring-primary"
          title="Quick nav"
          aria-label="Quick nav"
          aria-pressed={quickNav.active}
          onClick={() => quickNav.setActive(!quickNav.active)}
        >
          <Timer size={20} aria-hidden />
          <span className="hidden sm:inline">Quick nav</span>
        </button>
      )}
      {settings}
    </div>
  );
}

export function UnitViewSwitch({ quickNav }: {
  quickNav?: { active: boolean; setActive: (active: boolean) => void };
}) {
  const { view, choose } = useContext(ViewContext);
  return (
    <ViewSwitch
      view={view}
      choose={choose}
      quickNav={quickNav}
      settings={quickNav?.active ? <GridSettings mode="quick" /> : view === 'grid' ? <GridSettings mode="cards" /> : undefined}
    />
  );
}

// Library covers are decorative; links and card actions retain their behaviour.
export function UnitCover({ sheet }: {
  sheet?: { factionSlug: string; slug: string; name: string }
}) {
  const { view } = useContext(ViewContext);
  if (view !== 'grid' || !sheet) return null;
  return <UnitArt sheet={sheet} variant="cover" interactive={false} />;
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
