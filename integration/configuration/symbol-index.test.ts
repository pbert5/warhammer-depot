import { it, expect } from 'vitest';
import { targets, indexUsage, symbolEntries } from './symbol-index';

it('maps inferred weapon pairs and aliases before any custom edits', () => {
  expect(targets.get('weapon:kombi-skorcha – skorcha')?.fallback).toBe(
    'glyph:nob:0|glyph:skorch:0'
  );
  expect(targets.get('model:breaka-boy')?.fallback).toBe('model:breaka-boy');
  expect(indexUsage({}).get('glyph:dakka:0')?.length).toBeGreaterThan(10);
  expect(indexUsage({ 'weapon:slugga': 'glyph:dakka:2' }).get('glyph:dakka:2')).toContain(
    'weapon:slugga'
  );
});
it('finds families by spelling, meaning, or edited alias', () => {
  expect(symbolEntries('dkka').some((g) => g.label === 'Dakka')).toBe(true);
  expect(symbolEntries('renegade')[0].label).toBe('Bad’un');
  expect(symbolEntries('squiggly', '', { 'alias:glyph:dakka': 'squiggly' })[0].label).toBe('Dakka');
});
