import type { Wargear } from '../types/depot.js';
import type { LoadoutPlan } from './loadout-plan.js';

export interface Upgrade {
  option: number;
  choice: number;
  bearer: string;
}

function subtract(weapons: string[], remove: string[]) {
  const rest = [...weapons];
  for (const id of remove) {
    const i = rest.indexOf(id);
    if (i === -1) return null;
    rest.splice(i, 1);
  }
  return rest;
}

// A replacement spends only the original equipment of this particular model.
// Rebuilding from its starting kit makes undo exact, even for paired weapons.
function remaining(plan: LoadoutPlan, picks: Upgrade[], model: LoadoutPlan['models'][number]) {
  return subtract(
    model.weapons,
    picks.filter((p) => p.bearer === model.key).flatMap((p) => plan.options[p.option].from)
  );
}

export function eligibleBearers(plan: LoadoutPlan, picks: Upgrade[], option: number) {
  const rule = plan.options[option];
  const used = picks.filter((p) => p.option === option);
  if (used.length >= rule.limit) return [];
  return plan.models
    .filter((model) => {
      if (rule.role && model.role !== rule.role) return false;
      if (!rule.repeat && used.some((p) => p.bearer === model.key)) return false;
      const kit = remaining(plan, picks, model);
      return kit && subtract(kit, rule.from);
    })
    .map((model) => model.key);
}

export function equippedModels(plan: LoadoutPlan, picks: Upgrade[]) {
  return plan.models.map((model) => ({
    ...model,
    weapons: [
      ...(remaining(plan, picks, model) ?? []),
      ...picks
        .filter((p) => p.bearer === model.key)
        .flatMap((p) => plan.options[p.option].choices[p.choice])
    ]
  }));
}

export function equippedWeapons(catalogue: Wargear[], plan: LoadoutPlan, picks: Upgrade[]) {
  const byWeapon = new Map<string, string[]>();
  for (const model of equippedModels(plan, picks)) {
    for (const id of model.weapons) {
      const bearers = byWeapon.get(id) ?? [];
      bearers.push(model.key);
      byWeapon.set(id, bearers);
    }
  }
  return catalogue.flatMap((weapon) => {
    const bearers = byWeapon.get(weapon.id);
    return bearers ? [{ ...weapon, bearers }] : [];
  });
}

// Recover options only on an exact match. Custom counts, unknown bearers and
// old selections that cannot be explained stay intact in the manual editor.
export function recoverUpgrades(plan: LoadoutPlan, saved: Wargear[]): Upgrade[] | null {
  if (!plan.models.length || !saved.length || saved.some((w) => !w.bearers?.length)) return null;
  const targets = new Map(plan.models.map((m) => [m.key, [] as string[]]));
  for (const weapon of saved) {
    for (const key of weapon.bearers ?? []) {
      const target = targets.get(key);
      if (!target) return null;
      target.push(weapon.id);
    }
  }
  const picks: Upgrade[] = [];
  for (const model of plan.models) {
    let extra = targets.get(model.key)!;
    const missing = model.weapons.filter((id) => {
      const rest = subtract(extra, [id]);
      if (!rest) return true;
      extra = rest;
      return false;
    });
    // Resolve larger bundles first so a lone item cannot steal half a pair.
    const candidates = plan.options
      .flatMap((rule, option) =>
        rule.choices.map((bundle, choice) => ({ rule, option, choice, bundle }))
      )
      .sort((a, b) => b.bundle.length - a.bundle.length || b.rule.from.length - a.rule.from.length);
    while (extra.length) {
      const match = candidates.find(
        ({ rule, option, bundle }) =>
          bundle.length &&
          subtract(extra, bundle) &&
          subtract(missing, rule.from) &&
          eligibleBearers(plan, picks, option).includes(model.key)
      );
      if (!match) return null;
      extra = subtract(extra, match.bundle)!;
      for (const id of match.rule.from) missing.splice(missing.indexOf(id), 1);
      picks.push({ option: match.option, choice: match.choice, bearer: model.key });
    }
    if (missing.length) return null;
  }
  return picks;
}

export function resizeUpgrades(before: LoadoutPlan, after: LoadoutPlan, picks: Upgrade[]) {
  const kept: Upgrade[] = [];
  for (const pick of picks) {
    const option = after.options.findIndex(
      (rule) => rule.description === before.options[pick.option].description
    );
    if (option < 0) continue;
    const candidates = eligibleBearers(after, kept, option);
    const bearer = candidates.includes(pick.bearer) ? pick.bearer : candidates[0];
    if (bearer) kept.push({ ...pick, bearer, option });
  }
  return kept;
}
