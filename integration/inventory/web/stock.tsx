import { useMemo, useState } from 'react';
import type { depot } from '@depot/core';
import { groupBy } from '@depot/core/utils/common';
import {
  addModels,
  moveModels,
  removeModels,
  inventoryOptions,
  getCollectionUnitState,
  COLLECTION_UNIT_STATES
} from '@depot/core/utils/collection';
import { Button, Loader, SelectField, Sheet } from '@/components/ui';
import { useFactionsContext } from '@/contexts/factions/context';
import { useToast } from '@/contexts/toast/context';
import useAsync from '@/hooks/use-async';
import UnitArt from '@/unit-art/unit-art';
import { ModelGlyph, ModelPortrait } from '@/unit-art/model-glyph';
import { COLLECTION_STATE_META } from '@/utils/collection';

type InventoryProps = {
  collection: depot.Collection;
  save: (next: depot.Collection) => Promise<void>;
};
type Lot = depot.InventoryLot;
type State = depot.CollectionUnitState;
const count = (lots: Lot[]) => lots.reduce((n, lot) => n + lot.quantity, 0);
const plural = (n: number) => (n === 1 ? '1 model' : n + ' models');
const kitKey = (items: depot.WargearRef[]) => JSON.stringify(items.map((i) => i.id).sort());

export function ModelForm({
  collection,
  save,
  sheet,
  reference,
  source,
  initialState,
  onClose,
  onSaved
}: InventoryProps & {
  reference: depot.DatasheetRef;
  sheet?: depot.Datasheet | null;
  source?: Lot;
  initialState?: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const options = useMemo(() => (sheet ? inventoryOptions(sheet) : []), [sheet]);
  const [role, setRole] = useState(source?.role ?? '');
  const variants = options.find((o) => o.role === role)?.variants ?? [];
  const [choice, setChoice] = useState(() => {
    if (!source?.loadout) return '';
    return variants.some((v) => kitKey(v.equipment) === kitKey(source.equipment))
      ? kitKey(source.equipment)
      : 'original';
  });
  const [custom, setCustom] = useState('');
  const [quantity, setQuantity] = useState(String(source?.quantity ?? 1));
  const [state, setState] = useState<State>(source?.state ?? getCollectionUnitState(initialState));
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();
  const selected =
    choice === 'original' ? source : variants.find((v) => kitKey(v.equipment) === choice);
  const loadout = choice === 'custom' ? custom.trim() : (selected?.loadout ?? null);
  const equipment = selected?.equipment ?? [];
  const n = Number(quantity);
  const valid = Number.isSafeInteger(n) && n > 0 && (!source || n <= source.quantity);
  const unchanged =
    source &&
    role === source.role &&
    state === source.state &&
    loadout === source.loadout &&
    kitKey(equipment) === kitKey(source.equipment);
  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    setError('');
    try {
      const target = { role, loadout, equipment };
      const lots = collection.inventory ?? [];
      const inventory = source
        ? removing
          ? removeModels(lots, source.id, n)
          : moveModels(lots, source.id, n, { ...target, state })
        : addModels(lots, { ...target, state, quantity: n, datasheet: reference });
      await save({ ...collection, inventory });
      showToast({
        type: 'success',
        title: (removing ? 'Removed ' : source ? 'Moved ' : 'Added ') + plural(n)
      });
      onSaved();
    } catch {
      setError('Could not save these models. Check the quantity and try again.');
      setBusy(false);
    }
  };
  const action = removing ? 'Remove models' : source ? 'Move models' : 'Add models';
  return (
    <Sheet
      open
      title={source ? 'Sort models' : 'Add models'}
      data-testid="inventory-editor"
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form
        className="flex min-w-0 flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="flex items-center gap-3">
          {role ? (
            <span className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-md bg-surface-muted sm:size-32">
              <ModelPortrait
                sheet={reference}
                modelKey={role}
                role={role}
                roles={options.map((o) => o.role)}
              />
            </span>
          ) : (
            <UnitArt sheet={reference} variant="editor" />
          )}
          <div className="min-w-0 break-words">
            <h3 className="font-bold">{reference.name}</h3>
            <p className="text-sm text-muted">
              {source
                ? [
                    plural(source.quantity),
                    source.role,
                    source.loadout || 'Unsorted',
                    COLLECTION_STATE_META[source.state].label
                  ]
                    .filter(Boolean)
                    .join(' · ')
                : 'Enter the number you own. Model type and loadout are optional.'}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium">
            Quantity
            <input
              className="input-base"
              data-testid="inventory-quantity"
              type="number"
              inputMode="numeric"
              min="1"
              max={source?.quantity}
              step="1"
              required
              value={quantity}
              onFocus={(e) => e.target.select()}
              onChange={(e) => setQuantity(e.target.value)}
            />
          </label>
          {!removing && (
            <SelectField
              label="Build state"
              value={state}
              options={COLLECTION_UNIT_STATES.map((value) => ({
                value,
                label: COLLECTION_STATE_META[value].label
              }))}
              onChange={(e) => setState(e.target.value as State)}
            />
          )}
        </div>
        {removing ? (
          <p className="text-sm text-danger-fg">
            This reduces the number you own.{' '}
            {valid && plural(source!.quantity - n) + ' will remain in this group.'}
          </p>
        ) : (
          <>
            <SelectField
              label="Model type"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setChoice('');
              }}
              options={[
                { label: 'Unsorted', value: '' },
                ...Array.from(
                  new Set([...options.map((o) => o.role), source?.role ?? ''].filter(Boolean)),
                  (value) => ({ label: value, value })
                )
              ]}
            />
            <SelectField
              label="Loadout"
              value={choice}
              onChange={(e) => setChoice(e.target.value)}
              options={[
                { label: 'Unsorted', value: '' },
                ...variants.map((v) => ({ label: v.loadout, value: kitKey(v.equipment) })),
                ...(source?.loadout &&
                role === source.role &&
                !variants.some((v) => kitKey(v.equipment) === kitKey(source.equipment))
                  ? [{ label: source.loadout, value: 'original' }]
                  : []),
                { label: 'Other · describe manually', value: 'custom' }
              ]}
            />
            {choice === 'custom' && (
              <label className="text-sm">
                Custom loadout
                <input
                  className="input-base mt-1"
                  required
                  maxLength={150}
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                />
              </label>
            )}
            {equipment.length > 0 && (
              <p className="break-words text-sm text-muted">
                {equipment.map((w) => w.name).join(' · ')}
              </p>
            )}
            {source && valid && (
              <p className="text-sm text-muted">
                {n < source.quantity ? plural(source.quantity - n) + ' stay in this group. ' : ''}
                Total owned stays the same.
              </p>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger-fg">
            {error}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {source && !removing ? (
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setRemoving(true)}>
              Remove…
            </Button>
          ) : (
            <Button
              type="button"
              variant="ghost"
              onClick={() => (removing ? setRemoving(false) : onClose())}
              disabled={busy}
            >
              Cancel
            </Button>
          )}
          <Button
            type="submit"
            data-testid="inventory-save"
            disabled={
              busy ||
              !valid ||
              (!removing && (unchanged || (choice === 'custom' && !custom.trim())))
            }
            variant={removing ? 'error' : 'default'}
          >
            {action}
          </Button>
        </div>
      </form>
    </Sheet>
  );
}

export function InventoryCard({
  sheet,
  collection,
  onAdd
}: {
  sheet: depot.Datasheet;
  collection: depot.Collection;
  onAdd: () => void;
}) {
  const { id, slug, name } = sheet;
  const owned = count((collection.inventory ?? []).filter((l) => l.datasheet.id === id));
  return (
    <article
      className="surface-card flex h-full items-center gap-3 p-3"
      data-testid={'inventory-card-' + slug}
    >
      <UnitArt sheet={sheet} />
      <div className="min-w-0 flex-1">
        <h3 className="break-words font-bold">{name}</h3>
        {owned > 0 && <p className="text-sm text-muted">{owned} on hand</p>}
      </div>
      <Button
        variant="accent"
        data-testid={'add-datasheet-' + slug}
        aria-label={'Add ' + name}
        onClick={onAdd}
      >
        Add
      </Button>
    </article>
  );
}

function SortEditor({
  source,
  onClose,
  ...props
}: InventoryProps & { source: Lot; onClose: () => void }) {
  const { getDatasheet } = useFactionsContext();
  const ref = source.datasheet;
  const { data, loading } = useAsync(
    () => getDatasheet(ref.factionSlug, ref.id),
    [getDatasheet, ref]
  );
  if (loading) return <Loader />;
  return (
    <ModelForm
      {...props}
      source={source}
      reference={ref}
      sheet={data}
      onClose={onClose}
      onSaved={onClose}
    />
  );
}

export default function Stock({ filter, ...props }: InventoryProps & { filter: State | 'all' }) {
  const [source, setSource] = useState<Lot>();
  const lots = (props.collection.inventory ?? []).filter(
    (l) => filter === 'all' || filter === l.state
  );
  const groups = [...groupBy(lots, (l) => l.datasheet.id).values()].sort((a, b) =>
    a[0].datasheet.name.localeCompare(b[0].datasheet.name)
  );
  return (
    <section
      className="grid gap-3 md:grid-cols-2"
      aria-label="Models on hand"
      data-testid="collection-inventory"
    >
      {!groups.length && <p className="text-sm text-muted">No models in this state.</p>}
      {groups.map((group) => {
        const sheet = group[0].datasheet;
        return (
          <article
            key={sheet.id}
            className="surface-card flex min-w-0 flex-col gap-3 p-4"
            data-testid={'inventory-' + sheet.slug}
          >
            <div className="flex items-center gap-3">
              <UnitArt sheet={sheet} variant="editor" />
              <div className="min-w-0">
                <h3 className="break-words text-lg font-bold">{sheet.name}</h3>
                <span className="font-mono text-sm text-info-fg">{plural(count(group))}</span>
              </div>
            </div>
            {[...groupBy(group, (l) => l.role).entries()].map(([role, rows]) => (
              <div key={role}>
                {role && (
                  <h4 className="flex justify-between gap-3 border-b border-border-subtle py-1 text-xs font-bold uppercase text-muted">
                    <span className="break-words">
                      <ModelGlyph faction={sheet.factionSlug} role={role} /> {role}
                    </span>
                    {rows.length > 1 && <span>{count(rows)}</span>}
                  </h4>
                )}
                {rows.map((lot) => (
                  <div
                    key={lot.id}
                    data-testid="inventory-lot"
                    className="flex flex-col items-start gap-2 border-b border-border-subtle py-2 last:border-0"
                  >
                    <div className="flex w-full items-start gap-2">
                      {group.length > 1 && (
                        <span className="shrink-0 font-mono font-bold tabular-nums">
                          {lot.quantity}×
                        </span>
                      )}
                      <div className="min-w-0 break-words text-sm font-medium">
                        {lot.loadout || 'Unsorted loadout'}
                        <p className="text-xs text-muted">
                          {COLLECTION_STATE_META[lot.state].label}
                        </p>
                      </div>
                    </div>
                    <Button variant="secondary" onClick={() => setSource(lot)}>
                      Sort models
                    </Button>
                  </div>
                ))}
              </div>
            ))}
          </article>
        );
      })}
      {source && <SortEditor {...props} source={source} onClose={() => setSource(undefined)} />}
    </section>
  );
}
