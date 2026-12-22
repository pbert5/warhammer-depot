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

type Draft = { cost: depot.ModelCost } & (
  { picks: Upgrade[]; manual?: never } | { picks?: never; manual: depot.Wargear[] }
);

export function useLoadout(unit: depot.RosterUnit) {
  const sheet = unit.datasheet;
  const [draft, setDraft] = useState<Draft>(() => {
    const cost = unit.modelCost;
    const plan = loadoutPlan(sheet, cost);
    const saved = unit.selectedWargear ?? [];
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
  const plan = useMemo(() => loadoutPlan(sheet, draft.cost), [sheet, draft.cost]);
  const selected = draft.manual ?? equippedWeapons(sheet.wargear, plan, draft.picks);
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
    const next = loadoutPlan(sheet, cost);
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
  const setManual = (weapon: depot.Wargear, count: number) => {
    const others = selected.filter((w) => w.id !== weapon.id);
    const bearers = Array.from({ length: count }, () => 'Unit');
    change({ cost: draft.cost, manual: count ? [...others, { ...weapon, bearers }] : others });
  };
  return {
    plan,
    selected,
    draft,
    resize,
    reset,
    setManual,
    catalogue: sheet.wargear,
    setPicks: (picks: Upgrade[]) => change({ cost: draft.cost, picks }),
    manualMode: () =>
      change({ cost: draft.cost, manual: selected }, 'Manual counts are unchecked.'),
    undo: undo && { message: undo.message, restore: () => change(undo.draft) }
  };
}
