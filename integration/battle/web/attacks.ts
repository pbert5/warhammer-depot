import type { depot } from '@depot/core';
import {
  equippedWeapons,
  getDefaultWargearSelection,
  loadoutPlan
} from '@depot/core/utils/wargear';
import { formatAbilityName } from '@depot/core/utils/abilities';

export interface AttackRow {
  name: string;
  type: 'Melee' | 'Ranged';
  attacks: string;
  skill: string;
  note: string;
  alternate: boolean;
  extra: boolean;
  closeQuarters: boolean;
}

// Some brackets name the models (e.g. "3 Wolf Guard Headtakers, 3 Hunting Wolves").
function bracketSize(description: string) {
  const parts = description.split(',').map((s) => s.trim().match(/^(\d+)\s+\D/));
  const size = parts.reduce((total, match) => total + Number(match?.[1]), 0);
  return size > 0 && size <= 500 ? size : 0;
}

export function battleLoadout(unit: depot.RosterUnit) {
  const { datasheet, modelCost, selectedWargearAbilities = [] } = unit;
  const size = bracketSize(modelCost.description ?? '');
  const plan = loadoutPlan(datasheet, { ...modelCost, description: size + ' models' });
  const keys = plan.models.length
    ? plan.models.map((m) => m.key)
    : Array.from({ length: size }, (_, i) => 'Model ' + (i + 1));
  let weapons = unit.selectedWargear ?? [];

  // Match the editor's exact legacy defaults. A custom or empty selection stays manual.
  if (
    plan.models.length &&
    weapons.length &&
    !selectedWargearAbilities.length &&
    weapons.every((w) => !w.bearers)
  ) {
    const legacy = getDefaultWargearSelection(datasheet);
    if (
      legacy.length === weapons.length &&
      weapons.every((w) => legacy.some((old) => old.id === w.id))
    ) {
      weapons = equippedWeapons(datasheet.wargear, plan, []);
    }
  }

  const gear = [
    ...weapons,
    ...selectedWargearAbilities.map((a) => ({ name: formatAbilityName(a), bearers: a.bearers }))
  ];
  const models = keys.map((key) => ({
    key,
    equipment: gear.flatMap((item) => {
      const copies = item.bearers?.filter((b) => b === key).length ?? 0;
      if (!copies && keys.length !== 1) return [];
      const count = copies || item.bearers?.length || 1;
      return [count > 1 ? `${item.name} ×${count}` : item.name];
    })
  }));
  return { unit, models, weapons };
}

export type BattleUnit = ReturnType<typeof battleLoadout> & { dead: Set<string> };

function total(quantity: number, attacks: string) {
  if (!attacks || attacks === 'N/A') return '—';
  if (/^\d+$/.test(attacks)) return String(quantity * Number(attacks));
  if (quantity === 1) return attacks;
  return `${quantity} × ${/[+-]/.test(attacks) ? '(' + attacks + ')' : attacks}`;
}

export function attackRows({ weapons, models, dead }: BattleUnit): AttackRow[] {
  const keys = new Set(models.map((m) => m.key));
  if (models.length === dead.size) return [];
  const rows: AttackRow[] = [];
  for (const weapon of weapons) {
    const owners = weapon.bearers ?? [];
    // Repeated entries are separate copies on one miniature. Unit-wide counts
    // are exact at full strength, but do not tell us who took the weapon off.
    const assigned = owners.length > 0 && owners.every((key) => keys.has(key));
    const live = owners.filter((key) => !dead.has(key));
    const copies = assigned ? live.length : owners.length || 1;
    if (!copies) continue;
    for (const profile of weapon.profiles ?? []) {
      const skill = profile.bsWs?.trim();
      const torrent = /\bTORRENT\b/i.test(profile.description);
      const alternate = weapon.profiles.filter((p) => p.type === profile.type).length > 1;
      const extra = /\bEXTRA ATTACKS\b/i.test(profile.description);
      const closeQuarters = /\b(CLOSE-QUARTERS|PISTOL)\b/i.test(profile.description);
      // A model chooses one regular melee weapon even when it carries two copies.
      const regularMelee = profile.type === 'Melee' && !extra;
      const perWeapon =
        !assigned &&
        models.length > 1 &&
        (!owners.length || dead.size > 0 || (regularMelee && copies > 1));
      const quantity = regularMelee ? (assigned ? new Set(live).size : 1) : copies;
      const notes = [];
      if (extra) notes.push('Extra Attacks');
      if (closeQuarters) notes.push('Close-quarters');
      if (perWeapon) notes.push('Per weapon · bearer unknown');
      rows.push({
        name: profile.name || weapon.name,
        type: profile.type,
        attacks: total(perWeapon ? 1 : quantity, profile.a?.trim()),
        skill: torrent ? 'Auto' : /^\d+$/.test(skill) ? skill + '+' : skill || '—',
        alternate,
        extra,
        closeQuarters,
        note: notes.join(' · ')
      });
    }
  }
  return rows;
}
