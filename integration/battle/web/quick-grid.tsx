import type { ButtonHTMLAttributes, HTMLAttributes, RefObject } from 'react';
import { unitPoints } from '@depot/core/utils/model-costs';
import { Skull } from 'lucide-react';
import { transportCapacity } from './transport-rules';
import type { Plan } from './passengers';
import type { quickGroups } from './quick-groups';
import type { BattleUnit } from './attacks';
import { modelRole, modelWounds } from './attacks';
import { gridStyle, useGridSettings } from '@/unit-art/grid-settings';
import UnitArt from '@/unit-art/unit-art';
import { UnitGlyph } from '@/unit-art/model-glyph';
import './quick-nav.css';

export interface QuickGridProps {
  plan: Plan;
  groups: ReturnType<typeof quickGroups>;
  squads: Map<string, BattleUnit>;
  open: (id: string) => void;
  pickerRef?: RefObject<HTMLDivElement | null>;
  /** Attributes used by the organizer. The normal grid leaves tiles ordinary buttons. */
  tileProps?: (id: string) => ButtonHTMLAttributes<HTMLButtonElement>;
  groupProps?: (id: string) => HTMLAttributes<HTMLDivElement>;
  organizing?: boolean;
}

/** The single Quick View tile renderer, shared by browsing and organizing. */
export function QuickGrid({ plan, groups, squads, open, pickerRef, tileProps, groupProps, organizing = false }: QuickGridProps) {
  const { columns, icons, thumbnails, points } = useGridSettings('quick');

  function tile(id: string): React.ReactNode {
    const squad = squads.get(id);
    const entry = plan.byId.get(id);
    if (!squad || !entry) return null;
    const { unit, models, dead, wounds } = squad;
    const total = models.length;
    const alive = total - dead.size;
    const count = total ? `${alive}/${total}` : '';
    const leader = groups.attached.get(id);
    const rides = groups.partial.filter((ride) => ride.passenger.id === id);
    const props = tileProps?.(id);
    const capacity = entry.carrier
      ? transportCapacity(entry, plan.rides.filter(ride => ride.carrier.id === id))
      : undefined;
    return (
      <div key={id} className="quick-group" {...groupProps?.(id)}>
        <button
          type="button"
          id={'quick-' + unit.id}
          className="quick-unit focus-ring-primary"
          aria-haspopup={organizing ? undefined : 'dialog'}
          aria-label={count ? `${entry.label}, ${count} alive` : entry.label}
          onClick={() => open(unit.id)}
          data-capacity={capacity}
          {...props}
          aria-description={[capacity, props?.['aria-description']].filter(Boolean).join(' · ') || undefined}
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
          <span>{entry.label}</span>
          {points && <small>{unitPoints(unit)} pts</small>}
          {Object.entries(wounds ?? {}).map(([key, value]) => !dead.has(key) && (
            <small key={key} className="text-warning-fg">
              {total > 1 && key + ' · '}♥ {value}/{modelWounds(unit.datasheet.models ?? [], modelRole(key))}
            </small>
          ))}
          {leader && <small>Leads {plan.byId.get(leader)?.label}</small>}
          {rides.map(({ carrier, selected }) => (
            <small key={carrier.id}>{selected.length}/{total} in {carrier.label}</small>
          ))}
          {capacity && <small className="quick-capacity">{capacity}</small>}
        </button>
        {groups.children(id).map((child) => (
          <div className="quick-child" key={child}>
            <span>{groups.attached.get(child) === id ? 'Leader' : 'Aboard'}</span>
            {tile(child)}
          </div>
        ))}
        {groups.partial.filter((ride) => ride.carrier.id === id).map(({ passenger, selected }) => (
          <button
            type="button"
            key={passenger.id}
            className="quick-child focus-ring-primary"
            onClick={() => open(passenger.id)}
            aria-label={`Aboard ${passenger.label}`}
          >
            <span>Aboard · {passenger.label}</span>
            {selected.join(', ')}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      ref={pickerRef}
      className="quick-nav"
      style={gridStyle(columns, 'quick')}
      role={organizing ? undefined : 'group'}
      aria-label={organizing ? undefined : 'Quick nav units'}
    >
      {groups.children().map(tile)}
    </div>
  );
}
