import type { Datasheet, InventoryLot, ModelCost, RosterUnit, WargearRef } from '../types/depot.js';
import { formatAbilityName, getWargearAbilities } from './abilities.js';
import { createId } from './id.js';
import {
  equippedModels,
  equippedWeapons,
  eligibleBearers,
  recoverUpgrades,
  type Upgrade
} from './loadout.js';
import { composition, loadoutPlan, type LoadoutPlan } from './loadout-plan.js';
import { selectableModelCosts } from './model-costs.js';
import { slugify } from './slug.js';

export interface InventoryVariant {
  loadout: string;
  equipment: WargearRef[];
}
export interface InventoryRoleOptions {
  role: string;
  variants: InventoryVariant[];
}

// Use the same namespaced ids as the guided unit editor. Identical profiles
// on different weapons and repeated copies on one bearer must stay distinct.
function abilities(sheet: Datasheet) {
  return getWargearAbilities(sheet.abilities).map((ability) => {
    const name = formatAbilityName(ability);
    const id = ability.id || slugify(name);
    return { id: 'ability:' + id, name, ability: { ...ability, id } };
  });
}

export function inventoryEquipment(sheet: Datasheet): WargearRef[] {
  return [...sheet.wargear, ...abilities(sheet)].map(({ id, name }) => ({ id, name }));
}

function planFor(sheet: Datasheet, cost: ModelCost) {
  const row = selectableModelCosts(sheet.modelCosts).find(
    (c) => c.line === cost.line && c.description === cost.description && c.cost === cost.cost
  );
  return row ? loadoutPlan(sheet, row, abilities(sheet)) : null;
}

export function inventoryOptions(sheet: Datasheet): InventoryRoleOptions[] {
  const gear = abilities(sheet);
  const names = new Map([...sheet.wargear, ...gear].map((w) => [w.id, w.name]));
  const roles = new Map<string, Map<string, InventoryVariant>>();
  const sizes = new Map(selectableModelCosts(sheet.modelCosts).map((c) => [c.description, c]));
  for (const cost of sizes.values()) {
    const plan = loadoutPlan(sheet, cost, gear);
    // Each kit describes one physical miniature. Unit-wide limits are checked
    // again after the actual number of models and bearers are known.
    for (const model of new Map(plan.models.map((m) => [m.role, m])).values()) {
      const variants = roles.get(model.role) ?? new Map<string, InventoryVariant>();
      roles.set(model.role, variants);
      const single: LoadoutPlan = { ...plan, models: [model] };
      // Breadth first keeps simple choices available even for unusually large
      // option sets. The editor also accepts a manual description.
      const queue: Upgrade[][] = [[]];
      const visited = new Set<string>();
      for (const picks of queue) {
        const ids = equippedModels(single, picks)[0].weapons;
        const key = JSON.stringify([...ids].sort());
        if (visited.has(key)) continue;
        visited.add(key);
        if (!variants.has(key)) {
          const loadout =
            picks
              .flatMap((p) => plan.options[p.option].choices[p.choice])
              .map((id) => names.get(id))
              .join(' + ') || 'Standard';
          const equipment = ids.map((id) => ({ id, name: names.get(id)! }));
          variants.set(key, { loadout, equipment });
        }
        for (
          let option = picks.at(-1)?.option ?? 0;
          option < plan.options.length && queue.length < 256;
          option++
        ) {
          if (!eligibleBearers(single, picks, option).length) continue;
          plan.options[option].choices.forEach((_, choice) =>
            queue.push([...picks, { option, choice, bearer: model.key }])
          );
        }
      }
    }
  }
  if (!roles.size) {
    for (const model of sheet.models) if (model.name) roles.set(model.name, new Map());
    if (!roles.size) roles.set(sheet.name, new Map());
  }
  return [...roles].map(([role, variants]) => ({ role, variants: [...variants.values()] }));
}

export function inventoryComposition(sheet: Datasheet, cost: ModelCost) {
  const counts = new Map<string, number>();
  for (const model of planFor(sheet, cost)?.models ?? [])
    counts.set(model.role, (counts.get(model.role) ?? 0) + 1);
  return [...counts].map(([role, quantity]) => ({ role, quantity }));
}

export function assembleModels(
  sheet: Datasheet,
  cost: ModelCost,
  selected: InventoryLot[]
): RosterUnit | null {
  const plan = planFor(sheet, cost);
  if (!plan?.models.length) return null;
  const slots = [...plan.models];
  const saved: WargearRef[] = [];
  for (const lot of selected) {
    if (
      lot.datasheet.id !== sheet.id ||
      !lot.loadout ||
      !lot.equipment.length ||
      !Number.isSafeInteger(lot.quantity) ||
      lot.quantity < 1 ||
      lot.quantity > slots.length
    )
      return null;
    for (let i = 0; i < lot.quantity; i++) {
      const index = slots.findIndex((m) => m.role === lot.role);
      if (index < 0) return null;
      const [model] = slots.splice(index, 1);
      for (const item of lot.equipment) saved.push({ ...item, bearers: [model.key] });
    }
  }
  if (slots.length) return null;
  const picks = recoverUpgrades(plan, saved);
  if (!picks) return null;
  return {
    id: createId(),
    datasheet: sheet,
    datasheetSlug: sheet.slug,
    modelCost: cost,
    selectedWargear: equippedWeapons(sheet.wargear, plan, picks),
    selectedWargearAbilities: equippedWeapons(abilities(sheet), plan, picks).map(
      ({ ability, bearers }) => ({ ...ability, bearers })
    )
  };
}

// A physical unit can have a known mix even when its weapon rules cannot be parsed.
export function inventoryUnitSizes(sheet: Datasheet) {
  const sizes = new Set<number>();
  for (const cost of selectableModelCosts(sheet.modelCosts)) {
    const size = Number(cost.description.trim().match(/^(\d+) models?$/i)?.[1]);
    if (size > 0 && size <= 500) sizes.add(size);
  }
  return [...sizes]
    .sort((a, b) => a - b)
    .map((size) => ({
      size,
      rows: composition(sheet, size).map(({ role, count }) => ({ role, quantity: count }))
    }));
}
