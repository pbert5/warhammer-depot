import type { EpicProfile } from './relations';

export type ProfileModelBreakdown = {
  kind: string;
  min: number | null;
  max: number | null;
  note: string;
};

const singleCreatureNames = new Set([
  'Avatar',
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
  'Exocrine',
  'Dactylis',
  'Assault Spawn',
  'Gigantisaur',
  'Carnosaur',
  'Pterosaur',
  'Harridan',
  'Minotaur',
  'Troll',
  'Squiggoth',
  'Stompa'
]);

const artilleryNames = /artillery|support weapon|support platform|big gunz|pulsa rokkit|goliath|thunderfire/i;
const bikeNames = /bike|biker|cavalry|boarboyz|trike/i;
const aircraftNames = /fighter|bomber|thunderhawk|night wing|phoenix|vampire|doomwing|firelord|iron eagle|overlord/i;

/**
 * Physical miniatures represented by one profile unit, rather than the number
 * of units bought in a detachment.  The bounds intentionally describe only
 * conventions documented in the reference; a null bound means the Compendium
 * does not prescribe a fixed physical count for that profile.
 */
export function profileModels(profile: EpicProfile): ProfileModelBreakdown {
  const name = profile.name;
  const group = profile.group;

  if (artilleryNames.test(name)) {
    return {
      kind: 'Artillery stand',
      min: 1,
      max: 2,
      note: 'One unit is one artillery stand: 1–2 artillery pieces, with up to 6 crew models. Crew are included in the stand, not counted as separate units.'
    };
  }

  if (bikeNames.test(name)) {
    return {
      kind: 'Mounted stand',
      min: 2,
      max: 4,
      note: 'A bike or mounted-infantry unit is represented by 2–4 mounted models on one stand.'
    };
  }

  if (group.toLowerCase().includes('flyer') || aircraftNames.test(name)) {
    return {
      kind: 'Aircraft model',
      min: 1,
      max: 1,
      note: 'One flyer unit is represented by one aircraft miniature.'
    };
  }

  if (singleCreatureNames.has(name)) {
    return {
      kind: 'Creature model',
      min: null,
      max: null,
      note: 'The Compendium lists this as a profile for a distinctive creature or war-engine-scale model, but does not prescribe a universal physical miniature count. Use the available miniature and record any local basing choice.'
    };
  }

  if (/vehicle|tunneller|knights|exodites/i.test(group)) {
    return {
      kind: 'Vehicle model',
      min: 1,
      max: 1,
      note: 'One vehicle unit is represented by one vehicle miniature; a detachment may contain more than one unit.'
    };
  }

  if (/infantry|cult|legion|unit/i.test(group)) {
    return {
      kind: 'Infantry stand',
      min: 3,
      max: 7,
      note: 'One infantry unit is one stand with 3–7 infantry models. The 1997 Compendium gives five Space Marines per stand as its explicit example; the range here covers the published stand convention.'
    };
  }

  return {
    kind: 'Profile model',
    min: null,
    max: null,
    note: 'No fixed physical model count is stated for this profile in the reference material.'
  };
}
