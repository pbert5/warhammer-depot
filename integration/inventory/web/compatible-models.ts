import type { depot } from '@depot/core';
import { inventoryOptions } from '@depot/core/utils/collection';
import { modelName } from './model-identity';

const equipmentKey = (items: depot.WargearRef[]) =>
  JSON.stringify(items.map((item) => item.name.trim().toLowerCase()).sort());

// Adapt only a unique complete kit. Retain the lot ID so the draft cannot
// spend the same model twice, even after changing the target datasheet.
export function compatibleLotsForSheet(
  lots: depot.InventoryLot[],
  target: depot.DatasheetRef,
  options: ReturnType<typeof inventoryOptions>
): depot.InventoryLot[] {
  return lots.flatMap((lot) => {
    if (lot.datasheet.factionSlug !== target.factionSlug) return [];
    if (lot.datasheet.id === target.id) return [lot];
    if (!lot.role || !lot.loadout || !lot.equipment.length) return [];
    const name = modelName(lot.datasheet, lot.role);
    const roles = options.filter((o) => modelName(target, o.role) === name);
    if (roles.length !== 1) return [];
    const wanted = equipmentKey(lot.equipment);
    const kits = roles[0].variants.filter((v) => equipmentKey(v.equipment) === wanted);
    if (kits.length !== 1) return [];
    return [{ ...lot, datasheet: target, role: roles[0].role, ...kits[0] }];
  });
}
