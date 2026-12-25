import catalogue from './catalogue.json';
import { guideFor, guidePresets } from './gang-guide-data';
import { goliathFor } from './goliath-fighters';
import type { Fighter, Item } from './model';
import type { Loadout } from './preset-loadouts';

export type Edition = NonNullable<Fighter['edition']>;
export type Preset = Pick<Fighter, 'role' | 'stats' | 'name' | 'cost' | 'skills' | 'save'> & {
  house: string;
  equipment: string[];
  hired: boolean;
  rules?: string[];
  primary?: string[];
  url?: string;
  xp?: number;
  freeSkill?: boolean;
  guidance?: string;
  variant?: string;
};

const classic: Preset[] = catalogue.fighters.map((f) =>
  f.hired
    ? {
        ...f,
        url: 'https://www.necroraw.com.ru/docs/n17-n23/gangs/gang-additions/hired-guns/bounty-hunters/'
      }
    : f
);

export function presetsFor(house: string, edition: Edition, variant = ''): Preset[] {
  if (house === 'House Goliath' && edition === '2026') return goliathFor(variant);
  if (edition === '2026') {
    const guide = guideFor(house);
    return guide ? guidePresets(guide, variant).map(f => ({ ...f, house, hired: false })) : [];
  }
  return classic.filter((f) => f.house === house || f.hired);
}

// Only the draft needs to remember the chosen suggestion. Saved fighters own
// normal, editable items, including their recruitment prices.
type ProfileChoice = Preset & { loadout?: Loadout };

function startingEquipment(preset: ProfileChoice): Item[] {
  return [
    ...preset.equipment.map((name) => ({ name, cost: 0 })),
    ...(preset.loadout?.items ?? []).map(({ name, cost }) => ({ name, cost }))
  ];
}

export function hasCustomEquipment(items: Item[], previous?: ProfileChoice) {
  const defaults = previous ? startingEquipment(previous) : [];
  return items.length !== defaults.length || items.some(
    ({ name, cost }, index) => name !== defaults[index].name || cost !== defaults[index].cost
  );
}

// Carry deliberate changes across profiles. Only replace untouched starting kit.
export function applyProfile(
  current: Fighter,
  preset: ProfileChoice,
  edition: Edition,
  previous?: ProfileChoice
): Fighter {
  const oldSkills = previous?.skills ?? [];
  const defaultSkills =
    current.skills.length === oldSkills.length &&
    current.skills.every((name, index) => name === oldSkills[index]);
  return {
    ...current,
    type: preset.name,
    role: preset.role,
    cost: preset.cost,
    stats: [...preset.stats],
    edition,
    save: preset.save,
    xp: preset.xp ?? (current.edition === '2026' ? 0 : current.xp),
    equipment: hasCustomEquipment(current.equipment, previous)
      ? current.equipment
      : startingEquipment(preset),
    skills: defaultSkills ? [...preset.skills] : current.skills
  };
}
