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
  'Support Weapon',
  'Support Weapons',
  'Support Platform',
  'Big Gunz',
  'Pulsa Rokkit',
  'Heavy Artillery',
  'Siege Artillery',
  'Goliath',
  'Thunderfire'
]);

const creaturesWithoutAFixedCount = new Set([
  'Avatar',
  'Inquisitor Lord',
  'Prefect Penatante',
  'Daemon Prince',
  'Bloodthirster',
  'Great Unclean One',
  'Keeper of Secrets',
  'Lord of Change',
  'Hive Tyrant',
  'Lictor',
  'Carnifex',
  'Zoanthrope',
  'Biovore',

  'Minotaur',
  'Troll',
  'Magus'
]);

const aircraft = new Set([
  'Marauder fighter-bomber',
  'Thunderbolt fighter',
  'Thunderhawk gunship',
  'Fighta-Bommer',
  'Night Wing Interceptor',
  'Phoenix Bomber',
  'Vampire Raider',
  'Doomwing',
  'Firelord',
  'Harridan',
  'Iron Eagle',
  'Overlord',
  'Lightning'
]);

const mounted = /\b(?:bikes?|bikers?|trikes?)\b|bikeboyz/i;

/** Return the 1997 Epic 40,000 physical model convention for one profile unit. */
export function profileModels(profile: EpicProfile): ProfileModelBreakdown {
  const { name, group } = profile;

  if (name === 'Gargoyles')
    return {
      kind: 'Flying infantry swarm',
      min: null,
      max: null,
      typical: false,
      note: 'Gargoyles fight as flying infantry. Each swarm counts as a unit. The number of figures on its base can vary.'
    };

  if (footArtillery.has(name))
    return {
      kind: 'Field artillery model',
      min: 1,
      max: 1,
      typical: false,
      note: 'Use one gun or platform per unit. Include its crew on the same stand.'
    };

  if (mounted.test(name))
    return {
      kind: 'Cavalry/bike stand',
      min: 3,
      max: 3,
      typical: false,
      note: 'Three mounted miniatures share one cavalry base and move together as a single unit.'
    };

  if (aircraft.has(name))
    return {
      kind: 'Aircraft model',
      min: 1,
      max: 1,
      typical: false,
      note: 'Each flyer is a separate unit. A squadron can contain several of these models.'
    };

  if (name === 'Coven Limousine' || /vehicle|tunneller|knights|exodites/i.test(group))
    return {
      kind: 'Vehicle model',
      min: 1,
      max: 1,
      typical: false,
      note: 'Each model is a separate unit. Count any passengers using their own unit profiles.'
    };

  if (creaturesWithoutAFixedCount.has(name))
    return {
      kind: 'Distinctive creature model',
      min: null,
      max: null,
      typical: false,
      note: 'Count this profile as one unit. The army list leaves the exact number of figures on its base open.'
    };

  if (/infantry|cult|legion|unit/i.test(group))
    return {
      kind: 'Infantry stand',
      min: 5,
      max: 5,
      typical: true,
      note:
        name === 'Space Marines'
          ? 'A ten-Marine squad forms two units. Put five Marines on each stand.'
          : 'Each infantry base counts as one unit. Five figures per base is a modelling example. The number can vary by troop type.'
    };

  return {
    kind: 'Profile model',
    min: null,
    max: null,
    typical: false,
    note: 'The 1997 Compendium does not state a fixed physical model count for this profile.'
  };
}
