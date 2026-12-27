import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, LockOpen } from 'lucide-react';
import type { depot } from '@depot/core';
import { transportPlan } from './passengers';
import { quickGroups, readOrder } from './quick-groups';
import { Organizer } from './quick-organizer';
import { Drawer } from '@/components/ui';
import type { BattleUnit } from './attacks';
import { CardNavigation } from '@/components/shared/card-navigation';
import { useUnitView } from '@/unit-art/unit-view';
import { QuickGrid } from './quick-grid';
import './quick-nav.css';

// Keep the shared List/Grid preference untouched. Only drilling into a unit adds history.
export function useQuickNav() {
  const { view, choose } = useUnitView();
  const { search, hash, state } = useLocation();
  const navigate = useNavigate();
  const params = new URLSearchParams(search);
  return {
    active: view === 'quick' || params.get('view') === 'quick',
    previewId: params.get('preview'),
    setActive(active: boolean) {
      if (active) params.set('view', 'quick');
      else {
        params.delete('view');
        if (view === 'quick') choose('list');
      }
      params.delete('preview');
      navigate({ search: params.toString(), hash }, { replace: true });
    },
    open(id: string) {
      params.set('view', 'quick');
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

export type RenderQuickPreview = (actions: ReactNode, card: ReactNode) => ReactNode;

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
  renderUnit: (squad: BattleUnit, renderPreview: RenderQuickPreview) => ReactNode;
  order: string[];
  setOrder: (ids: string[]) => void;
  temporary?: boolean;
}) {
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
  const previewLabel = preview ? plan.byId.get(preview.unit.id)?.label : undefined;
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

  return (
    <>
      {editable && !organizing && (
        <button type="button" className="battle-open focus-ring-primary" onClick={() => setOrganizing(true)}>
          <LockOpen size={15} aria-hidden /> Organize
        </button>
      )}
      {temporary && <p role="alert">Tile order will be lost when you leave this view.</p>}
      {editable && organizing ? (
        <Organizer roster={roster} squads={byId} plan={plan} groups={groups} reorder={setOrder}
          finish={() => setOrganizing(false)} />
      ) : (
        <QuickGrid plan={plan} groups={groups} squads={byId} open={navigation.open} pickerRef={picker} />
      )}
      {preview && (
        <Drawer isOpen position="center" className="quick-preview" aria-label={previewLabel} onClose={navigation.close}>
          {renderUnit(preview, (actions, card) => (
            <>
              <header className="quick-preview-bar">
                <button type="button" className="battle-open focus-ring-primary" aria-label="Back to quick nav"
                  title="Back to quick nav" onClick={navigation.close}>
                  <ArrowLeft size={18} aria-hidden />
                </button>
                <strong className="min-w-0 flex-1 text-sm [overflow-wrap:anywhere]">{previewLabel}</strong>
                {actions}
              </header>
              <div ref={summaryRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
                {card}
              </div>
              <CardNavigation
                ids={navIds}
                selectedId={preview.unit.id}
                onSelect={(id) => navigation.select(id, true)}
                label="Quick nav units"
                currentLabel={previewLabel}
              />
            </>
          ))}
        </Drawer>
      )}
    </>
  );
}
