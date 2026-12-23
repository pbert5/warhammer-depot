import { it, expect } from 'vitest';
import { defaults } from './schema';
import { fromProfile, preferenceDelta } from './preferences';
import { choices } from '@/weapon-icons/assignments';
import { validateCell } from './schema';

it('applies only presentation preferences and persists only edited fields', () => {
  const local = { showFluff: true, includeWargearOnExport: false, theme: 'system' as const };
  const active = fromProfile(local, { ...defaults, showFluff: 'false', theme: 'dark' });
  expect(active).toMatchObject({ showFluff: false, theme: 'dark', includeWargearOnExport: false });
  expect(
    preferenceDelta(active, { ...active, showFluff: true, includeWargearOnExport: true })
  ).toEqual({ showFluff: 'true' });
});

it('accepts the variants in the installed library on both services', () => {
  for (const item of choices) validateCell('model:boy', item.value);
});
