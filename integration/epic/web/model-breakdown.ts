import type { EpicProfile } from './relations';

export type ProfileModelBreakdown = {
  kind: string;
  min: number | null;
  max: number | null;
  note: string;
  /** True when the count is a useful typical modelling example, not a rule. */
  typical: boolean;
};

const footArtillery = new Set([
  'Support Weapon', 'Support Weapons', 'Support Platform', 'Big Gunz', 'Pulsa Rokkit',
  'Heavy Artillery', 'Siege Artillery', 'Goliath', 'Thunderfire'
]);

const creaturesWithoutAFixedCount = new Set([
  'Avatar', 'Inquisitor Lord', 'Prefect Penatante', 'Daemon Prince',
  'Bloodthirster', 'Great Unclean One', 'Keeper of Secrets', 'Lord of Change',
  'Hive Tyrant', 'Lictor', 'Carnifex', 'Zoanthrope', 'Biovore', 'Exocrine',
  'Dactylis', 'Assault Spawn', 'Gigantisaur', 'Carnosaur', 'Pterosaur',
  'Minotaur', 'Troll', 'Gargoyles', 'Magus'
]);

const aircraft = new Set([
  'Marauder fighter-bomber', 'Thunderbolt fighter', 'Thunderhawk gunship',
  'Fighta-Bommer', 'Night Wing Interceptor', 'Phoenix Bomber', 'Vampire Raider',
  'Doomwing', 'Firelord', 'Harridan', 'Iron Eagle', 'Overlord', 'Lightning'
]);

const mounted = /\b(?:bike|biker|trike)\b|bikeboyz/i;

/** Return the 1997 Epic 40,000 physical model convention for one profile unit. */
export function profileModels(profile: EpicProfile): ProfileModelBreakdown {
  const { name, group } = profile;

  if (name === 'Gargoyles') return {
    kind: 'Flying infantry swarm', min: null, max: null, typical: false,
    note: 'The 1997 Compendium treats Gargoyles as flying infantry that can land and fight like infantry, and gives no fixed miniature count for one Gargoyle unit.'
  };

  if (footArtillery.has(name)) return {
    kind: 'Field artillery model', min: 1, max: 1, typical: false,
    note: 'The 1997 unit definition treats one piece of field artillery as one unit: represent this profile with one gun or platform model. Any crew is not a separately counted unit.'
  };

  if (mounted.test(name)) return {
    kind: 'Cavalry/bike stand', min: 3, max: 3, typical: false,
    note: 'The 1997 Compendium defines a cavalry unit as three cavalry models on one base.'
  };

  if (aircraft.has(name)) return {
    kind: 'Aircraft model', min: 1, max: 1, typical: false,
    note: 'The 1997 army lists buy each conventional flyer as a single aircraft unit; this does not apply to the Gargoyle flying-infantry swarm.'
  };

  if (name === 'Coven Limousine' || /vehicle|tunneller|knights|exodites/i.test(group)) return {
    kind: 'Vehicle model', min: 1, max: 1, typical: false,
    note: 'The 1997 unit definition treats one vehicle as one unit. This includes mobile artillery tanks, war engines, Stompas and the Coven Limousine.'
  };

  if (creaturesWithoutAFixedCount.has(name)) return {
    kind: 'Distinctive creature model', min: null, max: null, typical: false,
    note: 'The 1997 Compendium gives this distinctive creature profile but does not prescribe a universal physical miniature count for one unit.'
  };

  if (/infantry|cult|legion|unit/i.test(group)) return {
    kind: 'Infantry stand', min: 5, max: 5, typical: true,
    note: 'Typical 1997 Epic representation: five infantry models on one base. The Compendium explicitly specifies five Space Marines per unit; other infantry entries are catch-all profiles and may vary by collection.'
  };

  return {
    kind: 'Profile model', min: null, max: null, typical: false,
    note: 'The 1997 Compendium does not state a fixed physical model count for this profile.'
  };
}
