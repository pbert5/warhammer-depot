import {
  armyCost,
  armyOptions,
  modelCount,
  regimentName,
  unitCost,
  unitOptions,
  type Army,
  type Unit
} from './army-model';

export const labels = {
  formation: 'Battle formation',
  spellLore: 'Spell lore',
  prayerLore: 'Prayer lore',
  manifestationLore: 'Manifestation lore',
  terrain: 'Faction terrain',
  trait: 'Heroic trait',
  artefact: 'Artefact of power'
};

export const groups = ({ units }: Army) =>
  [1, 2, 3, 4, 5, 0].flatMap((number) => {
    const members = units
      .filter((u) => u.regiment === number)
      .sort((a, b) => Number(b.leader) - Number(a.leader));
    return members.length
      ? [
          {
            number,
            members,
            name: regimentName(number),
            points: members.reduce((total, unit) => total + unitCost(unit), 0)
          }
        ]
      : [];
  });

export const role = (unit: Unit) =>
  unit.leader ? (unit.regiment === 1 ? 'General' : 'Leader') : unit.hero ? 'Hero' : '';

export function suggestions(army: Army) {
  const hints = [];
  if (!army.units.some((unit) => unit.regiment === 1 && unit.leader))
    hints.push('Choose a hero to lead the general’s regiment.');
  for (const { number, members, name } of groups(army)) {
    if (!number) continue;
    if (number > 1 && !members.some((u) => u.leader)) hints.push(name + ' needs a leader.');
    const limit = number === 1 ? 4 : 3;
    if (members.filter((u) => !u.leader).length > limit)
      hints.push(name + ' exceeds the limit of ' + limit + ' units beside its leader.');
  }
  const names = new Set<string>();
  for (const u of army.units.filter((u) => u.unique)) {
    const name = u.name.toLowerCase();
    if (names.has(name)) continue;
    names.add(name);
    if (army.units.filter((v) => v.name.toLowerCase() === name).length > 1)
      hints.push(u.name + ' is marked Unique and appears more than once.');
  }
  if (army.units.some((u) => u.legends)) hints.push('Check that your battlepack allows Legends.');
  return hints;
}

export function rosterText(army: Army) {
  const lines = [army.name, army.faction + ' · ' + armyCost(army) + '/' + army.limit + ' pts'];
  for (const key of armyOptions) {
    if (army[key])
      lines.push(
        labels[key] +
          ' · ' +
          army[key] +
          (army.costs?.[key] ? ' (' + army.costs[key] + ' pts)' : '')
      );
  }
  for (const { name, members, points } of groups(army)) {
    lines.push('', name + ' · ' + points + ' pts');
    for (const unit of members) {
      lines.push(
        [
          modelCount(unit) + ' × ' + unit.name,
          unitCost(unit) + ' pts',
          role(unit),
          unit.reinforced && 'Reinforced',
          unit.legends && 'Legends'
        ]
          .filter(Boolean)
          .join(' · ')
      );
      for (const key of unitOptions) {
        if (unit[key]) lines.push('  ' + labels[key] + ' · ' + unit[key]);
      }
      if (unit.notes) lines.push('  ' + unit.notes);
    }
  }
  if (army.notes) lines.push('', army.notes);
  return lines.join('\n') + '\n';
}
