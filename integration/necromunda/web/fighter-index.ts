import { guideFor } from './gang-guide-data';
import { presets2026 } from './presets-2026';
import { goliathFighters } from './goliath-fighters';
import { listOptions } from './fighter-reference-model';

export const profiles = [
  ...goliathFighters.map((f) => ({
    ...f,
    secondary: [] as string[],
    lists: listOptions(f)
      .filter((l) => l.member)
      .map((l) => l.name)
  })),
  ...presets2026.map((f) => ({
    ...f,
    lists: guideFor(f.house)!
      .lists.filter((l) => Object.hasOwn(l.limits, f.name))
      .map((l) => l.name)
  }))
];

export type ProfileEntry = (typeof profiles)[number];

export function searchProfiles(house: string, query: string) {
  const term = query.trim().toLowerCase();
  return profiles.filter(
    (f) =>
      (!house || house === f.house) &&
      [
        f.name,
        f.house,
        f.role,
        ...f.lists,
        ...f.primary,
        ...f.secondary,
        ...f.skills,
        ...f.rules,
        ...f.equipment
      ]
        .join(' ')
        .toLowerCase()
        .includes(term)
  );
}

// Role order varies across books. A comparison is not a claim of equivalence
// between editions, or of eligibility for the currently selected gang list.
export function roleGroup(role: string) {
  const labels = role.split(', ');
  return (
    ['Leader', 'Champion', 'Ganger', 'Prospect', 'Pet', 'Brute', 'Vehicle', 'Beast'].find((r) =>
      labels.includes(r)
    ) ??
    (role === 'Specialist'
      ? 'Ganger'
      : role === 'Juve'
        ? 'Prospect'
        : role === 'Exotic Beast'
          ? 'Pet'
          : role)
  );
}
