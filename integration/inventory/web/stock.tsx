import { useId, useMemo, useState } from 'react';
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
import useSortOrigins from './use-sort-origins';
import { useToast } from '@/contexts/toast/context';
import UnitArt from '@/unit-art/unit-art';
import { ModelGlyph, ModelPortrait } from '@/unit-art/model-glyph';
import { PublishedReferencePortrait } from '@/unit-art/model-photo-gallery';
import { COLLECTION_STATE_META } from '@/utils/collection';

import { matchesModel, modelName, type ModelOrigin } from './model-identity';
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
  sheet: initialSheet,
  reference: initialReference,
  origins,
  source,
  initialState,
  initialRole,
  initialLoadout,
  onClose,
  onSaved
}: InventoryProps & {
  reference: depot.DatasheetRef;
  sheet?: depot.Datasheet | null;
  source?: Lot;
  origins?: ModelOrigin[];
  initialRole?: string;
  initialLoadout?: string;
  initialState?: string | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [originFilter, setOriginFilter] = useState('');
  const [active, setActive] = useState<ModelOrigin>();
  const sheet = active?.sheet ?? initialSheet;
  const reference = active?.sheet ?? initialReference;
  const options = useMemo(() => (sheet ? inventoryOptions(sheet) : []), [sheet]);
  const roles = Array.from(
    new Set([...options.map((o) => o.role), source?.role ?? ''].filter(Boolean))
  );
  const [localRole, setRole] = useState(source?.role || initialRole || (roles.length === 1 ? roles[0] : ''));
  const role = active?.role ?? localRole;
  const shared = origins && modelName(initialReference, localRole) === modelName(initialReference, source?.role || initialRole || '')
    ? origins : undefined;
  const variants = useMemo(() => {
    if (!shared) {
      return (options.find((o) => o.role === role)?.variants ?? []).map((v) => ({
        ...v, origin: undefined as ModelOrigin | undefined
      }));
    }
    return shared.flatMap((origin) => {
      const kits = inventoryOptions(origin.sheet).find((o) => o.role === origin.role)?.variants ?? [];
      return kits.map((v) => ({ ...v, origin }));
    });
  }, [shared, options, role]);
  const current = variants.filter((v) => !v.origin ||
    (v.origin.sheet.id === reference.id && v.origin.role === role));
  const [choice, setChoice] = useState(() => {
    if (!source && initialLoadout) {
      const preset = current.find((v) => v.loadout === initialLoadout);
      if (preset) return kitKey(preset.equipment);
    }
    if (!source?.loadout && !source?.equipment.length) return '';
    const key = kitKey(source.equipment);
    return current.some((v) => kitKey(v.equipment) === key && v.loadout === source.loadout)
      ? key
      : 'custom';
  });
  const [custom, setCustom] = useState(choice === 'custom' ? (source?.loadout ?? '') : '');
  const [manual, setManual] = useState<depot.WargearRef[]>(
    choice === 'custom' ? (source?.equipment ?? []) : []
  );
  const [search, setSearch] = useState('');
  const visible = variants.filter((v) => !originFilter || v.origin?.sheet.id === originFilter);
  const filtered = visible.filter((v) =>
    matchesModel(v.origin?.sheet ?? reference, v.origin?.role ?? role, v.loadout, v.equipment, search)
  );
  const changeOrigin = (id: string) => {
    setOriginFilter(id);
    setSearch('');
    if (!id || id === reference.id) return;
    setActive(shared?.find((o) => o.sheet.id === id));
    setChoice('');
    setManual([]);
    setCustom('');
  };
  const [details, setDetails] = useState(source?.details ?? '');
  const quantityId = useId();
  const [quantity, setQuantity] = useState(String(source?.quantity ?? 1));
  const [state, setState] = useState<State>(
    source?.state ?? getCollectionUnitState(initialState ?? 'built')
  );
  const [removing, setRemoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const { showToast } = useToast();
  const selected = current.find((v) => kitKey(v.equipment) === choice);
  const equipment = choice === 'custom' ? manual : (selected?.equipment ?? []);
  const loadout =
    choice === 'custom'
      ? custom.trim() || (manual.length ? 'Custom' : null)
      : (selected?.loadout ?? null);
  const savedRole = source && roles.length === 1 && !source.role && !choice ? '' : role;
  const n = Number(quantity);
  const needsOrigin = shared && !originFilter && !selected && !source;
  const valid = !needsOrigin && Number.isSafeInteger(n) && n > 0 && (!source || n <= source.quantity);
  const unchanged =
    source &&
    reference.id === source.datasheet.id &&
    savedRole === source.role &&
    details.trim() === (source.details ?? '') &&
    state === source.state &&
    loadout === source.loadout &&
    kitKey(equipment) === kitKey(source.equipment);
  const submit = async () => {
    if (!valid || busy || (!removing && (unchanged || (choice === 'custom' && !loadout)))) return;
    setBusy(true);
    setError('');
    try {
      const target = { role: savedRole, loadout, equipment, details: details.trim() };
      const lots = collection.inventory ?? [];
      const inventory = source
        ? removing
          ? removeModels(lots, source.id, n)
          : moveModels(lots, source.id, n, { ...target, state, datasheet: reference })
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
            <h3 className="font-bold">{role ? modelName(reference, role) : reference.name}</h3>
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
          <div className="flex min-w-0 flex-col gap-1 text-sm font-medium">
            <label htmlFor={quantityId}>Quantity</label>
            <div className="model-quantity quantity-stepper">
              <button type="button" className="hidden" aria-label="Decrease model count"
                disabled={!Number.isSafeInteger(n) || n <= 1}
                onClick={() => setQuantity(String(n - 1))}>−</button>
              <input
                id={quantityId}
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
              <button type="button" className="hidden" aria-label="Increase model count"
                disabled={!Number.isSafeInteger(n) || n >= (source?.quantity ?? Number.MAX_SAFE_INTEGER)}
                onClick={() => setQuantity(String(Math.max(1, n + 1)))}>+</button>
            </div>
          </div>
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
            <label className="model-detail-field flex flex-col gap-1 text-sm font-medium">
              <span>Model details (optional)</span>
              <input className="input-base" value={details} maxLength={180}
                placeholder="Grot backpack, bayonet, red base…"
                onChange={(e) => setDetails(e.target.value)} />
            </label>
            {(!shared || (source && !active)) && roles.length > 1 && (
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
                        setOriginFilter('');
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
            {shared && (
              <SelectField
                label="Unit origin"
                value={originFilter}
                options={[
                  { value: '', label: 'All' },
                  ...Array.from(new Map(shared.map(({ sheet }) => [
                    sheet.id, { value: sheet.id, label: sheet.name }
                  ])).values())
                ]}
                onChange={(e) => changeOrigin(e.target.value)}
              />
            )}
            <fieldset className="min-w-0 space-y-2">
              <legend className="mb-2 text-sm font-medium">
                Loadout{!shared && roles.length === 1 && role !== reference.name ? ' · ' + role : ''}
              </legend>
              {!role && roles.length > 1 && (
                <p className="text-sm text-muted">Choose a model type to see its loadouts.</p>
              )}
              {role && !visible.length && (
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
              {needsOrigin && (
                <p className="text-sm text-muted">Choose a preset below or select a unit origin for an unsorted or custom model.</p>
              )}
              {choice === 'custom' && !needsOrigin && (
                <div className="space-y-3 rounded-md border border-border-subtle p-3">
                  <label className="block text-sm">
                    <span className="custom-loadout-caption">Custom loadout</span>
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
              {visible.length > 3 && (
                <input
                  className="input-base"
                  type="search"
                  aria-label="Filter loadouts"
                  placeholder="Filter by weapon or equipment"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              )}
              {visible.length > 0 && !filtered.length && (
                <p className="text-sm text-muted">No matching loadouts.</p>
              )}
              <div className="grid gap-2 sm:grid-cols-2">
                {filtered.map((v) => {
                  const key = kitKey(v.equipment);
                  const label = v.origin && !originFilter ? v.loadout + ' – ' + v.origin.sheet.name : v.loadout;
                  return (
                    <Choice
                      key={JSON.stringify([v.origin?.sheet.id, v.origin?.role, key])}
                      group="kit"
                      label={label}
                      checked={selected === v}
                      select={() => {
                        if (v.origin && v.origin.sheet.id !== reference.id) {
                          setManual([]);
                          setCustom('');
                        }
                        setActive(v.origin);
                        setChoice(key);
                      }}
                    >
                      {label}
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
  const { sheet, origins, loading } = useSortOrigins(source);
  if (loading) return <Loader />;
  return (
    <ModelForm
      {...props}
      source={source}
      reference={source.datasheet}
      sheet={sheet}
      origins={origins}
      onClose={onClose}
      onSaved={onClose}
    />
  );
}

export default function Stock({ filter, ...props }: InventoryProps & { filter: State | 'all' }) {
  const [source, setSource] = useState<Lot>();
  const [query, setQuery] = useState('');
  const lots = (props.collection.inventory ?? []).filter(
    (l) => (filter === 'all' || filter === l.state) &&
      matchesModel(l.datasheet, l.role, l.loadout ?? '', l.equipment, query, l.details ?? '')
  );
  const groups = [...groupBy(lots, (lot) => modelName(lot.datasheet, lot.role)).entries()]
    .sort(([a], [b]) => a.localeCompare(b));
  return (
    <section
      className="grid gap-3 md:grid-cols-2"
      aria-label="Models on hand"
      data-testid="collection-inventory"
    >
      <input className="input-base col-span-full min-w-0" type="search"
        aria-label="Search models on hand" placeholder="Search models, equipment or details"
        value={query} onChange={(e) => setQuery(e.target.value)} />
      {!groups.length && <p>{query ? 'No matching models.' : 'No models in this state.'}</p>}
      {groups.map(([name, group]) => {
        const { datasheet: sheet, role } = group[0];
        const glyph = <ModelGlyph faction={sheet.factionSlug} role={role} unitName={sheet.name} size="80%" />;
        const fallback = role.trim().toLowerCase() === sheet.name.trim().toLowerCase()
          ? <UnitArt sheet={sheet} variant="cover" fallback={glyph} />
          : glyph;
        return (
          <article
            key={name}
            className="surface-card flex min-w-0 flex-col gap-3 p-4"
            data-testid={'inventory-' + (role ? name.toLowerCase().replace(/ +/g, '-') : sheet.slug)}
          >
            <div className="flex items-center gap-3">
              {role ? (
                <span className="grid size-20 shrink-0 place-items-center overflow-hidden rounded-md bg-surface-muted">
                  <ModelPortrait
                    sheet={sheet}
                    modelKey={role}
                    role={role}
                    roles={[role]}
                    fallback={
                      <PublishedReferencePortrait sheet={sheet} reference={{ role, weapons: [] }} fallback={fallback} />
                    }
                  />
                </span>
              ) : <UnitArt sheet={sheet} variant="editor" />}
              <div className="min-w-0">
                <h3 className="break-words text-lg font-bold">{name}</h3>
                <span className="font-mono text-sm text-info-fg">{plural(count(group))}</span>
              </div>
            </div>
            <div>
                {group.map((lot) => (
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
                        {lot.details && <p>{lot.details}</p>}
                        <p className="text-xs text-muted">
                          {COLLECTION_STATE_META[lot.state].label} · {lot.datasheet.name}
                        </p>
                      </div>
                    </div>
                    <Button variant="secondary" onClick={() => setSource(lot)}>
                      Sort models
                    </Button>
                  </div>
                ))}
              </div>
          </article>
        );
      })}
      {source && <SortEditor {...props} source={source} onClose={() => setSource(undefined)} />}
    </section>
  );
}
