import type { depot } from '@depot/core';
import { inventoryEquipment, inventoryOptions } from '@depot/core/utils/collection';
import { equippedModels, loadoutPlan, recoverUpgrades } from '@depot/core/utils/wargear';
import { compatibleLotsForSheet } from './compatible-models';
import { modelName } from './model-identity';

type Lot = depot.InventoryLot;
type Unit = depot.RosterUnit;
type Issue = { unitId: string; message: string };

export const kitKey = (role: string, equipment: depot.WargearRef[]) =>
  JSON.stringify([role, equipment.map((item) => item.id).sort()]);

// The controls select complete kits. Identical miniatures in different hobby
// states share a counter, while the allocator still spends their lots separately.
export function groupKits(lots: Lot[]) {
  const groups = new Map<string, Lot>();
  let unsorted = 0;
  for (const lot of lots) {
    if (!lot.role || !lot.loadout || !lot.equipment.length) {
      unsorted += lot.quantity;
      continue;
    }
    const id = kitKey(lot.role, lot.equipment);
    const group = groups.get(id);
    if (group) group.quantity += lot.quantity;
    else groups.set(id, { ...lot, id });
  }
  return { groups, unsorted };
}

const selectedKit = (unit: Unit) => [
  ...unit.selectedWargear,
  ...(unit.selectedWargearAbilities ?? []).map(({ id, name, bearers }) => ({
    id: 'ability:' + id,
    name,
    bearers
  }))
];

// A roster stores one row per weapon. Reconstruct the complete kit carried by
// each bearer before grouping. Counts without assignments cannot prove a fit.
export function unitModels(unit: Unit): Lot[] | null {
  const sheet = unit.datasheet;
  const equipment = inventoryEquipment(sheet);
  const plan = loadoutPlan(
    sheet,
    unit.modelCost,
    equipment.filter((w) => w.id.startsWith('ability:'))
  );
  const picks = recoverUpgrades(plan, selectedKit(unit));
  if (!picks) return null;
  const byId = new Map(equipment.map((w) => [w.id, w]));
  const groups = new Map<string, Lot>();
  for (const model of equippedModels(plan, picks)) {
    const kit = model.weapons.map((id) => byId.get(id)!);
    const key = kitKey(model.role, kit);
    const group = groups.get(key);
    if (group) {
      group.quantity++;
      continue;
    }
    const upgrades = picks
      .filter((pick) => pick.bearer === model.key)
      .flatMap(({ option, choice }) => plan.options[option].choices[choice]);
    groups.set(key, {
      id: JSON.stringify([unit.id, key]),
      datasheet: {
        id: sheet.id,
        name: sheet.name,
        slug: sheet.slug,
        factionSlug: sheet.factionSlug
      },
      quantity: 1,
      state: 'built',
      role: model.role,
      loadout: upgrades.map((id) => byId.get(id)!.name).join(' + ') || 'Standard',
      equipment: kit
    });
  }
  return [...groups.values()];
}

// Opaque configured units can be copied as a whole. Price brackets can
// change when a second copy is added, so compare size and actual equipment.
const wholeUnitKey = (unit: Unit) =>
  JSON.stringify([
    unit.datasheet.factionSlug,
    unit.datasheet.id,
    unit.modelCost.description,
    selectedKit(unit)
      .map(({ id, bearers }) => JSON.stringify([id, [...(bearers ?? [])].sort()]))
      .sort()
  ]);

type Supply = { lot: Lot; itemId?: string; assigned: Demand[] };
type Demand = { candidates: Supply[]; unitId: string };

// Find an augmenting path. A shared model already allocated to another unit
// can be exchanged for an alternative without sacrificing that unit. Only
// allocate slots for actual demand, never expand a whole inventory quantity.
function assign(demand: Demand, seen: Set<Supply>): boolean {
  for (const source of demand.candidates) {
    if (seen.has(source)) continue;
    if (source.assigned.length < source.lot.quantity) {
      source.assigned.push(demand);
      return true;
    }
  }
  for (const source of demand.candidates) {
    if (seen.has(source)) continue;
    seen.add(source);
    const slot = source.assigned.findIndex((other) => assign(other, seen));
    if (slot >= 0) {
      source.assigned[slot] = demand;
      return true;
    }
  }
  return false;
}

export function collectionFit(
  collection: depot.Collection,
  units: Unit[],
  {
    reservedItems,
    editingId
  }: {
    reservedItems?: ReadonlyMap<string, string>;
    editingId?: string;
  } = {}
) {
  const sources: Supply[] = (collection.inventory ?? []).map((lot) => ({ lot, assigned: [] }));
  const whole = new Map<string, string[]>();
  const used = new Set<string>();
  const issues: Issue[] = [];
  for (const item of collection.items) {
    const reserved = reservedItems?.has(item.id);
    const models = unitModels(item);
    if (models) {
      for (const lot of models)
        sources.push({
          lot: { ...lot, quantity: reserved ? 0 : lot.quantity, state: item.state },
          itemId: item.id,
          assigned: []
        });
    } else if (!reserved) {
      const key = wholeUnitKey(item);
      whole.set(key, [...(whole.get(key) ?? []), item.id]);
    }
  }

  // Index once per target datasheet. Only a unique, complete equivalent kit
  // may cross a datasheet boundary. All aliases spend the same physical lot.
  const sheets = new Map<string, Map<string, Supply[]>>();
  function indexFor(sheet: depot.Datasheet) {
    const sheetKey = JSON.stringify([sheet.factionSlug, sheet.id]);
    let index = sheets.get(sheetKey);
    if (index) return index;
    index = new Map<string, Supply[]>();
    let options: ReturnType<typeof inventoryOptions> | undefined;
    for (const source of sources) {
      const { lot } = source;
      if (
        lot.datasheet.factionSlug !== sheet.factionSlug ||
        !lot.role ||
        !lot.loadout ||
        !lot.equipment.length
      )
        continue;
      const kit =
        lot.datasheet.id === sheet.id
          ? lot
          : compatibleLotsForSheet([lot], sheet, (options ??= inventoryOptions(sheet)))[0];
      if (!kit) continue;
      const key = kitKey(kit.role, kit.equipment);
      const matches = index.get(key) ?? [];
      matches.push(source);
      index.set(key, matches);
    }
    sheets.set(sheetKey, index);
    return index;
  }

  for (const unit of units) {
    const models = unitModels(unit);
    const sheet = unit.datasheet;
    if (!models) {
      const item = whole.get(wholeUnitKey(unit))?.shift();
      if (item) used.add(item);
      else
        issues.push({
          unitId: unit.id,
          message:
            sheet.name +
            ' needs a matching configured unit or a loadout with equipment assigned to each model.'
        });
      continue;
    }
    const index = indexFor(sheet);
    for (const model of models) {
      const candidates = index.get(kitKey(model.role, model.equipment)) ?? [];
      const demand = { candidates, unitId: unit.id };
      let missing = 0;
      for (let i = 0; i < model.quantity; i++) {
        if (!assign(demand, new Set())) {
          missing = model.quantity - i;
          break;
        }
      }
      if (missing)
        issues.push({
          unitId: unit.id,
          message:
            sheet.name +
            ' · Missing ' +
            missing +
            ' × ' +
            modelName(sheet, model.role) +
            ' with ' +
            model.equipment.map((item) => item.name).join(' + ') +
            '.'
        });
    }
  }
  const remaining = sources.map(({ lot, itemId, assigned }) => {
    if (itemId && assigned.length) used.add(itemId);
    // The edited unit can reuse its own models. Derive this from the final
    // matching so shared kits moved to another unit are counted correctly.
    const usedElsewhere = editingId
      ? assigned.filter((demand) => demand.unitId !== editingId).length
      : assigned.length;
    return { ...lot, quantity: lot.quantity - usedElsewhere };
  });
  return {
    valid: issues.length === 0,
    issues,
    remaining,
    availableItems: collection.items.filter((item) => !used.has(item.id))
  };
}
