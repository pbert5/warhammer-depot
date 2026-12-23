import type { depot } from '@depot/core';
import { fields, type Values } from './schema';

export const preferences = [
  'theme',
  'showForgeWorld',
  'showLegends',
  'showUnaligned',
  'showFluff',
  'colorSymbols',
  'hideSingleWoundLabels',
  'attackDiceFirst',
  'weaponRange'
] as const;

export function fromProfile(local: depot.Settings, values: Values): depot.Settings {
  const personal = Object.fromEntries(
    preferences.map((key) => {
      const value = values[key];
      return [key, fields[key].options?.includes('false') ? value === 'true' : value];
    })
  );
  return { ...local, ...personal };
}

export function preferenceDelta(current: depot.Settings, next: depot.Settings): Values {
  return Object.fromEntries(
    preferences
      .filter((key) => next[key] !== undefined && next[key] !== current[key])
      .map((key) => [key, String(next[key])])
  );
}
