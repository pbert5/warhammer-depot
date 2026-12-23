import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ModelGlyph } from '@/unit-art/model-glyph';
import { assignmentValues, parseAssignments, SymbolProvider } from './assignments';
import { WeaponIcon } from './weapon-icon';
import { getOrkGlyph, orkGlyphMask } from './ork-glyph';

afterEach(() => vi.unstubAllGlobals());

const sample = {
  version: 1,
  models: { boy: 'glyph:bad-moons:1' },
  weapons: { 'big shoota': 'model:nob', slugga: 'glyph:dakka:2' }
};

it('round-trips assignment maps and rejects broken imports before replacing either map', () => {
  expect(parseAssignments(JSON.parse(JSON.stringify(sample)))).toEqual(sample);
  for (const weapons of [{ slugga: 'glyph:dakka:3' }, { slugga: 'model:unknown' }, null, []]) {
    expect(() => parseAssignments({ ...sample, weapons })).toThrow();
  }
  expect(() => parseAssignments({ ...sample, version: 2 })).toThrow();
});

it('preserves ordered paired glyph assignments for export and rendering', () => {
  const pair = 'glyph:dakka:0|glyph:skorch:0';
  expect(assignmentValues(pair)).toEqual(['glyph:dakka:0', 'glyph:skorch:0']);
  expect(parseAssignments({ ...sample, weapons: { 'kombi-skorcha': pair } }).weapons['kombi-skorcha']).toBe(pair);
  expect(() => parseAssignments({ ...sample, weapons: { 'kombi-skorcha': 'glyph:dakka:0|' } })).toThrow();
});

it('uses the saved form across models and weapons and keeps unrelated defaults', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(sample, { headers: { etag: '"1"' } })));
  render(
    <SymbolProvider>
      <div data-testid="icons">
        <ModelGlyph faction="orks" role="Boy" />
        <ModelGlyph faction="space-marines" role="Boy" />
        <WeaponIcon name="Big Shoota" />
        <WeaponIcon name="Slugga" />
        <WeaponIcon name="Kombi-skorcha" />
      </div>
    </SymbolProvider>
  );
  const icons = screen.getByTestId('icons');
  await waitFor(() => expect(icons.querySelector('[data-glyph="glyph:bad-moons:1"]')).toBeTruthy());
  expect(icons.querySelector('[data-glyph="space-marines"]')).toBeTruthy();
  expect(icons.querySelector('[data-weapon-glyph="model:nob"] [data-glyph="ork-nob"]')).toBeTruthy();
  const slugga = icons.querySelector<HTMLElement>('[data-weapon-glyph="dakka"]');
  expect(slugga?.style.maskPosition).toBe(orkGlyphMask(getOrkGlyph('dakka')!, 2).maskPosition);
  expect(icons.querySelectorAll('.weapon-glyph-pair .weapon-glyph')).toHaveLength(2);
});
