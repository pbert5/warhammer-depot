import { useMemo } from 'react';
import type { depot } from '@depot/core';
import { inventoryOptions } from '@depot/core/utils/collection';
import { equippedModels, recoverUpgrades } from '@depot/core/utils/wargear';
import type { useLoadout } from '@/components/shared/unit-edit/use-loadout';
import InfoChip from '@/components/shared/info-chip';
import { QuantityStepper } from '@/components/ui';
import { ModelGlyph } from '@/unit-art/model-glyph';
import { collectionFit, groupKits, kitKey, unitModels } from './collection-fit';
import { compatibleLotsForSheet } from './compatible-models';
import { Kit } from './kit';
import { modelName } from './model-identity';
import { unavailable } from './roster-stock';

type Lot = depot.InventoryLot;
type Editor = ReturnType<typeof useLoadout>;
export type UnitStock = {
  collection: depot.Collection | null;
  others: depot.RosterUnit[];
  required: boolean;
  loading: boolean;
};

export function useUnitStock(stock: UnitStock | undefined, draft: depot.RosterUnit) {
  if (!stock) return;
  if (!stock.collection || stock.loading) {
    return {
      message: stock.loading ? 'Checking collection…' : unavailable,
      blocked: stock.required
    };
  }
  // Put this unit last so a repair can be applied even if another unit still
  // needs work. Never claim a model already needed elsewhere in the list.
  const fit = collectionFit(stock.collection, [...stock.others, draft], { editingId: draft.id });
  const message = fit.issues
    .filter((issue) => issue.unitId === draft.id)
    .map((issue) => issue.message)
    .join(' ');
  return {
    name: stock.collection.name,
    lots: fit.remaining,
    message,
    blocked: stock.required && !!message
  };
}

export function KitQuantity({
  lot,
  chosen,
  increase,
  decrease,
  reason
}: {
  lot: Lot;
  chosen: number;
  increase?: () => void;
  decrease?: () => void;
  reason?: string;
}) {
  const name = lot.loadout ?? 'Unsorted';
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-2 py-1.5">
      <div className="min-w-0 flex-1 basis-32 break-words text-sm">
        <div className="font-bold">{name}</div>
        <InfoChip
          title={modelName(lot.datasheet, lot.role) + ' · ' + name}
          className="min-h-10 items-center"
          tagClassName="tabular-nums"
          variant={chosen > lot.quantity ? 'warning' : 'default'}
          details={
            <div className="space-y-2">
              <Kit items={lot.equipment} faction={lot.datasheet.factionSlug} />
              <p>
                {lot.quantity} available after other units in this roster. {chosen} chosen for this
                unit.
              </p>
            </div>
          }
        >
          {lot.quantity} available · {chosen} chosen
        </InfoChip>
      </div>
      {name === 'Standard' ? (
        <span className="text-xs text-muted">Auto</span>
      ) : (
        <QuantityStepper
          value={chosen}
          min={decrease ? 0 : chosen}
          max={increase ? lot.quantity : chosen}
          onIncrease={() => increase?.()}
          onDecrease={() => decrease?.()}
          increaseLabel={'Include ' + name}
          decreaseLabel={'Exclude ' + name}
          increaseDisabledReason={reason}
        />
      )}
      {reason && <p className="basis-full text-xs text-muted">{reason}</p>}
    </div>
  );
}

export function CollectionLoadouts({
  unit,
  editor,
  stock
}: {
  unit: depot.RosterUnit;
  editor: Editor;
  stock: NonNullable<ReturnType<typeof useUnitStock>>;
}) {
  const sheet = unit.datasheet;
  const options = useMemo(() => inventoryOptions(sheet), [sheet]);
  const chosen = unitModels(unit);
  const { groups, unsorted } = groupKits(compatibleLotsForSheet(stock.lots ?? [], sheet, options));
  const counts = new Map<string, number>();
  for (const lot of chosen ?? []) {
    const key = kitKey(lot.role, lot.equipment);
    counts.set(key, lot.quantity);
    if (!groups.has(key)) groups.set(key, { ...lot, quantity: 0 });
  }
  const { plan, draft, setPicks } = editor;
  const models = draft.picks && equippedModels(plan, draft.picks);
  const roles = [...new Set(plan.models.map((model) => model.role))];

  // Swap one complete bearer kit. Recovering choices through the normal
  // editor preserves the other bearers and enforces equipment limits.
  function swap(lot: Lot, adding: boolean) {
    if (!models) return;
    const ids = lot.equipment.map(({ id }) => id);
    const matches = (weapons: string[]) =>
      JSON.stringify([...weapons].sort()) === JSON.stringify([...ids].sort());
    const candidates = models.filter((m) => m.role === lot.role && matches(m.weapons) !== adding);
    const standard = plan.models.find((m) => m.role === lot.role)!;
    const target = adding
      ? (candidates.find((m) => !draft.picks?.some((pick) => pick.bearer === m.key)) ??
        (candidates.length === 1 ? candidates[0] : undefined))
      : candidates.at(-1);
    if (!target) return;
    const picks = recoverUpgrades(
      plan,
      models.flatMap((model) => {
        const weapons = model === target ? (adding ? ids : standard.weapons) : model.weapons;
        return weapons.map((id) => ({ id, name: id, bearers: [model.key] }));
      })
    );
    return picks ? () => setPicks(picks) : undefined;
  }

  return (
    <section data-testid="collection-loadouts" className="surface-card min-w-0 p-3">
      <h3 className="break-words text-sm font-bold">
        Collection loadouts{stock.name && ' · ' + stock.name}
      </h3>
      {unsorted > 0 && (
        <p className="mt-1 text-xs text-muted">
          {unsorted} unsorted or manual. Assign a model type and equipment in Collections to count
          them.
        </p>
      )}
      {chosen && stock.lots && (
        <>
          <p className="mt-1 text-xs text-muted">
            Other units are already counted. Specialists replace standard models of the same type.
          </p>
          {roles.map((role) => (
            <div key={role} className="mt-2">
              <h4 className="border-b border-border-subtle pb-1 text-sm font-bold">
                <ModelGlyph
                  faction={sheet.factionSlug}
                  unitName={sheet.name}
                  role={role}
                  roles={roles}
                />{' '}
                {modelName(sheet, role)}
              </h4>
              <div className="divide-y divide-border-subtle">
                {[...groups]
                  .filter(([, lot]) => lot.role === role)
                  .map(([key, lot]) => {
                    const count = counts.get(key) ?? 0;
                    const specialist = lot.loadout !== 'Standard';
                    const canAdd = specialist && count < lot.quantity;
                    const increase = canAdd ? swap(lot, true) : undefined;
                    return (
                      <KitQuantity
                        key={key}
                        lot={lot}
                        chosen={count}
                        increase={increase}
                        decrease={specialist && count ? swap(lot, false) : undefined}
                        reason={
                          canAdd && !increase
                            ? 'Check the unit limit or remove another choice first.'
                            : undefined
                        }
                      />
                    );
                  })}
              </div>
            </div>
          ))}
        </>
      )}
      <p
        role="status"
        className={stock.message ? 'text-sm text-warning-fg' : 'text-xs text-success-fg'}
      >
        {stock.message ||
          (chosen ? 'This unit fits the collection.' : 'Matches one configured unit as a whole.')}
      </p>
    </section>
  );
}
