import { profiles } from './profiles.json';
import { detachments } from './catalogue.json';
import variants from './variants.json';
import { profilesForChoice, type EpicProfile } from './relations';

export const reference = '/epic-40k/reference';
export const factionPath = (faction: string) => reference + '/' + faction.toLowerCase();
export const detachmentPath = (d: Detachment) => factionPath(d.faction) + '/detachments/' + d.id;

// A name alone would collide, for example the two Imperial Bike profiles.
export const unitPath = (unit: EpicProfile) =>
  factionPath(unit.faction) +
  '/units/' +
  (unit.group + '-' + unit.name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-$/, '');

export type Detachment = (typeof detachments)[number];
export type Choice = Detachment['entries'][number];
export const stats = ['speed', 'range', 'firepower', 'assault', 'armour'] as const;
export type Stat = (typeof stats)[number];
export const statLabel = (key: Stat) => key[0].toUpperCase() + key.slice(1);

export const abilities = (unit: EpicProfile) => unit.special.split(/,\s*/).filter(Boolean);
export const variantsFor = (unit: EpicProfile) =>
  variants.filter(
    (v) => v.faction === unit.faction && v.group === unit.group && v.base === unit.name
  );

export const unitRules = (unit: EpicProfile) => [
  ...abilities(unit),
  ...(!/^\d+$|^-$/.test(unit.firepower) ? [unit.firepower] : []),
  ...(unit.speed.toLowerCase() === 'flyer' ? ['Flyer'] : [])
];

export function listedChoices(unit: EpicProfile) {
  return detachments
    .filter((d) => d.faction === unit.faction)
    .flatMap((d) => {
      const choices = d.entries.filter((entry) =>
        profilesForChoice(d.faction, entry.name, d.id).includes(unit)
      );
      return choices.length ? [{ detachment: d, choices }] : [];
    });
}

export function browse(faction: string, query: string) {
  const needle = query.trim().toLowerCase();
  const matches = (...values: string[]) => values.join(' ').toLowerCase().includes(needle);
  return {
    units: profiles.filter(
      (u) =>
        u.faction === faction &&
        (matches(u.faction, u.group, u.name, u.special, u.firepower, u.speed) ||
          variantsFor(u).some((v) => matches(v.name, v.changes)))
    ),
    lists: detachments.filter(
      (d) =>
        d.faction === faction &&
        (matches(d.faction, d.name) || d.entries.some((e) => matches(e.name, e.role)))
    )
  };
}

export function groupBy<T, K extends keyof T>(rows: T[], field: K) {
  const groups = new Map<T[K], T[]>();
  for (const row of rows) {
    const key = row[field];
    const group = groups.get(key);
    if (group) group.push(row);
    else groups.set(key, [row]);
  }
  return [...groups];
}
