import { useMemo, useState } from 'react';
import type { depot } from '@depot/core';
import { modelCostsForOrdinal, unitPoints } from '@depot/core/utils/model-costs';
import { assembleModels, inventoryComposition, inventoryOptions } from '@depot/core/utils/collection';
import { Button, Loader, QuantityStepper, SelectField } from '@/components/ui';
import { useFactionsContext } from '@/contexts/factions/context';
import { COLLECTION_STATE_META } from '@/utils/collection';
import useAsync from '@/hooks/use-async';
import UnitArt from '@/unit-art/unit-art';
import { ModelGlyph } from '@/unit-art/model-glyph';
import { compatibleLotsForSheet } from './compatible-models';

type Lot = depot.InventoryLot;
type DraftUnit = { unit: depot.RosterUnit; models: Lot[] };

function BuildUnit({
  reference,
  available,
  ordinal,
  add
}: {
  reference: depot.DatasheetRef;
  available: Lot[];
  ordinal: number;
  add: (draft: DraftUnit) => void;
}) {
  const { getDatasheet } = useFactionsContext();
  const { data: sheet, loading } = useAsync(
    () => getDatasheet(reference.factionSlug, reference.id),
    [getDatasheet, reference]
  );
  const [line, setLine] = useState('');
  const [picks, setPicks] = useState(new Map<string, number>());
  const options = useMemo(() => sheet ? inventoryOptions(sheet) : [], [sheet]);
  if (loading) return <Loader />;
  if (!sheet) return <p>This datasheet is unavailable. Your model counts are saved.</p>;
  const costs = modelCostsForOrdinal(sheet.modelCosts, ordinal);
  const cost = costs.find((c) => c.line === line) ?? costs[0];
  const composition = cost ? inventoryComposition(sheet, cost) : [];
  const selected: Lot[] = [];
  const missing: string[] = [];
  const compatible = compatibleLotsForSheet(available, reference, options);
  const known = compatible.filter((l) => l.role && l.loadout && l.equipment.length);
  const knownIds = new Set(known.map((lot) => lot.id));
  const unknown = compatible
    .filter((lot) => !knownIds.has(lot.id))
    .reduce((n, lot) => n + lot.quantity, 0);
  const total = compatible.reduce((sum, lot) => sum + lot.quantity, 0);
  const sections = composition.map(({ role, quantity }) => {
    const rows = known.filter((l) => l.role === role);
    let needed = quantity;
    // Specialists displace standard models of the same role. Allocate each
    // physical lot separately, even when the same kit is in two hobby states.
    for (const lot of rows.filter((l) => l.loadout !== 'Standard')) {
      const amount = Math.min(needed, lot.quantity, picks.get(lot.id) ?? 0);
      if (amount) selected.push({ ...lot, quantity: amount });
      needed -= amount;
    }
    const free = needed;
    for (const lot of rows.filter((l) => l.loadout === 'Standard')) {
      const amount = Math.min(needed, lot.quantity);
      if (amount) selected.push({ ...lot, quantity: amount });
      needed -= amount;
    }
    if (needed) missing.push(needed + ' × ' + role);
    return (
      <div key={role}>
        <h3 className="flex justify-between gap-2 border-b border-border-subtle py-2 font-bold">
          <span>
            <ModelGlyph
              faction={sheet.factionSlug}
              unitName={sheet.name}
              role={role}
              roles={composition.map((m) => m.role)}
            />{' '}
            {role}
          </span>
          <span>
            {quantity - needed} / {quantity}
          </span>
        </h3>
        {rows.map((lot) => {
          const value = selected.find((s) => s.id === lot.id)?.quantity ?? 0;
          const set = (n: number) => setPicks(new Map(picks).set(lot.id, n));
          return (
            <div className="flex items-center justify-between gap-2 py-2" key={lot.id}>
              <div className="min-w-0 break-words text-sm font-medium">
                {lot.loadout}
                <div className="text-xs text-muted">
                  {COLLECTION_STATE_META[lot.state].label} · {lot.quantity} available
                </div>
              </div>
              {lot.loadout === 'Standard' ? (
                <span className="text-sm text-muted">Auto · {value}</span>
              ) : (
                <QuantityStepper
                  value={value}
                  max={Math.min(lot.quantity, value + free)}
                  onDecrease={() => set(value - 1)}
                  onIncrease={() => set(value + 1)}
                  increaseLabel={'Include ' + lot.loadout}
                  decreaseLabel={'Exclude ' + lot.loadout}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  });
  const unit = cost && !missing.length ? assembleModels(sheet, cost, selected) : null;
  return (
    <div className="flex flex-col gap-2" data-testid="inventory-assembly-editor">
      {cost && (
        <SelectField
          label="Unit size"
          value={cost.line}
          options={costs.map((c) => ({
            value: c.line,
            label: c.description + ' · ' + c.cost + ' pts'
          }))}
          onChange={(e) => {
            setLine(e.target.value);
            setPicks(new Map());
          }}
        />
      )}
      <p className="text-sm text-muted">{total} available for this roster</p>
      {sections}
      {unknown > 0 && (
        <p className="text-sm text-muted" data-testid="inventory-roster-guide">
          {unknown} unsorted or manual. Choose a model type and listed loadout in Collections to use
          these models.
        </p>
      )}
      <div aria-live="polite" className="text-sm text-muted">
        {!composition.length
          ? 'This composition needs manual review. Choose Bulk add by unit and Keep as configured units instead.'
          : missing.length
            ? 'Still needed · ' + missing.join(', ')
            : !unit
              ? 'These loadouts do not fit this size. Check specialist limits and equipment.'
              : 'Standard models fill the remaining spots. Check any additional datasheet rules.'}
      </div>
      <Button
        variant="accent"
        disabled={!unit}
        data-testid="inventory-assembly-add"
        onClick={() => {
          if (unit) {
            add({ unit, models: selected });
            setPicks(new Map());
          }
        }}
      >
        Add unit to draft{unit ? ' · ' + unitPoints(unit) + ' pts' : ''}
      </Button>
    </div>
  );
}

export default function AssemblyBuilder({
  lots,
  configured,
  onCreate
}: {
  lots: Lot[];
  configured: depot.RosterUnit[];
  onCreate: (units: depot.RosterUnit[]) => void;
}) {
  const [sheetId, setSheetId] = useState('');
  const [draft, setDraft] = useState<DraftUnit[]>([]);
  const sheets = useMemo(
    () =>
      [...new Map(lots.map((l) => [l.datasheet.id, l.datasheet])).values()].sort((a, b) =>
        a.name.localeCompare(b.name)
      ),
    [lots]
  );
  const ref = sheets.find((s) => s.id === sheetId) ?? sheets[0];
  const used = new Map<string, number>();
  for (const entry of draft)
    for (const lot of entry.models) used.set(lot.id, (used.get(lot.id) ?? 0) + lot.quantity);
  const available = lots
    .map((l) => ({ ...l, quantity: l.quantity - (used.get(l.id) ?? 0) }));
  const ordinals = new Map<string, number>();
  for (const u of configured) ordinals.set(u.datasheet.id, (ordinals.get(u.datasheet.id) ?? 0) + 1);
  const units = draft.map(({ unit }) => {
    const id = unit.datasheet.id;
    const ordinal = (ordinals.get(id) ?? 0) + 1;
    ordinals.set(id, ordinal);
    const price = modelCostsForOrdinal(unit.datasheet.modelCosts, ordinal).find(
      (c) => c.description === unit.modelCost.description
    );
    return { ...unit, modelCost: price ?? unit.modelCost };
  });
  const all = [...configured, ...units];
  return (
    <section className="flex flex-col gap-4" data-testid="inventory-assembly">
      <div className="surface-card flex flex-col gap-3 p-4">
        <div className="flex items-center gap-3">
          <UnitArt sheet={ref} variant="editor" />
          <div className="min-w-0 flex-1">
            <SelectField
              label="Build from models"
              value={ref.id}
              onChange={(e) => setSheetId(e.target.value)}
              options={sheets.map((s) => ({ value: s.id, label: s.name }))}
            />
          </div>
        </div>
        <BuildUnit
          key={ref.id}
          reference={ref}
          available={available}
          ordinal={(ordinals.get(ref.id) ?? 0) + 1}
          add={(entry) => setDraft([...draft, entry])}
        />
      </div>
      {all.length > 0 && (
        <div
          className="surface-card flex flex-col gap-3 p-4"
          data-testid="inventory-assembly-draft"
        >
          <h3 className="font-bold">
            Roster draft · {all.reduce((n, u) => n + unitPoints(u), 0)} pts
          </h3>
          {configured.length > 0 && (
            <p className="text-sm text-muted">
              Includes {configured.length} configured unit(s) selected below.
            </p>
          )}
          {units.map((unit, index) => (
            <div className="flex items-center gap-2" key={unit.id}>
              <UnitArt sheet={unit.datasheet} />
              <div className="min-w-0 flex-1 break-words text-sm">
                <strong>
                  {unit.datasheet.name} · {unitPoints(unit)} pts
                </strong>
                <p className="text-xs text-muted">
                  {draft[index].models
                    .map((l) => l.quantity + ' × ' + l.role + ' · ' + l.loadout)
                    .join(', ')}
                </p>
              </div>
              <Button
                variant="ghost"
                onClick={() => setDraft(draft.filter((d) => d.unit.id !== unit.id))}
              >
                Remove
              </Button>
            </div>
          ))}
          <Button data-testid="inventory-assembly-create" onClick={() => onCreate(units)}>
            Create roster
          </Button>
        </div>
      )}
    </section>
  );
}
