import type { depot } from '@depot/core';
import { getDefaultWargearSelection } from '@depot/core/utils/wargear';
import { attackRows, battleLoadout, modelRole, type BattleUnit } from '../attacks';
import type { GuideContext } from './steps';

export function referenceSquad(sheet: depot.Datasheet): BattleUnit {
  const modelCost = sheet.modelCosts[0] ?? {
    description: '1 model', cost: '', line: '', datasheetId: sheet.id
  };
  const unit = {
    id: sheet.id, datasheet: sheet, modelCost,
    selectedWargear: getDefaultWargearSelection(sheet, modelCost)
  };
  return { ...battleLoadout(unit), dead: new Set() };
}

export function guideContext(squad: BattleUnit, key: string, roster?: depot.Roster): GuideContext {
  const { unit, models, dead } = squad;
  const sheet = unit.datasheet;
  const role = modelRole(key).toLowerCase();
  const model = sheet.models.find(entry => entry.name.toLowerCase() === role)
    ?? (sheet.models.length === 1 ? sheet.models[0] : undefined);
  const destroyed = dead.has(key);
  const wounds = destroyed ? 0 : squad.wounds?.[key] ?? (Number(model?.w) || undefined);
  const abilities = [
    ...sheet.abilities.filter(entry => entry.type.toLowerCase() !== 'wargear'),
    ...(unit.selectedWargearAbilities ?? []).filter(entry => !entry.bearers?.length || entry.bearers.includes(key))
  ];
  const ability = (name: string) => abilities.some(entry => entry.name.toLowerCase() === name.toLowerCase());
  const has = (name: string) => sheet.keywords.some(entry =>
    entry.keyword.toLowerCase() === name.toLowerCase() && (!entry.model || entry.model.toLowerCase() === role || models.length === 1)
  );
  const threshold = Number(abilities.find(entry => entry.name === 'Damaged')?.parameter || sheet.damagedW);
  const rides = roster?.transports ?? [];
  const nameOf = (id?: string) => roster?.units.find(other => other.id === id)?.datasheet.name;
  const carrier = rides.find(ride => ride.unitId === unit.id && (!ride.models || ride.models.includes(key)));
  const passengers = rides.filter(ride => ride.transportId === unit.id).map(ride => nameOf(ride.unitId) ?? 'Passenger');
  const attached = nameOf(unit.attachedToUnitId ?? roster?.units.find(other => other.attachedToUnitId === unit.id)?.id);

  // Keep each duplicate copy carried by this model. Never transfer an assigned
  // weapon from a casualty, or multiply a legacy unassigned weapon by unit size.
  const keys = new Set(models.map(entry => entry.key));
  let uncertain = false;
  const weapons = squad.weapons.flatMap(weapon => {
    if (weapon.bearers?.length && weapon.bearers.every(owner => keys.has(owner))) {
      const bearers = weapon.bearers.filter(owner => owner === key);
      return bearers.length ? [{ ...weapon, bearers }] : [];
    }
    if (models.length === 1) return [weapon];
    uncertain = true;
    return [{ ...weapon, bearers: undefined }];
  });
  const rows = destroyed ? [] : attackRows({
    ...squad, weapons, models: [{ key, equipment: [] }], dead: new Set()
  });
  const warnings = [
    !model && 'Profile uncertain. Use the printed values for this model.',
    uncertain && 'Some bearers are unknown. Only use weapons this model actually carries, one copy at a time.',
    squad.missingRequiredWeapons.length > 0 && 'Check missing kit against the datasheet before attacking.',
    squad.restoredStartingWargear && 'Using restored starting weapons for this older roster.'
  ].filter(Boolean);
  return {
    sheet, model, name: models.length > 1 ? key : sheet.name, reference: !roster, destroyed,
    alive: models.length - dead.size, starting: models.length, wounds,
    damaged: !destroyed && threshold > 0 && wounds !== undefined && wounds <= threshold,
    stompa: sheet.factionId === 'ORK' && sheet.slug === 'stompa',
    waaagh: ability('Waaagh!'), has, ability, rows, abilities, attached,
    enhancement: roster?.enhancements.find(item => item.unitId === unit.id)?.enhancement,
    passengers, transport: nameOf(carrier?.transportId), warning: warnings.join(' ')
  };
}

// The same miniature can be opened from several places. A different loadout,
// wound total or transport assignment starts a new set of decisions.
export function guideStorageKey(scope: string, unitId: string, key: string, context: GuideContext) {
  const signature = JSON.stringify([
    context.sheet.id, context.model, context.wounds, context.alive, context.starting, context.destroyed,
    context.transport, context.passengers, context.attached, context.enhancement?.id,
    context.rows.map(row => [row.weaponId, row.name, row.attackCount, row.baseAttacks, row.keywords]),
    context.abilities.map(entry => [entry.name, entry.parameter])
  ]);
  let hash = 0;
  for (let i = 0; i < signature.length; i++) hash = Math.imul(31, hash) + signature.charCodeAt(i) | 0;
  return ['guide-v1', scope, unitId, key, hash].join(':');
}
