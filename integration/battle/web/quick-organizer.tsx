import { useState, type DragEvent } from 'react';
import { Lock } from 'lucide-react';
import type { depot } from '@depot/core';
import { useRoster } from '@/contexts/roster/context';
import type { BattleUnit } from './attacks';
import { attachmentTargets, type Plan } from './passengers';
import type { quickGroups } from './quick-groups';
import { movePassengers } from './quick-moves';
import { QuickGrid } from './quick-grid';
import { useHoldDrag } from './hold-drag';

type Picked = { id: string; key?: string };
type Drop = { label: string; run: () => void; valid?: boolean };

export function Organizer({ plan, groups, squads, reorder, finish }: {
  roster: depot.Roster;
  plan: Plan;
  groups: ReturnType<typeof quickGroups>;
  squads: Map<string, BattleUnit>;
  reorder: (ids: string[]) => void;
  finish: () => void;
}) {
  const { saveTransports, setUnitAttachment, persistChanges } = useRoster();
  const [choice, pick] = useState<Picked>();
  const [expanded, expand] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState<Picked>();
  const picked = dragging ?? choice;
  const [hover, setHover] = useState('');
  const selected = picked && plan.byId.get(picked.id);
  const models = expanded && plan.byId.get(expanded);
  const { sorted, attached, parent } = groups;
  const attachments = picked && !picked.key ? attachmentTargets(plan, picked.id) : [];
  const aboard = picked && plan.rides.some(({ passenger, selected }) =>
    passenger.id === picked.id && (!picked.key || selected.includes(picked.key))
  );
  const detachable = picked && !picked.key && attached.has(picked.id);

  async function save(write: () => Promise<void>) {
    setSaving(true);
    setError('');
    try {
      await write();
      pick(undefined);
    } catch {
      pick(picked);
      setError('Could not save. Choose the destination again to retry.');
    } finally {
      setSaving(false);
    }
  }

  function ride(destination: string | null): Drop | undefined {
    if (!picked) return;
    const next = movePassengers(plan, picked.id, picked.key ? [picked.key] : undefined, destination);
    if (next) return { label: destination ? 'Embark' : 'On foot', run: () => save(() => saveTransports(next)) };
    if (destination && destination !== picked.id) {
      return { label: 'Won’t fit', valid: false, run: () => setError('Won’t fit in ' + plan.byId.get(destination)?.label) };
    }
  }

  function attach(destination: string | null): Drop | undefined {
    if (!picked || picked.key || (destination && !attachments.some(e => e.id === destination))) return;
    return {
      label: destination ? 'Attach' : 'Detach',
      run: () => save(() => {
        setUnitAttachment(picked.id, destination);
        return persistChanges();
      })
    };
  }

  function position(id: string): Drop | undefined {
    if (!picked || picked.key || picked.id === id || parent.get(id) !== parent.get(picked.id)) return;
    const index = sorted.indexOf(id);
    return {
      label: sorted.indexOf(picked.id) < index ? 'After' : 'Before',
      run() {
        const ids = sorted.filter(key => key !== picked.id);
        ids.splice(index, 0, picked.id);
        reorder(ids);
        pick(undefined);
        setError('');
      }
    };
  }

  const foot = aboard ? ride(null) : undefined;
  const detach = detachable ? attach(null) : undefined;
  function nest(id: string) {
    return plan.byId.get(id)?.carrier ? ride(id) : attach(id);
  }

  // The middle of a legal destination nests the token. Its edges still allow sorting.
  function dropAt(target: HTMLElement | null, x: number) {
    if (!target || saving || !picked) return;
    const id = target.dataset.group;
    if (!id) return target.dataset.drop === 'foot' ? foot : detach;
    const bounds = target.getBoundingClientRect();
    const fraction = (x - bounds.left) / bounds.width;
    const move = position(id);
    if (move && (fraction < 0.2 || fraction > 0.8)) return move;
    const direct = nest(id) ?? move;
    if (direct) return direct;
    // A hit on existing cargo belongs to its carrier unless the child
    // itself accepts an attachment or sibling reorder.
    const carrier = target.parentElement?.closest<HTMLElement>('[data-carrier]');
    return carrier && ride(carrier.dataset.group!);
  }

  function start(item: Picked) {
    setDragging(item);
    setError('');
  }

  function over(target: HTMLElement | null, x: number) {
    const action = dropAt(target, x);
    const section = action && ['Embark', 'Won’t fit'].includes(action.label)
      ? target?.closest<HTMLElement>('[data-carrier]') : target;
    setHover(action ? section?.dataset.drop + ':' + action.label : '');
    return action;
  }

  function end(target: HTMLElement | null, x: number) {
    const action = dropAt(target, x);
    setDragging(undefined);
    setHover('');
    if (action) action.run();
    else pick(undefined);
  }

  const root = useHoldDrag({
    start: source => start({ id: source.dataset.token!, key: source.dataset.model }),
    over, end
  });

  function target(name: string) {
    return {
      'data-drop': name,
      'data-over': hover.startsWith(name + ':') ? hover.slice(name.length + 1) : undefined,
      onDragOver(event: DragEvent<HTMLElement>) {
        event.stopPropagation();
        if (!dragging || !over(event.currentTarget, event.clientX)) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
      },
      onDragLeave: () => setHover(''),
      onDrop(event: DragEvent<HTMLElement>) {
        event.stopPropagation();
        event.preventDefault();
        if (dragging) end(event.currentTarget, event.clientX);
      }
    };
  }

  function source(item: Picked) {
    const active = picked?.id === item.id && picked.key === item.key;
    return {
      'data-token': item.id,
      'data-model': item.key,
      'aria-pressed': active,
      draggable: !saving,
      disabled: saving,
      onDragStart(event: DragEvent<HTMLButtonElement>) {
        event.dataTransfer.setData('text/plain', item.key ?? item.id);
        event.dataTransfer.effectAllowed = 'move';
        start(item);
      },
      onDragEnd() {
        setDragging(undefined);
        setHover('');
      },
      onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
      onClick() {
        setError('');
        const destination = !item.key && nest(item.id);
        if (destination) destination.run();
        else pick(active ? undefined : item);
      }
    };
  }

  const siblings = picked && !picked.key ? groups.children(parent.get(picked.id)) : [];
  const first = siblings[0];
  const last = siblings.at(-1);
  const current = picked ? siblings.indexOf(picked.id) : -1;
  return (
    <div className="quick-organizer" ref={root} role="group" aria-label="Quick nav units">
      <div className="quick-toolbar">
        <button type="button" aria-label="Finish organizing" disabled={saving} onClick={finish}>
          <Lock size={15} aria-hidden /> Done
        </button>
        <span role="status">
          {saving ? 'Saving…' : selected ? picked?.key ?? selected.label : 'Hold to drag'}
        </span>
        <button type="button" disabled={!foot || saving} {...target('foot')} onClick={foot?.run}>On foot</button>
        {detach && <button type="button" disabled={saving} {...target('detach')} onClick={detach.run}>Detach leader</button>}
      </div>
      {error && <p role="alert" className="text-danger-fg">{error}</p>}
      {choice && selected && !saving && (
        <div className="quick-options" inert={!!dragging}>
          {selected.models.length > 0 && (
            <button type="button" aria-label={'Models in ' + selected.label} aria-expanded={expanded === selected.id}
              onClick={() => expand(expanded === selected.id ? undefined : selected.id)}>
              Models ({selected.models.length})
            </button>
          )}
          {plan.entries.map(entry => {
            const action = nest(entry.id);
            return action && action.valid !== false && (
              <button type="button" key={entry.id} onClick={action.run}>
                {entry.carrier ? 'Place in ' : 'Attach to '}{entry.label}
              </button>
            );
          })}
          {first && position(first) && <button type="button" aria-label={'Move before ' + plan.byId.get(first)?.label} onClick={position(first)?.run}>Move to start</button>}
          {current > 1 && <button type="button" onClick={position(siblings[current - 1])?.run}>Move earlier</button>}
          {current >= 0 && current < siblings.length - 2 && <button type="button" onClick={position(siblings[current + 1])?.run}>Move later</button>}
          {last && position(last) && <button type="button" onClick={position(last)?.run}>Move to end</button>}
        </div>
      )}
      {models && (
        <div className="quick-models" aria-label={'Models in ' + models.label} role="group">
          {models.models.map(({ key }) => {
            const entry = plan.rides.find(r => r.passenger.id === models.id && r.selected.includes(key));
            return (
              <button type="button" className="quick-unit focus-ring-primary" key={key} data-testid="quick-model"
                {...source({ id: models.id, key })}>
                {key}{squads.get(models.id)?.dead.has(key) && ' · Dead'}
                <small>{entry ? 'In ' + entry.carrier.label : 'On foot'}</small>
              </button>
            );
          })}
        </div>
      )}
      <QuickGrid plan={plan} groups={groups} squads={squads} organizing
        open={id => { pick({ id }); expand(id); }}
        groupProps={id => ({
          ...target('unit-' + id),
          'data-group': id,
          'data-carrier': plan.byId.get(id)?.carrier || undefined
        })}
        tileProps={id => {
          const hint = nest(id)?.label;
          return {
            ...source({ id }),
            'data-nest': hint,
            'aria-description': hint === 'Embark' ? 'Fits' : hint,
            'data-over': target('unit-' + id)['data-over']
          };
        }}
      />
    </div>
  );
}
