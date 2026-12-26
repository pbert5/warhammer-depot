import { useEffect, useRef, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Skull } from 'lucide-react';
import { rosterUnitLabel } from '@depot/core/utils/roster';
import { Drawer } from '@/components/ui';
import { gridStyle, useGridSettings } from '@/unit-art/grid-settings';
import UnitArt from '@/unit-art/unit-art';
import { UnitGlyph } from '@/unit-art/model-glyph';
import type { BattleUnit } from './attacks';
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
      navigate({ search: params.toString(), hash }, { state: { fromQuickNav: true } });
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

export function QuickNav({
  squads,
  navigation,
  renderUnit
}: {
  squads: BattleUnit[];
  navigation: ReturnType<typeof useQuickNav>;
  renderUnit: (squad: BattleUnit) => ReactNode;
}) {
  const { columns, icons, thumbnails } = useGridSettings('quick');
  const picker = useRef<HTMLDivElement>(null);
  // Number copies in saved roster order, before sorting. Losses never move a chip.
  const units = squads.map(({ unit }) => unit);
  const entries = squads
    .map((squad) => ({ squad, label: rosterUnitLabel(units, squad.unit.id) }))
    .sort((a, b) => a.squad.unit.datasheet.name.localeCompare(b.squad.unit.datasheet.name));
  const preview = entries.find(({ squad }) => squad.unit.id === navigation.previewId);

  useEffect(() => {
    if (!navigation.previewId) return;
    const trigger = document.getElementById('quick-' + navigation.previewId);
    return () => {
      const target = trigger?.isConnected ? trigger : picker.current?.querySelector('button');
      target?.focus({ preventScroll: true });
    };
  }, [navigation.previewId]);

  return (
    <>
      <div ref={picker} className="quick-nav" style={gridStyle(columns, 'quick')} role="group" aria-label="Quick nav units">
        {entries.map(({ squad: { unit, models, dead }, label }) => {
          const total = models.length;
          const alive = total - dead.size;
          const count = total ? `${alive}/${total}` : '';
          return (
            <button
              type="button"
              key={unit.id}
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
            </button>
          );
        })}
      </div>
      {preview && (
        <Drawer isOpen position="center" aria-label={preview.label} onClose={navigation.close}>
          <header className="flex shrink-0 items-center gap-2 px-2 py-1">
            <button type="button" className="battle-open focus-ring-primary" onClick={navigation.close}>
              <ArrowLeft size={18} aria-hidden /> Back to quick nav
            </button>
            <strong className="ml-auto min-w-0 text-right text-sm [overflow-wrap:anywhere]">
              {preview.label}
            </strong>
          </header>
          <div className="overflow-y-auto overscroll-contain">{renderUnit(preview.squad)}</div>
        </Drawer>
      )}
    </>
  );
}
