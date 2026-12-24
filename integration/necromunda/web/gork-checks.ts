import { eligibleOwners } from './gork-recruit';
import type { Fighter, Gang } from './gang-model';

/** Advisory roster checks from Gorkamorkamunda 26, pp. 6 and 18.
 *
 * These checks deliberately return prose instead of rejecting a save. The editor is
 * also used for unfinished rosters, post-battle casualties, and custom fighters.
 */
export function gorkChecks(gang: Gang): string[] {
  const house = gang.house.trim().toLowerCase();
  if (house !== 'ork mobs' && house !== 'gretchin revolutionary committee') return [];
  const fighters = gang.fighters.filter(
    (fighter) => fighter.status !== 'Dead' && fighter.status !== 'Retired'
  );
  const warnings = house === 'ork mobs' ? orkChecks(fighters) : committeeChecks(fighters);
  const owners = eligibleOwners(gang.house, fighters);
  for (const pet of fighters.filter(isPet)) {
    if (!owners.some((o) => o.id === pet.ownerId))
      warnings.push(pet.name + ' needs an eligible Squig owner.');
  }
  if (fighters.flatMap((f) => f.equipment).filter((e) => e.name === 'Banna').length > 1)
    warnings.push('Only one Banna is allowed per mob.');
  return warnings;
}

// The name is player-editable and must never change composition classification.
// Preset type and role are the stable identifiers used by the roster editor.
const words = (fighter: Fighter) => `${fighter.type} ${fighter.role}`.toLowerCase();
const has = (fighter: Fighter, ...terms: string[]) => {
  const value = words(fighter);
  return terms.some((term) => value.includes(term));
};
const listed = (fighter: Fighter, term: string) => words(fighter).includes(term);
const names = (fighters: Fighter[], ...terms: string[]) =>
  fighters.filter((fighter) => has(fighter, ...terms));

const isPet = (fighter: Fighter) =>
  has(fighter, 'pet squig', 'loyal attack squig') || fighter.role.toLowerCase().includes('beast');
const isBossnob = (fighter: Fighter) => has(fighter, 'bossnob') && !has(fighter, 'nobz');
const isNobEquivalent = (fighter: Fighter) =>
  (has(fighter, 'nob') && !has(fighter, 'bossnob')) || has(fighter, 'weirdboy', 'bigmek');

function orkChecks(fighters: Fighter[]): string[] {
  const warnings: string[] = [];
  const bosses = fighters.filter(isBossnob);
  const nobEquivalent = fighters.filter(isNobEquivalent);
  const grots = names(fighters, 'slave grot', 'slavegrot');
  const orkModels = fighters.filter(
    (fighter) => !isPet(fighter) && !grots.includes(fighter)
  ).length;
  if (bosses.length !== 1)
    warnings.push(`Ork Mobs require exactly one Bossnob. Current roster has ${bosses.length}.`);
  if (nobEquivalent.length > 2)
    warnings.push(
      `Ork Mobs allow up to two Nob-equivalent fighters (Nobz, Weirdboyz and Bigmeks). Current roster has ${nobEquivalent.length}.`
    );
  if (grots.length > orkModels)
    warnings.push(
      `Slave Grots cannot outnumber Ork models (${grots.length} Grots and ${orkModels} Orks).`
    );
  const runtherds = names(fighters, 'runtherd');
  const requiredRuntherds = Math.ceil(grots.length / 3);
  if (runtherds.length < requiredRuntherds)
    warnings.push(
      `The mob needs at least ${requiredRuntherds} Runtherd${requiredRuntherds === 1 ? '' : 's'} for ${grots.length} Slave Grot${grots.length === 1 ? '' : 's'}.`
    );
  for (const fighter of fighters) {
    if (has(fighter, 'yoof') && fighter.xp >= 13)
      warnings.push(`${fighter.type}: has ${fighter.xp} Skars and should be promoted to a Boy.`);
  }
  for (const fighter of fighters) {
    const weapons = fighter.equipment.map((i) => i.name);
    if (
      weapons.filter((n) => n.startsWith('Auxiliary Kombi')).length >
      weapons.filter((n) => n === 'Kombi-shoota').length
    )
      warnings.push(fighter.name + ' needs one Kombi-shoota per auxiliary weapon.');
  }
  checkOrkEquipment(fighters, warnings);
  return warnings;
}

function committeeChecks(fighters: Fighter[]): string[] {
  const warnings: string[] = [];
  const honchos = names(fighters, 'head honcho', 'scrapper', 'runtwhisperer', 'unsquishable');
  const ordinary = names(fighters, 'stabby git', 'sneaky git', 'noizy git');
  const wavas = names(fighters, 'banna wava');
  const aktivists = names(fighters, 'aktivist');
  const recruits = names(fighters, 'recruit');
  const kans = names(fighters, 'killa kan', 'killakan');
  const swarms = names(fighters, 'snotling swarm', 'snotling');
  if (honchos.length !== 1)
    warnings.push(
      `The Gretchin Revolutionary Committee requires exactly one Head Honcho. Current roster has ${honchos.length}.`
    );
  if (ordinary.length > 2)
    warnings.push(
      `The Committee allows up to two ordinary Da Kommittee members (Stabby Git, Sneaky Git or Noizy Git). Current roster has ${ordinary.length}.`
    );
  if (wavas.length > 1) warnings.push('The Committee allows one additional Banna Wava position.');
  const numerator = honchos.length + ordinary.length + kans.length + swarms.length;
  const denominator = aktivists.length + recruits.length;
  if (numerator > denominator)
    warnings.push(
      `Head Honchos, ordinary Kommittee members, Killa Kans and Snotling Swarms total ${numerator}, but the mob has only ${denominator} Aktivists and Recruits to support them.`
    );
  for (const fighter of fighters) {
    if (has(fighter, 'recruit') && fighter.xp >= 13)
      warnings.push(
        `${fighter.type}: has ${fighter.xp} Skars and should be promoted to an Aktivist.`
      );
  }
  checkCommitteeEquipment(fighters, warnings);
  return warnings;
}

function checkOrkEquipment(fighters: Fighter[], warnings: string[]) {
  for (const fighter of fighters) {
    for (const item of fighter.equipment) {
      const itemName = item.name.toLowerCase();
      if (
        (itemName.includes('grot whip') || itemName.includes('grot zappa')) &&
        !listed(fighter, 'runtherd')
      )
        warnings.push(`${fighter.name}: ${item.name} is restricted to a Runtherd.`);
      if (itemName.includes('weirdboy stave') && !listed(fighter, 'weirdboy'))
        warnings.push(`${fighter.name}: Weirdboy Stave is restricted to a Weirdboy.`);
      if (itemName.includes('bosspole') && !isBossnob(fighter) && !isNobEquivalent(fighter))
        warnings.push(`${fighter.name}: Bosspole is restricted to a Bossnob or Nob.`);
      if (itemName.includes('kustom forcefield') && !listed(fighter, 'bigmek'))
        warnings.push(`${fighter.name}: Kustom Forcefield is restricted to a Bigmek.`);
    }
  }
}

function checkCommitteeEquipment(fighters: Fighter[], warnings: string[]) {
  for (const fighter of fighters) {
    for (const item of fighter.equipment) {
      const itemName = item.name.toLowerCase();
      if (itemName.includes('paired mutant squig fang') && !listed(fighter, 'stabby git'))
        warnings.push(`${fighter.name}: Paired Mutant Squig Fangs are restricted to a Stabby Git.`);
      if (
        itemName.includes('mini klaw') &&
        !has(fighter, 'head honcho', 'stabby git', 'sneaky git', 'noizy git', 'banna wava')
      )
        warnings.push(
          `${fighter.name}: Mini Klaw is restricted to a Head Honcho or Da Kommittee fighter.`
        );
      if (itemName.includes('squig prod') && !listed(fighter, 'squigherder'))
        warnings.push(`${fighter.name}: Squig Prod is restricted to a Squigherder.`);
    }
  }
}
