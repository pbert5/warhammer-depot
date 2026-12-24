import { useMemo, useState } from 'react';
import type { depot } from '@depot/core';
import {
  addModels,
  COLLECTION_UNIT_STATES,
  getCollectionUnitState,
  inventoryOptions,
  inventoryUnitSizes
} from '@depot/core/utils/collection';
import { Button, SelectField, Sheet } from '@/components/ui';
import { useToast } from '@/contexts/toast/context';
import { COLLECTION_STATE_META } from '@/utils/collection';
import LegendsToggle from './legends-toggle';
import { modelName, modelQuery } from './model-identity';

type Props = {
  collection: depot.Collection;
  save: (next: depot.Collection) => Promise<void>;
  initialState: string | null;
  onSaved: () => void;
};
type Row = { role: string; count: string; kit: string };

export default function BulkAdd({
  sheets,
  query,
  ...props
}: Props & {
  sheets: depot.Datasheet[];
  query: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [sheet, setSheet] = useState<depot.Datasheet>();
  const [busy, setBusy] = useState(false);
  const close = () => {
    if (busy) return;
    setOpen(false);
    setSheet(undefined);
  };
  const unitMatches = (s: depot.Datasheet, term: string) =>
    s.name
      .toLowerCase()
      .includes(s.factionSlug === 'orks' ? modelQuery(term) : term.trim().toLowerCase());
  const matches = sheets.filter((s) => unitMatches(s, search));
  return (
    <>
      <Button
        variant="secondary"
        onClick={() => {
          setSearch(sheets.some((s) => unitMatches(s, query)) ? query : '');
          setOpen(true);
        }}
      >
        Bulk add by unit
      </Button>
      <Sheet open={open} title="Bulk add by unit" onClose={close} data-testid="bulk-unit">
        {sheet ? (
          <UnitBatch
            {...props}
            sheet={sheet}
            busy={busy}
            setBusy={setBusy}
            back={() => setSheet(undefined)}
          />
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-muted">
              Choose a unit to add its individual models to your collection.
            </p>
            <LegendsToggle />
            <input
              type="search"
              aria-label="Search units"
              placeholder="Search units"
              className="input-base"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {!matches.length && <p>No matching units.</p>}
            {matches.map((s) => (
              <Button variant="secondary" key={s.id} onClick={() => setSheet(s)}>
                {s.name}
                {s.isLegends && ' · Legends'}
              </Button>
            ))}
          </div>
        )}
      </Sheet>
    </>
  );
}

function UnitBatch({
  sheet,
  collection,
  save,
  onSaved,
  initialState,
  busy,
  setBusy,
  back
}: Props & {
  sheet: depot.Datasheet;
  busy: boolean;
  setBusy: (value: boolean) => void;
  back: () => void;
}) {
  const { showToast } = useToast();
  const sizes = useMemo(() => inventoryUnitSizes(sheet), [sheet]);
  const roles = useMemo(() => inventoryOptions(sheet), [sheet]);
  const [size, setSize] = useState(sizes[0]?.size ?? 0);
  const [units, setUnits] = useState('1');
  const [state, setState] = useState(getCollectionUnitState(initialState ?? 'built'));
  const [error, setError] = useState('');
  const defaults = (n: number): Row[] => {
    const mix = sizes.find((option) => option.size === n)?.rows;
    if (!mix?.length) return [{ role: '', count: String(n || 1), kit: '' }];
    return mix.map(({ role, quantity }) => ({ role, count: String(quantity), kit: '' }));
  };
  const [rows, setRows] = useState(() => defaults(size));
  const names = Array.from(
    new Set([...roles.map((r) => r.role), ...rows.map((r) => r.role)].filter(Boolean))
  );
  const variants = (role: string) => roles.find((r) => r.role === role)?.variants ?? [];
  const update = (index: number, change: Partial<Row>) =>
    setRows(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));
  const perUnit = rows.reduce((sum, row) => sum + Number(row.count), 0);
  const total = Number(units) * perUnit;
  const whole = (n: number) => Number.isSafeInteger(n) && n > 0;
  const valid =
    whole(Number(units)) &&
    whole(total) &&
    (!size || perUnit === size) &&
    rows.every((row) => whole(Number(row.count)));
  const submit = async () => {
    if (busy || !valid) return;
    setBusy(true);
    setError('');
    try {
      let inventory = collection.inventory ?? [];
      for (const row of rows) {
        const kit = row.kit ? variants(row.role)[Number(row.kit)] : undefined;
        inventory = addModels(inventory, {
          datasheet: sheet,
          state,
          role: row.role,
          quantity: Number(row.count) * Number(units),
          loadout: kit?.loadout ?? null,
          equipment: kit?.equipment ?? []
        });
      }
      await save({ ...collection, inventory });
      showToast({
        type: 'success',
        title: 'Added ' + total + (total === 1 ? ' model' : ' models')
      });
      onSaved();
    } catch {
      setError('Could not add the models. Check your counts and try again.');
      setBusy(false);
    }
  };
  return (
    <form
      className="flex min-w-0 shrink-0 flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="break-words text-lg font-bold">{sheet.name}</h3>
        <Button type="button" variant="ghost" disabled={busy} onClick={back}>
          Change unit
        </Button>
      </div>
      <fieldset className="grid min-w-0 grid-cols-2 gap-3" disabled={busy}>
        {sizes.length > 0 && (
          <SelectField
            label="Unit size"
            value={String(size)}
            options={sizes.map((s) => ({
              value: String(s.size),
              label: s.size + (s.size === 1 ? ' model' : ' models')
            }))}
            onChange={(e) => {
              const n = Number(e.target.value);
              setSize(n);
              setRows(defaults(n));
            }}
          />
        )}
        <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
          Number of units
          <input
            className="input-base"
            type="number"
            required
            min="1"
            step="1"
            value={units}
            onChange={(e) => setUnits(e.target.value)}
          />
        </label>
        <div className="col-span-full">
          <SelectField
            label="Build state"
            value={state}
            options={COLLECTION_UNIT_STATES.map((value) => ({
              value,
              label: COLLECTION_STATE_META[value].label
            }))}
            onChange={(e) => setState(getCollectionUnitState(e.target.value))}
          />
        </div>
      </fieldset>
      <h4 className="font-bold">Models per unit</h4>
      <p className="text-sm text-muted">
        {!sizes.find((s) => s.size === size)?.rows.length
          ? 'Check the counts and model types manually. No reliable breakdown is available.'
          : 'Adjust each group or split off a specialist. Leave equipment unsorted if unsure.'}
      </p>
      {rows.map((row, index) => (
        <fieldset
          key={index}
          disabled={busy}
          className="grid min-w-0 grid-cols-[minmax(0,1fr)_5rem] gap-2 rounded-md border border-border-subtle p-3"
        >
          <SelectField
            id={'bulk-role-' + index}
            label="Model type"
            value={row.role}
            options={[
              { value: '', label: 'Unsorted' },
              ...names.map((role) => ({ value: role, label: modelName(sheet, role) }))
            ]}
            onChange={(e) => update(index, { role: e.target.value, kit: '' })}
          />
          <label className="flex min-w-0 flex-col gap-1 text-sm font-medium">
            Count
            <input
              type="number"
              required
              min="1"
              step="1"
              className="input-base"
              value={row.count}
              onChange={(e) => update(index, { count: e.target.value })}
            />
          </label>
          <div className="col-span-full min-w-0">
            {variants(row.role).length > 0 && (
              <SelectField
                id={'bulk-kit-' + index}
                label="Loadout"
                value={row.kit}
                options={[
                  { value: '', label: 'Unsorted' },
                  ...variants(row.role).map((v, i) => ({
                    value: String(i),
                    label:
                      v.loadout === 'Standard'
                        ? 'Standard · ' + v.equipment.map((w) => w.name).join(' + ')
                        : v.loadout
                  }))
                ]}
                onChange={(e) => update(index, { kit: e.target.value })}
              />
            )}
          </div>
          <div className="col-span-full flex flex-wrap gap-2">
            {Number(row.count) > 1 && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  const next = rows.slice();
                  next.splice(
                    index,
                    1,
                    { ...row, count: String(Number(row.count) - 1) },
                    { ...row, count: '1', kit: '' }
                  );
                  setRows(next);
                }}
              >
                Split one
              </Button>
            )}
            {rows.length > 1 && (
              <Button
                type="button"
                variant="ghost"
                onClick={() => setRows(rows.filter((_, i) => i !== index))}
              >
                Remove group
              </Button>
            )}
          </div>
        </fieldset>
      ))}
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        onClick={() => setRows([...rows, { role: '', count: '1', kit: '' }])}
      >
        Add model group
      </Button>
      {error && <p role="alert">{error}</p>}
      <div className="sticky -bottom-4 z-10 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-surface-elevated py-3">
        <span aria-live="polite" className="text-sm">
          {size && perUnit !== size
            ? 'Counts must add up to ' + size + ' per unit.'
            : valid
              ? units + ' × ' + perUnit + ' = ' + total + ' models'
              : 'Enter positive whole numbers.'}
        </span>
        <Button type="submit" variant="accent" disabled={busy || !valid}>
          Add models
        </Button>
      </div>
    </form>
  );
}
