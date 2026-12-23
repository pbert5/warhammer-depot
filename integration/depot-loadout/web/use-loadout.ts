import { useMemo, useState } from 'react';
import type { depot } from '@depot/core';
import {
  equippedWeapons,
  getDefaultWargearSelection,
  loadoutPlan,
  recoverUpgrades,
  resizeUpgrades,
  type Upgrade
} from '@depot/core/utils/wargear';

import {
  formatAbilityName,
  getWargearAbilities,
  normalizeSelectedWargearAbilities
} from '@depot/core/utils/abilities';
import { slugify } from '@depot/core/utils/slug';
import { wargearPrice } from '@depot/core/utils/model-costs';

// The catalogue keeps weapon profiles and non-weapon equipment in separate
// arrays. Both can be choices in the same option (e.g. a force field or gun).
function abilityEntry(ability: depot.Ability) {
  const name = formatAbilityName(ability);
  const id = ability.id || slugify(name);
  return { id: 'ability:' + id, name, bearers: ability.bearers, ability: { ...ability, id } };
}
type Equipment = depot.Wargear | ReturnType<typeof abilityEntry>;

type Draft = { cost: depot.ModelCost } & (
  { picks: Upgrade[]; manual?: never } | { picks?: never; manual: Equipment[] }
);

export function useLoadout(unit: depot.RosterUnit) {
  const sheet = unit.datasheet;
  const equipment = useMemo(() => getWargearAbilities(sheet.abilities).map(abilityEntry), [sheet]);
  const catalogue: Equipment[] = [...sheet.wargear, ...equipment];
  const [draft, setDraft] = useState<Draft>(() => {
    const cost = unit.modelCost;
    const plan = loadoutPlan(sheet, cost, equipment);
    const saved = [
      ...(unit.selectedWargear ?? []),
      ...normalizeSelectedWargearAbilities(unit.selectedWargearAbilities, sheet.abilities).map(
        abilityEntry
      )
    ];
    const picks = recoverUpgrades(plan, saved);
    if (picks) return { cost, picks };
    // An untouched pre-counter unit contains only the ids found in the first
    // loadout clause. Upgrade that exact default, leaving custom sets alone.
    const old = getDefaultWargearSelection(sheet);
    if (
      plan.models.length &&
      saved.length &&
      saved.length === old.length &&
      saved.every((w) => !w.bearers && old.some((o) => o.id === w.id))
    )
      return { cost, picks: [] };
    return { cost, manual: saved };
  });
  const [undo, setUndo] = useState<{ draft: Draft; message: string }>();
  const plan = useMemo(
    () => loadoutPlan(sheet, draft.cost, equipment),
    [sheet, draft.cost, equipment]
  );
  const selected = draft.manual ?? equippedWeapons(catalogue, plan, draft.picks);
  const change = (next: Draft, message?: string) => {
    setUndo(message ? { draft, message } : undefined);
    setDraft(next);
  };
  const resize = (cost: depot.ModelCost) => {
    if (draft.manual) {
      change(
        { cost, manual: selected },
        'Manual quantities kept. Check them against the new size.'
      );
      return;
    }
    const next = loadoutPlan(sheet, cost, equipment);
    if (!next.models.length) {
      change({ cost, manual: selected }, 'Check the equipment for this size manually.');
      return;
    }
    const picks = resizeUpgrades(plan, next, draft.picks);
    const lost = draft.picks.length - picks.length;
    const moved = picks.some((p, i) => p.bearer !== draft.picks[i].bearer);
    change(
      { cost, picks },
      lost
        ? `Removed ${lost} upgrade${lost === 1 ? '' : 's'} to fit this size.`
        : moved
          ? 'Reassigned equipment to fit this size.'
          : undefined
    );
  };
  const reset = () => {
    const cost = draft.cost;
    change(
      plan.models.length
        ? { cost, picks: [] }
        : { cost, manual: getDefaultWargearSelection(sheet) },
      'Starting weapons restored.'
    );
  };
  const setManual = (weapon: Equipment, count: number) => {
    const others = selected.filter((w) => w.id !== weapon.id);
    const bearers = Array.from({ length: count }, () => 'Unit');
    change({ cost: draft.cost, manual: count ? [...others, { ...weapon, bearers }] : others });
  };
  return {
    faction: sheet.factionSlug,
    unitName: sheet.name,
    plan,
    selected,
    weapons: selected.flatMap((item) => ('ability' in item ? [] : [item])),
    abilities: selected.flatMap((item) =>
      'ability' in item ? [{ ...item.ability, bearers: item.bearers }] : []
    ),
    price: (name: string) => wargearPrice(sheet.modelCosts, name),
    equipment,
    draft,
    resize,
    reset,
    setManual,
    catalogue,
    setPicks: (picks: Upgrade[]) => change({ cost: draft.cost, picks }),
    manualMode: () =>
      change({ cost: draft.cost, manual: selected }, 'Manual counts are unchecked.'),
    undo: undo && { message: undo.message, restore: () => change(undo.draft) }
  };
}
