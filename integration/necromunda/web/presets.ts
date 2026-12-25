import catalogue from './catalogue.json';
import { guideFor, guidePresets } from './gang-guide-data';
import { goliathFor } from './goliath-fighters';
import type { Fighter } from './model';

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

const startingEquipment = (preset: Preset) => preset.equipment.map((name) => ({ name, cost: 0 }));

// Carry deliberate changes across profiles. Only replace untouched starting kit.
export function applyProfile(
  current: Fighter,
  preset: Preset,
  edition: Edition,
  previous?: Preset
): Fighter {
  const oldEquipment = previous ? startingEquipment(previous) : [];
  const oldSkills = previous?.skills ?? [];
  const defaultGear =
    current.equipment.length === oldEquipment.length &&
    current.equipment.every(
      ({ name, cost }, index) => name === oldEquipment[index].name && cost === 0
    );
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
    equipment: defaultGear ? startingEquipment(preset) : current.equipment,
    skills: defaultSkills ? [...preset.skills] : current.skills
  };
}
