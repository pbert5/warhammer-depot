import { useMemo, useState } from 'react';
import type { depot } from '@depot/core';
import {
  addModels,
  COLLECTION_UNIT_STATES,
  getCollectionUnitState,
  inventoryOptions,
  inventoryUnitSizes
} from '@depot/core/utils/collection';
import { Button, SelectField, Sheet, QuantityStepper } from '@/components/ui';
import { useToast } from '@/contexts/toast/context';
import { COLLECTION_STATE_META } from '@/utils/collection';
import type { SelectionGroup } from '@/components/shared/selection-summary';
import { modelName } from './model-identity';

type Row = { role: string; count: string; kit: string };
type Adjust = (sheet: depot.Datasheet, cost: depot.ModelCost) => void;

function preset({ datasheet: sheet, modelCost }: SelectionGroup) {
  const option = inventoryUnitSizes(sheet).find((s) =>
    new RegExp('^' + s.size + ' models?$', 'i').test(modelCost.description.trim())
  );
  const size = option?.size ?? 0;
  const rows: Row[] = option?.rows.length
    ? option.rows.map(({ role, quantity }) => ({ role, count: String(quantity), kit: '' }))
    : [{ role: '', count: String(size || 1), kit: '' }];
  return {
    sheet,
    size,
    rows,
    roles: inventoryOptions(sheet),
    key: sheet.id + ':' + modelCost.line,
    manual: !option?.rows.length
  };
}

type Batch = ReturnType<typeof preset> & {
  group: SelectionGroup;
  perUnit: number;
  valid: boolean;
};

const whole = (n: number) => Number.isSafeInteger(n) && n > 0;
const variantsFor = (batch: Batch, role: string) =>
  batch.roles.find((r) => r.role === role)?.variants ?? [];

export default function BulkAdd({
  groups,
  increase,
  decrease,
  clear,
  collection,
  save,
  initialState,
  onSaved
}: {
  groups: SelectionGroup[];
  increase: Adjust;
  decrease: Adjust;
  clear: () => void;
  collection: depot.Collection;
  save: (next: depot.Collection) => Promise<void>;
  initialState: string | null;
  onSaved: () => void;
}) {
  const { showToast } = useToast();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState(getCollectionUnitState(initialState ?? 'built'));
  const [error, setError] = useState('');
  const [edits, setEdits] = useState<Record<string, Row[]>>({});
  const presets = useMemo(() => groups.map(preset), [groups]);
  const batches = presets.map((base, i) => {
    const rows = edits[base.key] ?? base.rows;
    const perUnit = rows.reduce((n, r) => n + Number(r.count), 0);
    const valid =
      (!base.size || perUnit === base.size) && rows.every((r) => whole(Number(r.count)));
    return { ...base, rows, perUnit, valid, group: groups[i] };
  });
  const total = batches.reduce((sum, b) => sum + b.group.count * b.perUnit, 0);
  const valid = whole(total) && batches.every((b) => b.valid);
  const submit = async () => {
    if (busy || !valid) return;
    setBusy(true);
    setError('');
    try {
      let inventory = collection.inventory ?? [];
      for (const batch of batches) {
        for (const row of batch.rows) {
          const kit = row.kit ? variantsFor(batch, row.role)[Number(row.kit)] : undefined;
          inventory = addModels(inventory, {
            datasheet: batch.sheet,
            state,
            role: row.role,
            quantity: Number(row.count) * batch.group.count,
            loadout: kit?.loadout ?? null,
            equipment: kit?.equipment ?? []
          });
        }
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
    <>
      <Button
        className="fixed bottom-4 right-4 z-40 shadow-e3 md:bottom-6"
        variant="accent"
        onClick={() => setOpen(true)}
      >
        Review models · {valid ? total : 'Check counts'}
      </Button>
      <Sheet
        open={open}
        title="Review models"
        onClose={() => {
          if (!busy) setOpen(false);
        }}
        data-testid="bulk-unit"
      >
        <form
          className="flex min-w-0 shrink-0 flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          <p className="text-sm text-muted">
            Each unit adds individual models. Split off specialists or leave equipment unsorted.
          </p>
          <SelectField
            label="Build state"
            disabled={busy}
            value={state}
            options={COLLECTION_UNIT_STATES.map((value) => ({
              value,
              label: COLLECTION_STATE_META[value].label
            }))}
            onChange={(e) => setState(getCollectionUnitState(e.target.value))}
          />
          {batches.map((batch) => (
            <UnitBatch
              key={batch.key}
              batch={batch}
              busy={busy}
              increase={increase}
              decrease={decrease}
              setRows={(rows) => setEdits({ ...edits, [batch.key]: rows })}
            />
          ))}
          {error && <p role="alert">{error}</p>}
          <div className="sticky -bottom-4 z-10 flex flex-wrap items-center justify-between gap-2 border-t border-border-subtle bg-surface-elevated py-3">
            <Button type="button" variant="ghost" disabled={busy} onClick={clear}>
              Clear selection
            </Button>
            <Button type="submit" variant="accent" disabled={busy || !valid}>
              {valid ? 'Add ' + total + (total === 1 ? ' model' : ' models') : 'Check counts'}
            </Button>
          </div>
        </form>
      </Sheet>
    </>
  );
}

function UnitBatch({
  batch,
  busy,
  increase,
  decrease,
  setRows
}: {
  batch: Batch;
  busy: boolean;
  increase: Adjust;
  decrease: Adjust;
  setRows: (rows: Row[]) => void;
}) {
  const { sheet, group, roles, rows, size, perUnit } = batch;
  const variants = (role: string) => variantsFor(batch, role);
  const names = Array.from(
    new Set([...roles.map((r) => r.role), ...rows.map((r) => r.role)].filter(Boolean))
  );
  const update = (index: number, change: Partial<Row>) =>
    setRows(rows.map((row, i) => (i === index ? { ...row, ...change } : row)));
  return (
    <fieldset
      className="flex min-w-0 flex-col gap-2 border-t border-border-subtle pt-3"
      disabled={busy}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="break-words font-bold">
          {sheet.name} · {group.modelCost.description}
        </h3>
        <QuantityStepper
          value={group.count}
          decreaseLabel={'Remove one ' + sheet.name + ' unit'}
          increaseLabel={'Add one ' + sheet.name + ' unit'}
          onDecrease={() => decrease(sheet, group.modelCost)}
          onIncrease={() => increase(sheet, group.modelCost)}
        />
      </div>
      <p aria-live="polite" className="text-sm">
        {batch.valid
          ? group.count + ' × ' + perUnit + ' = ' + group.count * perUnit + ' models'
          : size
            ? 'Counts must add up to ' + size + ' per unit.'
            : 'Enter positive whole numbers.'}
      </p>
      <h4 className="font-bold">Models per unit</h4>
      {batch.manual && (
        <p className="text-sm text-muted">
          Check model types and counts manually. No reliable breakdown is available.
        </p>
      )}
      {rows.map((row, index) => (
        <fieldset
          key={index}
          disabled={busy}
          className="grid min-w-0 grid-cols-[minmax(0,1fr)_5rem] gap-2 rounded-md border border-border-subtle p-3"
        >
          <SelectField
            id={'bulk-role-' + batch.key + index}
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
                id={'bulk-kit-' + batch.key + index}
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
    </fieldset>
  );
}
