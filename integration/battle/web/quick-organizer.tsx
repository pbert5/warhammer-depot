import { useState, type DragEvent } from 'react';
import { GripVertical, Truck } from 'lucide-react';
import type { depot } from '@depot/core';
import { useRoster } from '@/contexts/roster/context';
import type { BattleUnit } from './attacks';
import { attachmentTargets, type Plan } from './passengers';
import type { quickGroups } from './quick-groups';
import { movePassengers } from './quick-moves';

type Picked = { id: string; key?: string };

export function Organizer({
  plan,
  groups,
  squads,
  reorder,
  finish
}: {
  roster: depot.Roster;
  plan: Plan;
  groups: ReturnType<typeof quickGroups>;
  squads: Map<string, BattleUnit>;
  reorder: (ids: string[]) => void;
  finish: () => void;
}) {
  const { saveTransports, setUnitAttachment, persistChanges } = useRoster();
  const [picked, pick] = useState<Picked>();
  const [expanded, expand] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [hover, setHover] = useState('');
  const { sorted, attached } = groups;
  const selected = picked && plan.byId.get(picked.id);

  const attachments = picked && !picked.key ? attachmentTargets(plan, picked.id) : [];
  const [dragging, setDragging] = useState(false);

  function source(item: Picked) {
    const active = picked?.id === item.id && picked.key === item.key;
    return {
      draggable: !saving,
      'aria-pressed': active,
      disabled: saving,
      onDragStart(event: DragEvent) {
        event.dataTransfer.setData('text/plain', item.key ?? item.id);
        event.dataTransfer.effectAllowed = 'move';
        setDragging(true);
        pick(item);
        setError('');
      },
      onDragEnd() {
        setDragging(false);
        setHover('');
      },
      onClick() {
        pick(active ? undefined : item);
        setError('');
      }
    };
  }

  function target(name: string, action?: () => void) {
    return {
      'data-over': hover === name || undefined,
      onDragOver(event: DragEvent) {
        if (!action || saving) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
        setHover(name);
      },
      onDragLeave: () => setHover(''),
      onDrop(event: DragEvent) {
        event.preventDefault();
        setDragging(false);
        setHover('');
        if (!saving) action?.();
      },
      ...(action && { onClick: action })
    };
  }

  async function save(write: () => Promise<void>) {
    setSaving(true);
    setError('');
    try {
      await write();
      pick(undefined);
    } catch {
      setError('Could not save. Choose the destination again to retry.');
    } finally {
      setSaving(false);
    }
  }

  function ride(destination: string | null) {
    if (!picked) return;
    const next = movePassengers(
      plan,
      picked.id,
      picked.key ? [picked.key] : undefined,
      destination
    );
    if (next) return () => save(() => saveTransports(next));
  }

  function attach(destination: string | null) {
    if (!picked || picked.key) return;
    if (destination && !attachments.some(({ id }) => id === destination)) return;
    return () =>
      save(() => {
        setUnitAttachment(picked.id, destination);
        return persistChanges();
      });
  }

  function position(before?: string) {
    const move =
      picked && !picked.key && before !== picked.id
        ? () => {
            const ids = sorted.filter((id) => id !== picked.id);
            ids.splice(before ? ids.indexOf(before) : ids.length, 0, picked.id);
            reorder(ids);
            pick(undefined);
          }
        : undefined;
    return (
      <button
        type="button"
        className="quick-position focus-ring-primary"
        disabled={!move || saving}
        {...target('before-' + before, move)}
      >
        {before ? 'Move before ' + plan.byId.get(before)?.label : 'Move to end'}
      </button>
    );
  }

  const disembark =
    picked &&
    plan.rides.some(
      ({ passenger, selected }) =>
        passenger.id === picked.id && (!picked.key || selected.includes(picked.key))
    )
      ? ride(null)
      : undefined;
  return (
    <div role="group" aria-label="Quick nav units" className="quick-organizer">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <strong>Organize units</strong>
        <button
          type="button"
          className="battle-open focus-ring-primary"
          disabled={saving}
          onClick={finish}
        >
          Finish organizing
        </button>
      </div>
      <p>Drag or tap a unit or model, then choose a destination.</p>
      <p>Moves save to the roster. Tile order stays on this device.</p>
      <div className="quick-destinations">
        <span role="status">
          {saving
            ? 'Saving…'
            : selected
              ? [selected.label, picked?.key].filter(Boolean).join(' · ')
              : 'Choose a unit'}
        </span>
        <button type="button" disabled={!disembark || saving} {...target('foot', disembark)}>
          On foot
        </button>
        {!dragging &&
          picked &&
          plan.entries
            .filter(({ carrier }) => carrier)
            .map((entry) => {
              const action = ride(entry.id);
              if (!action) return null;
              return (
                <button
                  key={'ride-' + entry.id}
                  type="button"
                  disabled={saving}
                  {...target('ride-' + entry.id, action)}
                >
                  Place in {entry.label}
                </button>
              );
            })}
        {!dragging &&
          attachments.map((entry) => {
            const action = attach(entry.id);
            if (!action) return null;
            return (
              <button
                key={'attach-' + entry.id}
                type="button"
                disabled={saving}
                {...target('attach-' + entry.id, action)}
              >
                Attach to {entry.label}
              </button>
            );
          })}
        {picked && !picked.key && attached.has(picked.id) && (
          <button type="button" disabled={saving} {...target('detach', attach(null))}>
            Detach leader
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="text-danger-fg">
          {error}
        </p>
      )}
      {sorted.map((id) => {
        const { label, carrier, models } = plan.byId.get(id)!;
        const { dead } = squads.get(id)!;
        const rides = plan.rides.filter((r) => r.passenger.id === id);
        const destination = carrier ? ride(id) : attach(id);
        const leader = attached.get(id);
        return (
          <div key={id}>
            {position(id)}
            <div className="quick-organizer-row">
              <button
                type="button"
                className="quick-drag focus-ring-primary"
                aria-label={
                  models.length
                    ? `${label}, ${models.length - dead.size}/${models.length} alive`
                    : label
                }
                {...source({ id })}
                {...target(id, destination)}
              >
                <GripVertical size={18} aria-hidden />
                <span>
                  <strong>{label}</strong>
                  {leader && <small>Leads {plan.byId.get(leader)?.label}</small>}
                  {rides.map((r) => (
                    <small key={r.carrier.id}>
                      In {r.carrier.label}
                      {r.ride.models && ` · ${r.selected.length}/${models.length}`}
                    </small>
                  ))}
                </span>
                {carrier && <Truck size={18} aria-label="Transport" />}
                {destination && <strong>{carrier ? 'Embark' : 'Attach'}</strong>}
              </button>
              {models.length > 0 && (
                <button
                  type="button"
                  aria-label={'Models in ' + label}
                  aria-expanded={expanded === id}
                  onClick={() => expand(expanded === id ? undefined : id)}
                >
                  Models ({models.length})
                </button>
              )}
            </div>
            {expanded === id && (
              <div className="quick-models">
                {models.map(({ key }) => {
                  const entry = rides.find((r) => r.selected.includes(key));
                  return (
                    <button
                      type="button"
                      key={key}
                      data-testid="quick-model"
                      {...source({ id, key })}
                    >
                      {key}
                      {dead.has(key) && ' · Dead'}
                      <small>{entry ? 'In ' + entry.carrier.label : 'On foot'}</small>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      {position()}
    </div>
  );
}
