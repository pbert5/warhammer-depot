import { it, expect } from 'vitest';
import { targets, automaticSymbols, indexUsage, symbolEntries, targetSheet } from './symbol-index';
import { normalizeAssignment, removeAssignmentPart } from './symbol-picker';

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
it('keeps automatic pair slots from becoming a standalone default', () => {
  expect(normalizeAssignment(['glyph:dakka:0', 'default'])).toBe('glyph:dakka:0');
  expect(normalizeAssignment(['default'])).toBe('');
  expect(removeAssignmentPart('default|glyph:skorch:0', 0)).toBe('glyph:skorch:0');
  expect(removeAssignmentPart('glyph:nob:0|default', 1)).toBe('glyph:nob:0');
});
it('indexes faction defaults and routes faction usage to faction controls', () => {
  const usage = indexUsage({ 'model:boy': 'default|model:nob', 'drukhari:raider': 'wych-cult' });
  expect(usage.has('default')).toBe(false);
  expect(usage.get('model:nob')).toContain('model:boyz');
  expect(usage.get('model:boy')).toContain('model:boy');
  expect(usage.get('drukhari:wych-cult')).toContain('drukhari:raider');
  expect(usage.get('aeldari:prism-cannon')?.length).toBeGreaterThan(0);
  expect(automaticSymbols.get('aeldari:prism-cannon')?.path).toBeTruthy();
  expect(targetSheet('drukhari:raider')).toBe('factions');
  expect(targetSheet('model:boy')).toBe('symbols');
});
