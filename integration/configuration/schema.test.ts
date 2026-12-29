import { expect, it } from 'vitest';
import {
  initialBook,
  initialPersonal,
  isExtremeNyan,
  neonAssetKeys,
  neonChoices,
  neonLaunchRanges,
  neonPoolKeys,
  orkChoices,
  testChoices,
  parseNeonPool,
  resolve,
  validateBook,
  validateCell,
  validatePersonal
} from './schema';

it('retains explicit booleans and zero across pack changes, and resets one sparse value', () => {
  const book = { ...initialBook, base: { catalogueSize: '25' } };
  const p = {
    ...initialPersonal,
    packId: 'tabletop',
    values: { showFluff: 'false', spacing: '0', catalogueSize: '32' }
  };
  expect(resolve(book, p)).toMatchObject(p.values);
  expect(resolve(book, { ...p, packId: 'compact' })).toMatchObject(p.values);
  expect(resolve(book, { ...p, values: {} }).catalogueSize).toBe('28');
  expect(resolve(book, { ...p, packId: 'absent', values: {} }).catalogueSize).toBe('25');
  expect(
    resolve(
      { ...book, packs: book.packs.map((pack) => ({ ...pack, archived: true })) },
      { ...p, values: {} }
    ).catalogueSize
  ).toBe('25');
});

it('defaults long wound tracks to a compact life bar and allows a personal heart-grid opt-in', () => {
  expect(resolve(initialBook, initialPersonal).lifeBars).toBe('true');
  const profile = validatePersonal({
    ...initialPersonal,
    values: { lifeBars: 'false' }
  });
  expect(resolve(initialBook, profile).lifeBars).toBe('false');
  expect(() => validatePersonal({
    ...initialPersonal,
    values: { lifeBars: 'yes' }
  })).toThrow();
});
it('keeps visual themes independent of light and dark mode and inherits until overridden', () => {
  expect(resolve(initialBook, initialPersonal).visualTheme).toBe('Material 3');
  const book = validateBook({ ...initialBook, base: { visualTheme: 'Classic Depot' } });
  expect(resolve(book, initialPersonal).visualTheme).toBe('Classic Depot');
  for (const visualTheme of [
    'Material 3',
    'Machine God',
    'Matrix',
    'WAAAGH!',
    'Transfem Puppygirl',
    'Nyan',
    'Slaanesh',
    'Classic Depot',
    'Test'
  ]) {
    const profile = validatePersonal({
      ...initialPersonal,
      values: { visualTheme, theme: 'dark' }
    });
    expect(resolve(book, profile)).toMatchObject({ visualTheme, theme: 'dark' });
  }
  expect(() => validatePersonal({ ...initialPersonal, values: { visualTheme: 'dark' } })).toThrow();
});

it('only accepts a personal opt-in for extreme puppygirl effects', () => {
  for (const puppyExtreme of ['true', 'false']) {
    const profile = { ...initialPersonal, values: { puppyExtreme } };
    expect(validatePersonal(profile)).toEqual(profile);
  }
  for (const puppyExtreme of ['yes', true, 1]) {
    expect(() => validatePersonal({ ...initialPersonal, values: { puppyExtreme } })).toThrow();
  }
  expect(() => validateBook({ ...initialBook, base: { puppyExtreme: 'true' } })).toThrow();
});

it('rejects invalid values, duplicates and cross-scope writes', () => {
  expect(validateBook(initialBook)).toEqual(initialBook);
  expect(validatePersonal(initialPersonal)).toEqual(initialPersonal);
  expect(() =>
    validateBook({ ...initialBook, packs: [...initialBook.packs, ...initialBook.packs] })
  ).toThrow();
  expect(() => validatePersonal({ ...initialPersonal, base: {} })).toThrow();
  expect(() => validateBook({ ...initialBook, base: { spacing: 0 } })).toThrow();
  for (const [key, value] of [
    ['font', 'evil()'],
    ['catalogueSize', '-1'],
    ['accent', 'url(x)'],
    ['showFluff', 'no'],
    ['model:boy', 'glyph:dakka:3'],
    ['model:boy', 'default'],
    ['model:boy', 'model:grot|default'],
    ['weapon:slugga', 'default|default'],
    ['__proto__', 'x'],
    ['image:orks/boyz/Boy', '../bad']
  ]) {
    expect(() => validateCell(key, value)).toThrow();
  }
  expect(() => validateCell('weapon:kombi-skorcha', 'glyph:nob:0|glyph:skorch:0')).not.toThrow();
});

it('prefers layer priority before model specificity and leaves the hidden row intact', () => {
  const book = { ...initialBook, base: { 'model:boy': 'model:grot' } };
  const profile = { ...initialPersonal, values: { 'faction:orks': 'model:nob' } };
  expect(resolve(book, profile)['model:boy']).toBeUndefined();
  expect(resolve(book, initialPersonal)['model:boy']).toBe('model:grot');
  expect(
    resolve(book, { ...profile, values: { ...profile.values, 'model:boy': 'model:boy' } })[
      'model:boy'
    ]
  ).toBe('model:boy');
});

it('keeps PuppyNet controls personal and rejects unrecognized pet styles and frequencies', () => {
  const values = {
    puppyStyle: 'poly',
    puppyCompanion: 'snotling',
    puppyInterval: '15',
    puppyTalk: 'false'
  };
  expect(validatePersonal({ ...initialPersonal, values }).values).toEqual(values);
  for (const [key, value] of Object.entries(values)) {
    expect(() => validateBook({ ...initialBook, base: { [key]: value } })).toThrow();
    expect(() => validatePersonal({ ...initialPersonal, values: { [key]: 'bogus' } })).toThrow();
  }
});

it('round-trips personal Nyan Cat settings and rejects shared or invalid values', () => {
  const puppyNyanVariant = 'technyancolor';
  for (const puppyNyanMusic of ['off', 'with-cat', 'always']) {
    const profile = { ...initialPersonal, values: { puppyNyanVariant, puppyNyanMusic } };
    expect(validatePersonal(JSON.parse(JSON.stringify(profile)))).toEqual(profile);
  }
  for (const [key, value] of Object.entries({ puppyNyanVariant, puppyNyanMusic: 'with-cat' })) {
    expect(() => validateBook({ ...initialBook, base: { [key]: value } })).toThrow();
    const pack = { ...initialBook.packs[0], values: { [key]: value } };
    expect(() => validateBook({ ...initialBook, packs: [pack] })).toThrow();
  }
  for (const invalidVariant of ['', '../nyan-cat', 'Nyan Cat', 'nyan-cat\n', 'x'.repeat(81), 1]) {
    const values = { puppyNyanVariant: invalidVariant };
    expect(() => validatePersonal({ ...initialPersonal, values })).toThrow();
  }
  expect(() =>
    validatePersonal({ ...initialPersonal, values: { puppyNyanMusic: 'auto' } })
  ).toThrow();
});

it('keeps every Nyan asset and effect choice on the profile', () => {
  const values = {
    ...Object.fromEntries(neonAssetKeys.map((key) => [key, 'variant-1'])),
    neonBalloon: 'none',
    neonMusic: 'with-cat',
    neonIntensity: 'max'
  };
  const profile = { ...initialPersonal, values };
  expect(validatePersonal(JSON.parse(JSON.stringify(profile)))).toEqual(profile);
  for (const [key, value] of Object.entries(values)) {
    expect(() => validateBook({ ...initialBook, base: { [key]: value } })).toThrow();
    const pack = { ...initialBook.packs[0], values: { [key]: value } };
    expect(() => validateBook({ ...initialBook, packs: [pack] })).toThrow();
  }
  for (const key of neonAssetKeys) {
    for (const invalid of ['', '../variant', 'Some Asset', 'x'.repeat(81), 1]) {
      expect(() => validatePersonal({ ...initialPersonal, values: { [key]: invalid } })).toThrow();
    }
  }
  for (const [key, choices] of Object.entries(neonChoices)) {
    for (const choice of choices) {
      expect(() => validatePersonal({ ...initialPersonal, values: { [key]: choice } })).not.toThrow();
      expect(() => validateBook({ ...initialBook, base: { [key]: choice } })).toThrow();
    }
    expect(() => validatePersonal({ ...initialPersonal, values: { [key]: 'bogus' } })).toThrow();
  }
});

it('keeps Nyan pool order and distinguishes disabled pools from missing preferences', () => {
  const ids = ['nyan-cat', 'surfer-nyan'];
  const values = Object.fromEntries(neonPoolKeys.map((key) => [key, JSON.stringify(ids)]));
  const profile = { ...initialPersonal, values: { ...values, neonBalloonPool: '[]' } };
  expect(validatePersonal(JSON.parse(JSON.stringify(profile)))).toEqual(profile);
  expect(parseNeonPool(profile.values.neonBalloonPool)).toEqual([]);
  expect(parseNeonPool(values.neonCatPool)).toEqual(ids);
  expect(parseNeonPool(initialPersonal.values.neonCatPool)).toBeUndefined();
  for (const [key, value] of Object.entries(values)) {
    const pack = { ...initialBook.packs[0], values: { [key]: value } };
    expect(() => validateBook({ ...initialBook, base: { [key]: value } })).toThrow();
    expect(() => validateBook({ ...initialBook, packs: [pack] })).toThrow();
  }
  for (const value of [
    '[',
    '{}',
    ['nyan-cat'],
    '[1]',
    '["none"]',
    '["nyan-cat","nyan-cat"]',
    '["../nyan-cat"]',
    JSON.stringify(['x'.repeat(81)]),
    JSON.stringify(Array.from({ length: 1001 }, (_, index) => `cat-${index}`)),
    ' '.repeat(85000) + '[]'
  ]) {
    expect(() => validatePersonal({ ...initialPersonal, values: { neonCatPool: value } })).toThrow();
  }
});

it('accepts whole-number Nyan scene controls within their profile-only ranges', () => {
  for (const [key, [min, max]] of Object.entries(neonLaunchRanges)) {
    for (const value of [String(min), String(max)]) {
      const profile = { ...initialPersonal, values: { [key]: value } };
      expect(validatePersonal(profile)).toEqual(profile);
      expect(() => validateBook({ ...initialBook, base: profile.values })).toThrow();
    }
    const fractions = key === 'neonYeetDamping' ? ['0.0001', '100.001', '1.', '.2', '1e-2'] : ['1.5'];
    for (const value of [String(min - 1), String(max + 1), ...fractions, '01', '1\n', 1, '']) {
      expect(() => validatePersonal({ ...initialPersonal, values: { [key]: value } })).toThrow();
    }
  }
});

it('accepts fractional Yeet damping only in personal settings', () => {
  for (const neonYeetDamping of ['0.001', '0.12', '1.5', '99.999']) {
    const values = { neonYeetDamping };
    expect(validatePersonal({ ...initialPersonal, values }).values).toEqual(values);
    expect(() => validateBook({ ...initialBook, base: values })).toThrow();
  }
});

it('keeps every WAAAGH! effect profile-only with explicit choices', () => {
  for (const [key, choices] of Object.entries(orkChoices)) {
    for (const value of choices) {
      const values = { [key]: value, puppyExtreme: 'false' };
      expect(validatePersonal({ ...initialPersonal, values }).values).toEqual(values);
      expect(() => validateBook({ ...initialBook, base: { [key]: value } })).toThrow();
    }
    for (const value of [true, 'bogus', 0]) {
      expect(() => validatePersonal({ ...initialPersonal, values: { [key]: value } })).toThrow();
    }
  }
});

it('keeps N23 off for existing profiles until enabled', () => {
  expect(resolve(initialBook, initialPersonal).showN23).toBe('false');
  const profile = validatePersonal({ ...initialPersonal, values: { showN23: 'true' } });
  expect(resolve(initialBook, profile).showN23).toBe('true');
  expect(resolve(initialBook, { ...profile, values: { showN23: 'false' } }).showN23).toBe('false');
});

it('validates each Test theme option and keeps effects out of shared packs', () => {
  for (const [key, options] of Object.entries(testChoices)) {
    for (const value of options) {
      const profile = { ...initialPersonal, values: { visualTheme: 'Test', [key]: value } };
      expect(validatePersonal(profile)).toEqual(profile);
    }
    expect(() => validatePersonal({ ...initialPersonal, values: { [key]: 'invalid' } })).toThrow();
    expect(() => validateBook({ ...initialBook, base: { [key]: options[0] } })).toThrow();
  }
});

it('starts Nyan quietly and preserves an existing scene until the mode is changed', () => {
  expect(isExtremeNyan({ visualTheme: 'Nyan', puppyExtreme: 'true' })).toBe(false);
  expect(isExtremeNyan({ neonCatPool: '["aqua--gif"]' })).toBe(true);
  expect(isExtremeNyan({ neonExtreme: 'false', neonMusic: 'always' })).toBe(false);
  expect(isExtremeNyan({ neonExtreme: 'true' })).toBe(true);
});
