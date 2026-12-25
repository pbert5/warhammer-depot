import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { GroupModelGlyph, ModelGlyph } from '@/unit-art/model-glyph';
import { orkModelAssignment, orkModelKeys } from '@/unit-art/ork-model-names';
import { parseAssignments, SymbolProvider } from './assignments';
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

it('round-trips per-unit overrides and leaves old exports readable', () => {
  const data = { ...sample, unitGroups: { '000000001': true, '000003861': false } };
  expect(parseAssignments(data)).toEqual(data);
  expect(parseAssignments({ ...sample, unitGroups: {} })).toEqual(sample);
  for (const unitGroups of [null, [], { warboss: true }, { '000000001': 'true' }]) {
    expect(() => parseAssignments({ ...sample, unitGroups })).toThrow();
  }
});

it('round-trips Drukhari choices separately from Ork and weapon assignments', () => {
  const data = { ...sample, drukhariModels: { raider: 'wych-cult', 'kabalite-warriors': 'black-heart' } };
  expect(parseAssignments(data)).toEqual(data);
  expect(parseAssignments({ ...sample, drukhariModels: {} })).toEqual(sample);
  for (const drukhariModels of [null, [], { Raider: 'kabal' }, { raider: 'glyph:bad-moons:1' }]) {
    expect(() => parseAssignments({ ...sample, drukhariModels })).toThrow();
  }
});

it('uses the Drukhari datasheet for model roles and allows a shared transport choice', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({
    ...sample, drukhariModels: { raider: 'wych-cult', incubi: 'kabal' }
  })));
  const { container } = render(
    <SymbolProvider>
      <ModelGlyph faction="drukhari" unitName="Kabalite Warriors" role="Sybarite" />
      <ModelGlyph faction="drukhari" unitName="Beastmaster" role="Clawed Fiend" />
      <ModelGlyph faction="drukhari" role="Urien Rakarth" />
      <ModelGlyph faction="drukhari" role="Raider" />
      <ModelGlyph faction="drukhari" role="Venom" />
      <ModelGlyph faction="drukhari" unitName="Incubi" role="Klaivex" />
      <ModelGlyph faction="aeldari" role="Raider" />
    </SymbolProvider>
  );
  await waitFor(() => expect([...container.querySelectorAll('[data-glyph]')].map((glyph) => glyph.getAttribute('data-glyph')))
    .toEqual(['drukhari:kabal', 'drukhari:wych-cult', 'drukhari:prophets-of-flesh', 'drukhari:wych-cult',
      'drukhari', 'drukhari', 'aeldari']));
});

it('round-trips ordered symbol pairs and rejects malformed pairs', () => {
  const pair = ['model:trukk', 'glyph:rokkit:0'];
  const combined = { ...sample, models: { ...sample.models, 'megatrakk-scrapjet': pair } };
  expect(parseAssignments(JSON.parse(JSON.stringify(combined)))).toEqual(combined);
  const duplicate = { ...sample, weapons: { slugga: [pair[1], pair[1]] } };
  expect(parseAssignments(duplicate)).toEqual(duplicate);
  for (const value of [[], [pair[0]], [...pair, pair[0]], [pair[0], 'glyph:rokkit:1']]) {
    expect(() => parseAssignments({ ...sample, models: { boy: value } })).toThrow();
    expect(() => parseAssignments({ ...sample, weapons: { slugga: value } })).toThrow();
  }
});

it('renders both symbols in saved order for models and weapons', async () => {
  const pair = ['model:trukk', 'glyph:rokkit:0'];
  const data = { ...sample, models: { 'megatrakk-scrapjet': pair }, weapons: { slugga: pair } };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(data)));
  render(
    <SymbolProvider>
      <div data-testid="icons">
        <ModelGlyph faction="orks" role="Megatrakk Scrapjet" />
        <WeaponIcon name="Slugga" />
      </div>
    </SymbolProvider>
  );
  const icons = screen.getByTestId('icons');
  await waitFor(() => expect(icons.querySelectorAll('[data-symbol-pair]')).toHaveLength(2));
  const [model, weapon] = icons.querySelectorAll('[data-symbol-pair]');
  expect([...model.children].map((child) => child.getAttribute('data-glyph')))
    .toEqual(['ork-trukk', 'glyph:rokkit:0']);
  expect([...weapon.children].map((child) => child.getAttribute('data-weapon-glyph')))
    .toEqual(['model:trukk', 'rokkit']);
});

it('appends a glyph to the existing model and weapon defaults', async () => {
  const pair = ['default', 'glyph:rokkit:0'];
  const data = { ...sample, models: { 'megatrakk-scrapjet': pair }, weapons: { 'kombi-skorcha': pair } };
  expect(parseAssignments(data)).toEqual(data);
  for (const value of ['default', ['glyph:rokkit:0', 'default'], ['default', 'default']]) {
    expect(() => parseAssignments({ ...sample, models: { boy: value } })).toThrow();
  }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(data)));
  render(
    <SymbolProvider>
      <div data-testid="icons">
        <ModelGlyph faction="orks" role="Megatrakk Scrapjet" />
        <WeaponIcon name="Kombi-skorcha" />
      </div>
    </SymbolProvider>
  );
  const icons = screen.getByTestId('icons');
  await waitFor(() => expect(icons.querySelectorAll('[data-symbol-pair]')).toHaveLength(2));
  const [model, weapon] = icons.querySelectorAll('[data-symbol-pair]');
  expect([...model.querySelectorAll('[data-glyph]')].map((glyph) => glyph.getAttribute('data-glyph')))
    .toEqual(['ork-buggy', 'glyph:rokkit:0']);
  expect([...weapon.querySelectorAll('[data-weapon-glyph]')].map((glyph) => glyph.getAttribute('data-weapon-glyph')))
    .toEqual(['nob', 'skorch', 'rokkit']);
});

it('resolves Ork naming variants and preserves exact legacy overrides', () => {
  const keys = ['meganob', 'meganobz', 'mega-nob', 'mega-nobz'];
  const canonical = 'glyph:bad-moons:1';
  const legacy = 'glyph:dakka:2';
  for (const key of keys) {
    expect(orkModelKeys(key)).toEqual(keys);
    expect(orkModelAssignment({ meganob: canonical }, key)).toBe(canonical);
    expect(orkModelAssignment({ 'mega-nobz': legacy }, key)).toBe(legacy);
  }
  expect(orkModelAssignment({ meganob: canonical, 'mega-nobz': legacy }, 'mega-nobz')).toBe(legacy);
  expect(orkModelAssignment({ meganob: canonical }, 'warboss-in-mega-armour')).toBeUndefined();
  expect(orkModelAssignment({ gretchin: canonical }, 'makari')).toBeUndefined();
});

it('uses one saved symbol for the model and unit names', async () => {
  const data = { ...sample, models: { meganob: 'glyph:dakka:2' } };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(data)));
  render(
    <SymbolProvider>
      <div data-testid="icons">
        <ModelGlyph faction="orks" role="Mega Nob" />
        <ModelGlyph faction="orks" role="Meganobz" />
        <ModelGlyph faction="orks" role="Warboss in Mega Armour" />
      </div>
    </SymbolProvider>
  );
  const icons = screen.getByTestId('icons');
  await waitFor(() => expect(icons.querySelectorAll('[data-glyph="glyph:dakka:2"]')).toHaveLength(2));
  expect(icons.querySelector('[data-glyph-mark="boss"]')).toBeTruthy();
});

it('uses the saved form across models and weapons and keeps unrelated defaults', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(sample, { headers: { etag: '"1"' } })));
  render(
    <SymbolProvider>
      <div data-testid="icons">
        <ModelGlyph faction="orks" role="Boy" />
        <GroupModelGlyph faction="orks" role="Boy" />
        <ModelGlyph faction="space-marines" role="Boy" />
        <WeaponIcon name="Big Shoota" />
        <WeaponIcon name="Slugga" />
        <WeaponIcon name="Kombi-skorcha" />
      </div>
    </SymbolProvider>
  );
  const icons = screen.getByTestId('icons');
  await waitFor(() => expect(icons.querySelector('[data-glyph="glyph:bad-moons:1"]')).toBeTruthy());
  const group = icons.querySelector('[data-unit-symbol="group"]');
  expect(group).toHaveAttribute('aria-hidden', 'true');
  expect(group?.querySelectorAll('[data-glyph="glyph:bad-moons:1"]')).toHaveLength(3);
  expect(icons.querySelector('[data-glyph="space-marines"]')).toBeTruthy();
  expect(icons.querySelector('[data-weapon-glyph="model:nob"] [data-glyph="ork-nob"]')).toBeTruthy();
  const slugga = icons.querySelector<HTMLElement>('[data-weapon-glyph="dakka"]');
  expect(slugga?.style.maskPosition).toBe(orkGlyphMask(getOrkGlyph('dakka')!, 2).maskPosition);
  expect(icons.querySelectorAll('.weapon-glyph-pair .weapon-glyph')).toHaveLength(2);
});

it('normalizes a spreadsheet pair and allows automatic only as the first of two symbols', () => {
  const withValue = (boy:string) => ({...sample, models:{boy}});
  expect(parseAssignments(withValue('default|model:nob')).models.boy).toEqual(['default','model:nob']);
  for (const invalid of ['default','default|default','model:nob|default','|model:nob','model:nob|']) {
    expect(() => parseAssignments(withValue(invalid))).toThrow();
  }
});
