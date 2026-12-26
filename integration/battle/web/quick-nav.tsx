import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Skull } from 'lucide-react';
import type { depot } from '@depot/core';
import { transportPlan } from './passengers';
import { quickGroups, readOrder } from './quick-groups';
import { Organizer } from './quick-organizer';
import { Drawer } from '@/components/ui';
import { gridStyle, useGridSettings } from '@/unit-art/grid-settings';
import UnitArt from '@/unit-art/unit-art';
import { UnitGlyph } from '@/unit-art/model-glyph';
import { modelRole, modelWounds, type BattleUnit } from './attacks';
import { CardNavigation } from '@/components/shared/card-navigation';
import './quick-nav.css';

// Keep the shared List/Grid preference untouched. Only drilling into a unit adds history.
export function useQuickNav() {
  const { search, hash, state } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  return {
    active: params.get('view') === 'quick',
    previewId: params.get('preview'),
    setActive(active: boolean) {
      if (active) params.set('view', 'quick');
      else params.delete('view');
      params.delete('preview');
      navigate({ search: params.toString(), hash }, { replace: true });
    },
    open(id: string) {
      params.set('preview', id);
      navigate({ search: params.toString(), hash }, { state: { fromQuickNav: true, quickOriginId: id } });
    },
    select(id: string, replace = false) {
      params.set('preview', id);
      navigate({ search: params.toString(), hash }, {
        replace,
        state: {
          fromQuickNav: (state as { fromQuickNav?: boolean } | null)?.fromQuickNav === true,
          quickOriginId: (state as { quickOriginId?: string } | null)?.quickOriginId
        }
      });
    },
    close() {
      if (state?.fromQuickNav) navigate(-1);
      else {
        // A bookmarked summary has no picker entry behind it.
        params.delete('preview');
        navigate({ search: params.toString(), hash }, { replace: true });
      }
    }
  };
}

export function useQuickOrder(storageKey: string) {
  const orderKey = storageKey + ':order';
  const [order, setOrderState] = useState(() => readOrder(orderKey));
  const [temporary, setTemporary] = useState(false);
  const setOrder = useCallback((ids: string[]) => {
    setOrderState(ids);
    try {
      localStorage.setItem(orderKey, JSON.stringify(ids));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }, [orderKey]);
  return { order, setOrder, temporary };
}

export function quickRosterIds(
  roster: depot.Roster,
  squads: BattleUnit[],
  order: string[]
): string[] {
  const plan = transportPlan(roster, squads);
  const groups = quickGroups(roster, plan, order);
  return quickNavIds(groups, plan);
}

export function quickNavIds(
  groups: ReturnType<typeof quickGroups>,
  plan: ReturnType<typeof transportPlan>
): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  const add = (id: string) => {
    if (seen.has(id) || !plan.byId.has(id)) return;
    seen.add(id);
    ids.push(id);
  };
  const visit = (id: string) => {
    add(id);
    groups.children(id).forEach(visit);
    groups.partial
      .filter(({ carrier }) => carrier.id === id)
      .forEach(({ passenger }) => add(passenger.id));
  };
  groups.children().forEach(visit);
  return ids;
}

export function QuickNav({
  roster,
  squads,
  navigation,
  renderUnit,
  order,
  setOrder,
  temporary = false
}: {
  roster: depot.Roster;
  squads: BattleUnit[];
  navigation: ReturnType<typeof useQuickNav>;
  renderUnit: (squad: BattleUnit) => ReactNode;
  order: string[];
  setOrder: (ids: string[]) => void;
  temporary?: boolean;
}) {
  const { columns, icons, thumbnails } = useGridSettings('quick');
  const picker = useRef<HTMLDivElement>(null);
  const [organizing, setOrganizing] = useState(false);
  const activePreviewRef = useRef(navigation.previewId);
  const originPreviewRef = useRef(navigation.previewId);
  activePreviewRef.current = navigation.previewId;
  if (!originPreviewRef.current && navigation.previewId) originPreviewRef.current = navigation.previewId;
  const plan = transportPlan(roster, squads);
  const groups = quickGroups(roster, plan, order);
  const navIds = quickNavIds(groups, plan);
  const byId = new Map(squads.map(squad => [squad.unit.id, squad]));
  const preview = navigation.previewId && byId.get(navigation.previewId);
  const summaryRef = useRef<HTMLDivElement>(null);
  const editable = roster._sharing?.access !== 'view';
  useEffect(() => {
    if (!navigation.previewId) return;
    const trigger = document.getElementById('quick-' + (originPreviewRef.current ?? navigation.previewId));
    return () => {
      // Stepping replaces the preview query in place. Restore focus only when
      // the drawer actually closes, otherwise focus remains on the pager.
      if (activePreviewRef.current) return;
      const target = trigger?.isConnected ? trigger : picker.current?.querySelector('button');
      target?.focus({ preventScroll: true });
      originPreviewRef.current = null;
    };
  }, [navigation.previewId]);

  useEffect(() => {
    summaryRef.current?.scrollTo({ top: 0 });
  }, [navigation.previewId]);

  function tile(id: string): ReactNode {
    const { unit, models, dead, wounds } = byId.get(id)!;
    const { label } = plan.byId.get(id)!;
    const total = models.length;
    const alive = total - dead.size;
    const count = total ? `${alive}/${total}` : '';
    const leader = groups.attached.get(id);
    const rides = groups.partial.filter(r => r.passenger.id === id);
    return (
      <div key={id} className="quick-group">
        <button
          type="button"
          id={'quick-' + unit.id}
          className="quick-unit focus-ring-primary"
          aria-haspopup="dialog"
          aria-label={count ? `${label}, ${count} alive` : label}
          onClick={() => navigation.open(unit.id)}
        >
          {thumbnails && <UnitArt sheet={unit.datasheet} variant="cover" interactive={false} />}
          <span className="quick-strength">
            {icons && <UnitGlyph sheet={unit.datasheet} />}
            {total > 0 && (
              <span className={alive === 0 ? 'text-danger-fg' : dead.size ? 'text-warning-fg' : 'text-accent'}>
                {alive === 0 && <Skull size={14} aria-hidden />}
                {count}
              </span>
            )}
          </span>
          <span>{label}</span>
          {Object.entries(wounds ?? {}).map(([key, value]) => !dead.has(key) && (
            <small key={key} className="text-warning-fg">
              {total > 1 && key + ' · '}♥ {value}/{modelWounds(unit.datasheet.models ?? [], modelRole(key))}
            </small>
          ))}
          {leader && <small>Leads {plan.byId.get(leader)?.label}</small>}
          {rides.map(({ carrier, selected }) => (
            <small key={carrier.id}>{selected.length}/{total} in {carrier.label}</small>
          ))}
        </button>
        {groups.children(id).map(child => (
          <div className="quick-child" key={child}>
            <span>{groups.attached.get(child) === id ? 'Leader' : 'Aboard'}</span>
            {tile(child)}
          </div>
        ))}
        {groups.partial.filter(r => r.carrier.id === id).map(({ passenger, selected }) => (
          <button type="button" key={passenger.id} className="quick-child focus-ring-primary"
            onClick={() => navigation.open(passenger.id)}>
            <span>Aboard · {passenger.label}</span>
            {selected.join(', ')}
          </button>
        ))}
      </div>
    );
  }

  return (
    <>
      {editable && !organizing && (
        <button type="button" className="battle-open focus-ring-primary" onClick={() => setOrganizing(true)}>
          Organize
        </button>
      )}
      {temporary && <p role="alert">Tile order will be lost when you leave this view.</p>}
      {editable && organizing ? (
        <Organizer roster={roster} squads={byId} plan={plan} groups={groups} reorder={setOrder}
          finish={() => setOrganizing(false)} />
      ) : (
        <div ref={picker} className="quick-nav" style={gridStyle(columns, 'quick')} role="group" aria-label="Quick nav units">
          {groups.children().map(tile)}
        </div>
      )}
      {preview && (
        <Drawer isOpen position="center" className="flex flex-col" aria-label={plan.byId.get(preview.unit.id)?.label} onClose={navigation.close}>
          <header className="flex shrink-0 items-center gap-2 px-2 py-1">
            <button type="button" className="battle-open focus-ring-primary" onClick={navigation.close}>
              <ArrowLeft size={18} aria-hidden /> Back to quick nav
            </button>
            <strong className="ml-auto min-w-0 text-right text-sm [overflow-wrap:anywhere]">
              {plan.byId.get(preview.unit.id)?.label}
            </strong>
          </header>
          <div ref={summaryRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {renderUnit(preview)}
          </div>
          <CardNavigation
            ids={navIds}
            selectedId={preview.unit.id}
            onSelect={(id) => navigation.select(id, true)}
            label="Quick nav units"
            currentLabel={plan.byId.get(preview.unit.id)?.label}
          />
        </Drawer>
      )}
    </>
  );
}
