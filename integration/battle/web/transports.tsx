import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Truck, Users } from 'lucide-react';
import type { depot } from '@depot/core';
import { Button } from '@/components/ui';
import { useRoster } from '@/contexts/roster/context';
import type { BattleUnit } from './attacks';
import {
  passengerIssue,
  excludedPassengers,
  replacePassengers,
  transportPlan,
  type Entry,
  type Plan,
  attachmentTargets
} from './passengers';
import { movePassengers } from './quick-moves';
import { transportCapacity } from './transport-rules';
import './transports.css';

export function useTransports(roster: depot.Roster, squads: BattleUnit[]) {
  const plan = useMemo(() => transportPlan(roster, squads), [roster, squads]);
  const [open, setOpen] = useState<string>();
  const [moving, setMoving] = useState<string>();
  const carrier = open && plan.byId.get(open);
  const editable = roster._sharing?.access !== 'view';

  function badges(id: string) {
    const entry = plan.byId.get(id);
    if (!entry) return null;
    const aboard = plan.rides.filter(({ ride }) => ride.transportId === id);
    const rides = plan.rides.filter(({ ride }) => ride.unitId === id);
    const canPlace =
      editable &&
      (rides.length > 0 ||
        entry.bodyguard ||
        attachmentTargets(plan, id).length > 0 ||
        plan.entries.some((item) => item.carrier && movePassengers(plan, id, undefined, item.id)));
    if (!entry.carrier && !aboard.length && !rides.length && !canPlace) return null;
    const passengers = aboard.map(
      ({ passenger, selected }) => passenger.label + (selected.length ? ' ×' + selected.length : '')
    );
    const duplicate = entry.label !== entry.sheet.name;
    return (
      <div className="transport-badges">
        {(entry.carrier || aboard.length > 0) && (
          <button
            type="button"
            className="transport-tag focus-ring-primary"
            data-testid="transport-passengers"
            aria-haspopup="dialog"
            onClick={(event) => {
              event.stopPropagation();
              setOpen(id);
            }}
          >
            <Users size={16} aria-hidden />
            <span>
              {duplicate && entry.label + ' · '}
              {passengers.length
                ? 'Passengers · ' + passengers.join(', ')
                : editable
                  ? 'Add passengers'
                  : 'No passengers'}
              {entry.carrier && ' · ' + transportCapacity(entry, aboard)}
            </span>
          </button>
        )}
        {rides.map(({ carrier, selected, ride }) => (
          <button
            key={carrier.id}
            type="button"
            className="transport-tag focus-ring-primary"
            data-testid="transport-ride"
            aria-haspopup="dialog"
            onClick={(event) => {
              event.stopPropagation();
              setOpen(carrier.id);
            }}
          >
            <Truck size={16} aria-hidden />
            <span>
              {duplicate && entry.label + ' · '}Riding in {carrier.label}
              {ride.models && ` · ${selected.length}/${entry.models.length}`}
            </span>
          </button>
        ))}
        {canPlace && (
          <button
            type="button"
            className="transport-tag transport-place focus-ring-primary"
            data-testid="transport-move"
            aria-haspopup="dialog"
            onClick={(event) => {
              event.stopPropagation();
              setMoving(id);
            }}
          >
            Place in…
          </button>
        )}
      </div>
    );
  }

  return {
    badges,
    dialog: carrier ? (
      <PassengerDialog
        plan={plan}
        carrier={carrier}
        editable={editable && carrier.carrier}
        dismiss={() => setOpen(undefined)}
      />
    ) : moving && editable ? (
      <PlacementDialog plan={plan} passengerId={moving} dismiss={() => setMoving(undefined)} />
    ) : null
  };
}

function PlacementDialog({
  plan,
  passengerId,
  dismiss
}: {
  plan: Plan;
  passengerId: string;
  dismiss: () => void;
}) {
  const { saveTransports, setUnitAttachment, persistChanges } = useRoster();
  const dialog = useRef<HTMLDialogElement>(null);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const passenger = plan.byId.get(passengerId);
  const destinations = plan.entries.filter(
    (entry) =>
      entry.carrier &&
      entry.id !== passengerId &&
      !!movePassengers(plan, passengerId, undefined, entry.id)
  );
  const attachmentDestinations = attachmentTargets(plan, passengerId);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  if (!passenger) return null;
  async function place(destination: string | null) {
    const next = movePassengers(plan, passengerId, undefined, destination);
    if (!next) return;
    setSaving(true);
    setFailed(false);
    try {
      await saveTransports(next);
      dialog.current?.close();
    } catch {
      setSaving(false);
      setFailed(true);
    }
  }
  async function attach(destination: string | null) {
    setSaving(true);
    setFailed(false);
    try {
      setUnitAttachment(passengerId, destination);
      await persistChanges();
      dialog.current?.close();
    } catch {
      setSaving(false);
      setFailed(true);
    }
  }
  return (
    <dialog
      ref={dialog}
      className="battle-dialog fixed inset-0 m-auto rounded-lg border border-border-subtle bg-surface-elevated text-foreground shadow-xl backdrop:bg-black/70"
      aria-labelledby="place-title"
      onClose={dismiss}
      onCancel={(event) => {
        if (saving) event.preventDefault();
      }}
    >
      <header className="flex items-center gap-2 p-4">
        <Truck size={20} aria-hidden className="shrink-0 text-accent" />
        <h2 id="place-title" className="font-bold leading-tight">
          Place {passenger.label}
        </h2>
      </header>
      <div className="grid gap-2 overflow-y-auto bg-surface-muted p-3 text-sm">
        {plan.rides.some(({ passenger }) => passenger.id === passengerId) && (
          <button
            type="button"
            className="transport-destination focus-ring-primary"
            disabled={saving}
            onClick={() => place(null)}
          >
            On foot
          </button>
        )}
        {destinations.map((destination) => (
          <button
            key={destination.id}
            type="button"
            className="transport-destination focus-ring-primary"
            disabled={saving}
            onClick={() => place(destination.id)}
          >
            Place in {destination.label}
          </button>
        ))}
        {passenger.bodyguard && (
          <button
            type="button"
            className="transport-destination focus-ring-primary"
            disabled={saving}
            onClick={() => attach(null)}
          >
            Detach from {passenger.bodyguard.name}
          </button>
        )}
        {attachmentDestinations.length > 0 && (
          <p className="mt-2 text-xs font-semibold text-muted">Attach leader</p>
        )}
        {attachmentDestinations.map((destination) => (
          <button
            key={destination.id}
            type="button"
            className="transport-destination focus-ring-primary"
            disabled={saving}
            onClick={() => attach(destination.id)}
          >
            Attach to {destination.label}
          </button>
        ))}
        {failed && (
          <p role="alert" className="text-danger-fg">
            Couldn’t save this placement. Try again.
          </p>
        )}
      </div>
      <footer className="flex justify-end p-3">
        <Button
          type="button"
          variant="secondary"
          disabled={saving}
          onClick={() => dialog.current?.close()}
        >
          Cancel
        </Button>
      </footer>
    </dialog>
  );
}

function PassengerDialog({
  plan,
  carrier,
  editable,
  dismiss
}: {
  plan: Plan;
  carrier: Entry;
  editable: boolean;
  dismiss: () => void;
}) {
  const { saveTransports } = useRoster();
  const dialog = useRef<HTMLDialogElement>(null);
  const [draft, setDraft] = useState(
    () =>
      new Map(
        plan.rides
          .filter(({ ride }) => ride.transportId === carrier.id)
          .map(({ passenger, selected }) => [passenger.id, selected])
      )
  );
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const excluded = excludedPassengers(plan, carrier.id);
  const passengers = plan.entries.filter(
    ({ id }) => !excluded.has(id) && (editable || draft.has(id))
  );
  const count = [...draft.values()].reduce((sum, keys) => sum + keys.length, 0);
  const unknown = [...draft.values()].some((keys) => !keys.length);
  const restriction = passengerIssue(plan, carrier.id, draft);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  async function save() {
    setSaving(true);
    setFailed(false);
    try {
      await saveTransports(replacePassengers(plan, carrier.id, draft));
      dialog.current?.close();
    } catch {
      setSaving(false);
      setFailed(true);
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="passengers-title"
      onClose={dismiss}
      onCancel={(event) => {
        if (saving) event.preventDefault();
      }}
      className="battle-dialog fixed inset-0 m-auto rounded-lg border border-border-subtle bg-surface-elevated text-foreground shadow-xl backdrop:bg-black/70"
    >
      <header className="flex items-center gap-2 p-4">
        <Truck size={20} aria-hidden className="shrink-0 text-accent" />
        <h2 id="passengers-title" className="font-bold leading-tight">
          Passengers · {carrier.label}
        </h2>
      </header>
      <div className="overflow-y-auto overscroll-contain bg-surface-muted p-3 text-sm">
        <p className="whitespace-pre-line">
          {carrier.sheet.transport
            ?.trim()
            .replace(/<br\s*\/?>/gi, '\n')
            .replace(/<[^>]*>/g, '') || 'Transport rules unavailable. Check the unit’s datasheet.'}
        </p>
        <p className="my-2 text-xs text-muted">
          Select a unit or choose individual models. Check any special rules for splitting units.
        </p>
        {!passengers.length && (
          <p>
            {editable ? 'Add another unit to the roster to choose passengers.' : 'No passengers.'}
          </p>
        )}
        <fieldset disabled={saving} className="grid min-w-0 gap-2">
          {passengers.map((passenger) => (
            <PassengerRow
              key={passenger.id}
              passenger={passenger}
              issueFor={(keys) =>
                passengerIssue(plan, carrier.id, new Map(draft).set(passenger.id, keys))
              }
              selected={draft.get(passenger.id)}
              editable={editable}
              otherRides={plan.rides.filter(
                ({ ride }) => ride.unitId === passenger.id && ride.transportId !== carrier.id
              )}
              update={(keys) => {
                const next = new Map(draft);
                if (keys) next.set(passenger.id, keys);
                else next.delete(passenger.id);
                setDraft(next);
              }}
            />
          ))}
        </fieldset>
        {restriction && (
          <p role="alert" className="mt-2 text-xs text-danger-fg">
            {restriction} Remove the restricted passenger or choose a different transport.
          </p>
        )}
      </div>
      {failed && (
        <p role="alert" className="px-3 pt-2 text-sm text-danger-fg">
          Couldn’t save passengers. Your choices are still here. Try again.
        </p>
      )}
      <footer className="flex flex-wrap items-center justify-end gap-2 p-3">
        <span className="mr-auto text-sm font-semibold tabular-nums" role="status">
          {unknown ? `${draft.size} units` : `${count} ${count === 1 ? 'model' : 'models'}`}
        </span>
        <Button
          type="button"
          variant="secondary"
          disabled={saving}
          onClick={() => dialog.current?.close()}
        >
          {editable ? 'Cancel' : 'Close'}
        </Button>
        {editable && (
          <Button
            type="button"
            disabled={saving || !passengers.length || !!restriction}
            onClick={save}
          >
            {saving ? 'Saving…' : 'Save passengers'}
          </Button>
        )}
      </footer>
    </dialog>
  );
}

function PassengerRow({
  passenger,
  selected,
  issueFor,
  otherRides,
  editable,
  update
}: {
  passenger: Entry;
  selected?: string[];
  issueFor: (keys: string[]) => string | undefined;
  otherRides: Plan['rides'];
  editable: boolean;
  update: (keys?: string[]) => void;
}) {
  const { label, models } = passenger;
  const [expanded, setExpanded] = useState(false);
  const partial = selected && selected.length < models.length;
  const keys = models.map(({ key }) => key);
  const issue = editable && (!selected || partial) && issueFor(keys);
  return (
    <div className="passenger-row">
      <div className="flex items-center gap-1">
        <label className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-2 font-semibold">
          {editable && (
            <input
              type="checkbox"
              disabled={!!issue && !partial}
              aria-label={label}
              checked={!!selected && !partial}
              ref={(input) => {
                if (input) input.indeterminate = !!partial;
              }}
              onChange={(event) => update(event.target.checked && !issue ? keys : undefined)}
            />
          )}
          <span>{label}</span>
        </label>
        {models.length > 1 && editable ? (
          <button
            type="button"
            className="focus-ring-primary flex min-h-11 shrink-0 items-center gap-1 px-2 text-xs font-semibold text-accent"
            aria-expanded={expanded}
            aria-label={`Choose models for ${label}`}
            onClick={() => setExpanded(!expanded)}
          >
            {selected?.length ?? 0}/{models.length} models{' '}
            <ChevronDown size={15} aria-hidden className={expanded ? 'rotate-180' : ''} />
          </button>
        ) : (
          <span className="pr-2 text-xs text-muted">
            {partial ? selected.length + '/' : ''}
            {models.length || 'Unlisted'} {models.length === 1 ? 'model' : 'models'}
          </span>
        )}
      </div>
      {issue && <p className="px-2 pb-2 text-xs text-muted">{issue}</p>}
      {partial && !expanded && (
        <p className="px-2 pb-2 text-xs text-muted">{selected.join(', ')}</p>
      )}
      {editable &&
        otherRides.map(({ carrier, selected: aboard }) => (
          <p key={carrier.id} className="px-2 pb-2 text-xs text-muted">
            {aboard.length || 'Unit'} in {carrier.label}. Select here to move.
          </p>
        ))}
      {expanded && (
        <div className="passenger-models">
          {models.map(({ key, equipment }) => {
            const reason = !selected?.includes(key) && issueFor([...(selected ?? []), key]);
            const other = otherRides.find(({ selected }) => selected.includes(key));
            return (
              <label key={key}>
                <input
                  type="checkbox"
                  disabled={!!reason}
                  checked={!!selected?.includes(key)}
                  aria-label={key}
                  onChange={(event) => {
                    const picked = keys.filter((item) =>
                      item === key ? event.target.checked : selected?.includes(item)
                    );
                    update(picked.length ? picked : undefined);
                  }}
                />
                <span>
                  <strong>{key}</strong>
                  {reason && <small>{reason}</small>}
                  {other && <small>In {other.carrier.label}</small>}
                  {equipment.length > 0 && <small>{equipment.join(' · ')}</small>}
                </span>
              </label>
            );
          })}
        </div>
      )}
    </div>
  );
}
