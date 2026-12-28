import type { DamageEntry } from './damage-history';
import { namedDamageModels } from './damaged';
import type { depot } from '@depot/core';
import {
  equippedWeapons,
  getDefaultWargearSelection,
  loadoutPlan,
  parseWargearKeywords
} from '@depot/core/utils/wargear';
import { formatAbilityName } from '@depot/core/utils/abilities';
import { hitValue, rangeEffects } from '@/components/shared/wargear-table/weapon-stat-reference';

export interface AttackRow {
  name: string;
  type: 'Melee' | 'Ranged';
  attacks: string;
  baseAttacks: string;
  attackCount: number;
  keywords: string[];
  skill: string;
  strength: string;
  note: string;
  alternate: boolean;
  weaponId: string;
  weaponName: string;
  profileName?: string;
  extra: boolean;
  closeQuarters: boolean;
  range: string;
  ap: string;
  damage: string;
  blast: boolean;
  torrent: boolean;
  rapidFire: string;
  sources: Array<{ role: string; modelKeys: string[]; copies: number }>;
  choice: boolean;
}

/** Stable unit-role label used when a model key has an ordinal suffix. */
export function modelRole(key: string) {
  return key.replace(/\s+\d+$/, '').trim() || key;
}

function modelProfiles(profiles: depot.Model[], role: string) {
  const matches = profiles.filter(({ name }) => name.trim().toLowerCase() === role.toLowerCase());
  // Legacy model keys can use stats shared by every profile.
  return matches.length ? matches : profiles;
}

export function modelWounds(profiles: depot.Model[], role: string) {
  const candidates = modelProfiles(profiles, role);
  const wounds = Number(candidates[0]?.w);
  return Number.isInteger(wounds) && wounds > 0 && candidates.every(({ w }) => Number(w) === wounds)
    ? wounds
    : undefined;
}

export function modelArmourSave(profiles: depot.Model[], role: string) {
  const saves = modelProfiles(profiles, role).map(({ sv }) => sv?.trim());
  const save = saves[0];
  return save && saves.every((other) => other === save) ? save : undefined;
}

export function modelInvulnerableSave(profiles: depot.Model[], role: string) {
  const saves = modelProfiles(profiles, role).map(({ invSv, invSvDescr }) => {
    const value = invSv?.trim().match(/^([2-6])\+{0,2}\s*(\*)?$/);
    if (!value) return undefined;
    const description = invSvDescr?.trim();
    return {
      threshold: `${value[1]}+`,
      conditional: Boolean(value[2] || description),
      description
    };
  });
  const save = saves[0];
  return save && saves.every((other) =>
    other?.threshold === save.threshold &&
    other.conditional === save.conditional &&
    other.description === save.description
  ) ? save : undefined;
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
  const named = !plan.models.length ? namedDamageModels(datasheet, size) : undefined;
  const keys = plan.models.length
    ? plan.models.map((m) => m.key)
    : named ?? Array.from({ length: size }, (_, i) => 'Model ' + (i + 1));
  let weapons = unit.selectedWargear ?? [];
  const defaults = equippedWeapons(datasheet.wargear, plan, []);
  let restoredStartingWargear = false;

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
      legacy.every((old) => weapons.some((w) => old.id === w.id))
    ) {
      restoredStartingWargear = defaults.some((item) => !weapons.some((w) => w.id === item.id));
      weapons = defaults;
    }
  }

  // Only flag shortfalls when all rules were understood and no option can
  // replace the weapon. Old entries without counts can only prove absence.
  const missingRequiredWeapons = plan.unparsed.length
    ? []
    : defaults.flatMap((item) => {
        if (plan.options.some((option) => option.from.includes(item.id))) return [];
        const selected = weapons.find((w) => w.id === item.id);
        const count = selected ? selected.bearers?.length : 0;
        return count !== undefined && count < item.bearers.length
          ? [`${item.name} ×${item.bearers.length - count}`]
          : [];
      });

  const gear = [
    ...weapons,
    ...selectedWargearAbilities.map((a) => ({ name: formatAbilityName(a), bearers: a.bearers }))
  ];
  const models = keys.map((key, i) => ({
    key,
    ...(named && { legacyKey: 'Model ' + (i + 1) }),
    equipment: gear.flatMap((item) => {
      const copies = item.bearers?.filter((b) => b === key).length ?? 0;
      if (!copies && keys.length !== 1) return [];
      const count = copies || item.bearers?.length || 1;
      return [count > 1 ? `${item.name} ×${count}` : item.name];
    })
  }));
  // Keep the same glyphs for each role as casualties change.
  const roles = [...new Set(keys.map(modelRole))];
  return { unit, models, weapons, roles, restoredStartingWargear, missingRequiredWeapons };
}

export type BattleUnit = ReturnType<typeof battleLoadout> & {
  history?: DamageEntry[];
  dead: Set<string>;
  /** Remaining wounds for multi-wound models, keyed by model identity. */
  wounds?: Record<string, number>;
};

function total(quantity: number, attacks: string) {
  if (!attacks || attacks === 'N/A') return '—';
  if (/^\d+$/.test(attacks)) return String(quantity * Number(attacks));
  if (quantity === 1) return attacks;
  return `${quantity} × ${/[+-]/.test(attacks) ? '(' + attacks + ')' : attacks}`;
}

function sourceGroups(owners: string[]) {
  const groups = new Map<string, AttackRow['sources'][number]>();
  const counted = new Set<string>();
  for (const key of owners) {
    const role = modelRole(key);
    const group = groups.get(role) ?? { role, modelKeys: [], copies: 0 };
    group.copies++;
    if (!counted.has(key)) group.modelKeys.push(key);
    counted.add(key);
    groups.set(role, group);
  }
  return [...groups.values()];
}

export function attackRows({ unit, weapons, models, dead }: BattleUnit): AttackRow[] {
  const keys = new Set(models.map((m) => m.key));
  const liveKeys = new Set(models.map((m) => m.key).filter((key) => !dead.has(key)));
  const rangedChoiceAllowed = !unit.datasheet.keywords.some(({ keyword }) =>
    /^(monster|vehicle)$/i.test(keyword)
  );
  if (models.length === dead.size) return [];
  const rows: AttackRow[] = [];
  const wielders: Set<string>[] = [];
  for (const weapon of weapons) {
    const owners = weapon.bearers ?? [];
    // Repeated entries are separate copies on one miniature. Unit-wide counts
    // are exact at full strength, but do not tell us who took the weapon off.
    const assigned = owners.length > 0 && owners.every((key) => keys.has(key));
    const live = owners.filter((key) => !dead.has(key));
    const copies = assigned ? live.length : owners.length || 1;
    if (!copies) continue;
    const bearers = assigned ? new Set(live) : liveKeys;
    const sources = assigned
      ? sourceGroups(live)
      : models.length === 1
        ? [{ role: modelRole(models[0].key), modelKeys: [models[0].key], copies }]
        : [];
    for (const profile of weapon.profiles ?? []) {
      const description = (profile.description ?? '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/gi, ' ');
      const { blast, rapidFire, torrent } = rangeEffects(description);
      const keywords = parseWargearKeywords(description.replace(/\]\s*\[/g, '], ['));
      if (blast && !keywords.some((keyword) => /^\[?BLAST(?: \d+)?\]?$/i.test(keyword))) {
        keywords.push(description.match(/\bBLAST(?: \d+)?\b/i)![0]);
      }
      if (torrent && !keywords.some((keyword) => /^\[?TORRENT\]?$/i.test(keyword))) {
        keywords.push('Torrent');
      }
      if (rapidFire && !keywords.some((keyword) => /^\[?RAPID FIRE [^ ]+\]?$/i.test(keyword))) {
        keywords.push(`Rapid Fire ${rapidFire}`);
      }
      const alternate = weapon.profiles.filter((p) => p.type === profile.type).length > 1;
      const extra = /\bEXTRA ATTACKS\b/i.test(description);
      const closeQuarters = /\b(CLOSE-QUARTERS|PISTOL)\b/i.test(description);
      // A model chooses one regular melee weapon even when it carries two copies.
      const regularMelee = profile.type === 'Melee' && !extra;
      const perWeapon =
        !assigned &&
        models.length > 1 &&
        (!owners.length || dead.size > 0 || (regularMelee && copies > 1));
      const quantity = regularMelee ? (assigned ? bearers.size : 1) : copies;
      const attackCount = perWeapon ? 1 : quantity;
      const baseAttacks = profile.a?.trim() || '—';
      const notes = [];
      if (extra) notes.push('Extra Attacks');
      if (closeQuarters) notes.push('Close-quarters');
      if (perWeapon) notes.push('Per weapon · bearer unknown');
      else if (!sources.length) notes.push(`×${copies} · bearer unknown`);
      rows.push({
        weaponId: weapon.id,
        weaponName: weapon.name,
        profileName: profile.profileName,
        name: profile.name || weapon.name,
        type: profile.type,
        attacks: total(attackCount, baseAttacks),
        baseAttacks,
        attackCount,
        keywords,
        skill: hitValue(profile.bsWs, keywords),
        strength: profile.s?.trim() || '—',
        alternate,
        extra,
        closeQuarters,
        note: notes.join(' · '),
        range: profile.range?.trim() ?? '',
        ap: profile.ap?.trim() ?? '',
        damage: profile.d?.trim() ?? '',
        blast,
        torrent,
        rapidFire,
        sources,
        choice: false
      });
      wielders.push(bearers);
    }
  }

  // A model only has a choice if it carries both weapons. Unassigned weapons
  // conservatively use all surviving models as their possible bearers.
  rows.forEach((row, index) => {
    if (row.extra) return;
    row.choice = rows.some((other, i) => {
      if (other.weaponId === row.weaponId || other.extra || other.type !== row.type) return false;
      if (
        row.type === 'Ranged' &&
        (!rangedChoiceAllowed || row.closeQuarters === other.closeQuarters)
      )
        return false;
      for (const key of wielders[index]) if (wielders[i].has(key)) return true;
      return false;
    });
  });
  return rows;
}
