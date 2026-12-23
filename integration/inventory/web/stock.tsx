import { useMemo, useState } from 'react';
import type { depot } from '@depot/core';
import { groupBy } from '@depot/core/utils/common';
import {
  addModels,
  moveModels,
  removeModels,
  inventoryOptions,
  inventoryEquipment,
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

import { Choice, CustomEquipment, Kit } from './kit';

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
  const roles = Array.from(
    new Set([...options.map((o) => o.role), source?.role ?? ''].filter(Boolean))
  );
  const [role, setRole] = useState(source?.role || (roles.length === 1 ? roles[0] : ''));
  const variants = options.find((o) => o.role === role)?.variants ?? [];
  const [choice, setChoice] = useState(() => {
    if (!source?.loadout && !source?.equipment.length) return '';
    const key = kitKey(source.equipment);
    return variants.some((v) => kitKey(v.equipment) === key && v.loadout === source.loadout)
      ? key
      : 'custom';
  });
  const [custom, setCustom] = useState(choice === 'custom' ? (source?.loadout ?? '') : '');
  const [manual, setManual] = useState<depot.WargearRef[]>(
    choice === 'custom' ? (source?.equipment ?? []) : []
  );
  const [search, setSearch] = useState('');
  const filtered = variants.filter((v) =>
    [v.loadout, ...v.equipment.map((w) => w.name)].some((name) =>
      name.toLowerCase().includes(search.trim().toLowerCase())
    )
  );
  const [quantity, setQuantity] = useState(String(source?.quantity ?? 1));
  const [state, setState] = useState<State>(source?.state ?? getCollectionUnitState(initialState));
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();
  const selected = variants.find((v) => kitKey(v.equipment) === choice);
  const equipment = choice === 'custom' ? manual : (selected?.equipment ?? []);
  const loadout =
    choice === 'custom'
      ? custom.trim() || (manual.length ? 'Custom' : null)
      : (selected?.loadout ?? null);
  const savedRole = roles.length === 1 && !source?.role && !choice ? '' : role;
  const n = Number(quantity);
  const valid = Number.isSafeInteger(n) && n > 0 && (!source || n <= source.quantity);
  const unchanged =
    source &&
    savedRole === source.role &&
    state === source.state &&
    loadout === source.loadout &&
    kitKey(equipment) === kitKey(source.equipment);
  const submit = async () => {
    if (!valid || busy || (!removing && (unchanged || (choice === 'custom' && !loadout)))) return;
    setBusy(true);
    setError('');
    try {
      const target = { role: savedRole, loadout, equipment };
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
        className="flex min-w-0 shrink-0 flex-col gap-4"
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
                : 'Choose what each model carries, or leave it unsorted.'}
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
            {roles.length > 1 && (
              <fieldset className="min-w-0">
                <legend className="mb-2 text-sm font-medium">Model type</legend>
                <div className="flex flex-wrap gap-2">
                  {['', ...roles].map((value) => (
                    <Choice
                      key={value}
                      group="role"
                      label={value || 'Unsorted'}
                      checked={role === value}
                      select={() => {
                        setRole(value);
                        setChoice('');
                        setCustom('');
                        setManual([]);
                        setSearch('');
                      }}
                    >
                      {value && <ModelGlyph faction={reference.factionSlug} unitName={sheet?.name} role={value} />}{' '}
                      {value || 'Unsorted'}
                    </Choice>
                  ))}
                </div>
              </fieldset>
            )}
            <fieldset className="min-w-0 space-y-2">
              <legend className="mb-2 text-sm font-medium">
                Loadout{roles.length === 1 && role !== reference.name ? ' · ' + role : ''}
              </legend>
              {!role && roles.length > 1 && (
                <p className="text-sm text-muted">Choose a model type to see its loadouts.</p>
              )}
              {role && !variants.length && (
                <p className="text-sm text-muted">
                  No preset for this model. Pick equipment under Custom loadout.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Choice
                  group="kit"
                  label="Unsorted"
                  checked={!choice}
                  select={() => setChoice('')}
                />
                <Choice
                  group="kit"
                  label="Custom loadout"
                  checked={choice === 'custom'}
                  select={() => setChoice('custom')}
                />
              </div>
              {choice === 'custom' && (
                <div className="space-y-3 rounded-md border border-border-subtle p-3">
                  <label className="block text-sm">
                    Custom loadout
                    <input
                      className="input-base mt-1"
                      placeholder="Name or description"
                      required={!manual.length}
                      maxLength={150}
                      value={custom}
                      onChange={(e) => setCustom(e.target.value)}
                    />
                  </label>
                  {(sheet || manual.length > 0) && (
                    <CustomEquipment
                      catalogue={sheet ? inventoryEquipment(sheet) : []}
                      items={manual}
                      faction={reference.factionSlug}
                      change={setManual}
                    />
                  )}
                </div>
              )}
              {variants.length > 8 && (
                <input
                  className="input-base"
                  type="search"
                  aria-label="Filter loadouts"
                  placeholder="Filter by weapon or equipment"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              )}
              {variants.length > 0 && !filtered.length && (
                <p className="text-sm text-muted">No matching loadouts.</p>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                {filtered.map((v) => {
                  const key = kitKey(v.equipment);
                  return (
                    <Choice
                      key={key}
                      group="kit"
                      label={v.loadout}
                      checked={choice === key}
                      select={() => setChoice(key)}
                    >
                      {v.loadout}
                      <Kit items={v.equipment} faction={reference.factionSlug} />
                    </Choice>
                  );
                })}
              </div>
            </fieldset>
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
        <div className="sticky -bottom-4 z-10 -mx-4 -mb-4 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-surface-elevated p-4">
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
              busy || !valid || (!removing && (unchanged || (choice === 'custom' && !loadout)))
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
                      <ModelGlyph faction={sheet.factionSlug} unitName={sheet.name} role={role} /> {role}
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
                        {lot.equipment.length > 0 && <Kit items={lot.equipment} faction={sheet.factionSlug} />}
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
