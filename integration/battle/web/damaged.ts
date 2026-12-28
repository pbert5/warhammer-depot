import type { depot } from '@depot/core';
import { composition } from '@depot/core/utils/wargear';
import type { BattleUnit } from './attacks';

/** Some older datasheets have a wound bracket with an unrelated effect. */
export function damagedHitRule(sheet: depot.Datasheet, abilities = sheet.abilities) {
  const parameter = abilities?.find(entry => /^Damaged$/i.test(entry.name))?.parameter?.trim();
  if (parameter && /^[1-9]\d*$/.test(parameter)) {
    return { threshold: Number(parameter), source: '40K 11th edition · Core Rules 24.39', trigger: undefined };
  }

  const match = sheet.damagedW?.trim().match(/^(?:1\s*[-‑–—]\s*)?([1-9]\d*)$/);
  if (!match) return;
  const text = sheet.damagedDescription?.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
  const trigger = text?.match(/^While this unit[’']s (.+?) model has .*each time this unit makes an attack, subtract 1 from the Hit roll\./i)?.[1];
  if (text && !trigger && !/each time (?:this model|it) makes an attack, subtract 1 from the Hit roll\./i.test(text)) return;
  if (!text && !/^\d+$/.test(sheet.damagedW.trim())) return;
  return { threshold: Number(match[1]), source: `${sheet.name} datasheet · Damaged ${sheet.damagedW}`, trigger };
}

// A unit-wide rule can name one model even when the loadout parser cannot
// assign its weapons. Only use a composition with unambiguous profile names.
export function namedDamageModels(sheet: depot.Datasheet, size: number) {
  const trigger = damagedHitRule(sheet)?.trigger;
  if (!trigger) return;
  const keys: string[] = [];
  for (const { role, count } of composition(sheet, size)) {
    const profiles = sheet.models.filter(({ name }) =>
      [name.toLowerCase(), name.toLowerCase() + 's'].includes(role.toLowerCase()));
    if (profiles.length !== 1) return;
    for (let i = 1; i <= count; i++) keys.push(`${profiles[0].name} ${i}`);
  }
  if (keys.length === size && keys.some(key => key.toLowerCase() === trigger.toLowerCase() + ' 1')) return keys;
}

/** A named model can trigger a penalty for the entire unit. Otherwise check the actual bearer. */
export function damageForBearer(squad: BattleUnit, key: string, rule: ReturnType<typeof damagedHitRule>) {
  if (!rule) return;
  const modelKey = rule.trigger
    ? squad.models.find(model => model.key.toLowerCase() === rule.trigger?.toLowerCase() + ' 1')?.key
    : key;
  if (!modelKey || squad.dead.has(modelKey)) return;
  const wounds = squad.wounds?.[modelKey];
  if (wounds !== undefined && wounds > 0 && wounds <= rule.threshold) return { ...rule, modelKey, wounds };
}

type DamageContext = {
  sheet: depot.Datasheet;
  abilities: depot.Ability[];
  model?: depot.Model;
  damaged: boolean;
};

// In the guide the player may record further wounds without editing the roster.
// Only the named model can change a unit-wide penalty during its walkthrough.
export function guideDamageThreshold(ctx: DamageContext) {
  const rule = damagedHitRule(ctx.sheet, ctx.abilities);
  if (rule?.trigger && rule.trigger.toLowerCase() !== ctx.model?.name?.toLowerCase()) return;
  return rule?.threshold;
}

export function guideDamaged(ctx: DamageContext, wounds?: number) {
  const threshold = guideDamageThreshold(ctx);
  return threshold === undefined ? ctx.damaged : wounds !== undefined && wounds > 0 && wounds <= threshold;
}
