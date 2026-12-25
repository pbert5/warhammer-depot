import { zipSync, strToU8 } from 'fflate';
import { describe, expect, it } from 'vitest';
import { decodeCSV, encodeCSV } from './csv';
import {
  exportArchive,
  importArchive,
  exportCSVSheet,
  importCSVSheet,
  exportLegacyJSON,
  importLegacyJSON
} from './Transfer';
import type { Personal, Workbook } from './schema';

const book: Workbook = {
  version: 1,
  base: {
    font: 'system-ui',
    'model:boy': 'glyph:bad-moons:1',
    'weapon:kombi-skorcha': 'glyph:dakka:1',
    spacing: '0'
  },
  packs: [
    {
      id: 'compact',
      name: 'Compact',
      archived: false,
      values: { catalogueSize: '18', 'layout:orks/boyz': 'grouped' }
    },
    { id: 'tabletop', name: 'Tabletop', archived: false, values: { catalogueSize: '28' } }
  ]
};
const personal: Personal = {
  version: 1,
  packId: 'compact',
  values: { catalogueSize: '32' },
  favourites: ['glyph:dakka:1']
};

describe('configuration transfer', () => {
  it('round-trips current legacy assignments including ordered pairs, Drukhari symbols and unit groups', () => {
    const source = {
      ...book,
      base: {
        ...book.base,
        'model:megatrakk-scrapjet': 'model:trukk|glyph:rokkit:0',
        'model:squighog-boy': 'default|glyph:squighog:0',
        'drukhari:raider': 'wych-cult',
        'group:000003861': 'false'
      }
    };
    const sheet = exportCSVSheet(source, 'symbols');
    expect(importCSVSheet(sheet, book, 'symbols').book?.base).toMatchObject(source.base);
    const legacy = JSON.parse(exportLegacyJSON(source));
    expect(legacy.models['megatrakk-scrapjet']).toEqual(['model:trukk', 'glyph:rokkit:0']);
    expect(legacy.models['squighog-boy']).toEqual(['default', 'glyph:squighog:0']);
    expect(legacy.drukhariModels.raider).toBe('wych-cult');
    expect(legacy.unitGroups['000003861']).toBe(false);
    expect(importLegacyJSON(JSON.stringify(legacy), book).book?.base).toMatchObject(source.base);
  });

  it('round-trips a complete CSV ZIP deterministically and excludes personal values', () => {
    const archive = exportArchive(book, { kind: 'all', personal });
    const result = importArchive(archive, book, personal);
    expect(result.book).toEqual(book);
    expect(result.personal).toBeUndefined();
    expect(Array.from(archive)).toEqual(
      Array.from(
        exportArchive(book, {
          kind: 'all',
          personal: { ...personal, values: { private: 'different' } }
        })
      )
    );
  });

  it('exports and merges one pack without replacing another pack', () => {
    const result = importArchive(exportArchive(book, { kind: 'pack', packId: 'compact' }), book);
    expect(result.book?.packs.find((pack) => pack.id === 'compact')?.values.catalogueSize).toBe(
      '18'
    );
    expect(result.book?.packs.find((pack) => pack.id === 'tabletop')).toEqual(book.packs[1]);
  });

  it('rejects foreign pack IDs before changing the book', () => {
    const foreign = { ...book, packs: [{ ...book.packs[0], id: 'from-another-depot' }] };
    expect(() => importArchive(exportArchive(foreign, { kind: 'all' }), book)).toThrow(
      /unknown pack ID/
    );
    expect(book).toEqual(book);
  });

  it('keeps quoted commas, line breaks, Unicode, leading zeroes and paired glyphs', () => {
    const source = {
      ...book,
      base: {
        ...book.base,
        'label:orks/boy/nob': 'quoted, "text" 日本語',
        'weapon:kombi-skorcha': 'glyph:dakka:1|glyph:dakka:2'
      }
    };
    expect(importArchive(exportArchive(source), book).book).toEqual(source);
  });

  it('imports a single sheet as a merge and leaves unrelated rows intact', () => {
    const changed = { ...book, base: { ...book.base, font: 'Arial' } };
    const result = importArchive(
      exportArchive(changed, { kind: 'sheet', sheet: 'appearance' }),
      book
    );
    expect(result.book?.base.font).toBe('Arial');
    expect(result.book?.base['model:boy']).toBe('glyph:bad-moons:1');
  });

  it('round-trips a personal archive separately', () => {
    const result = importArchive(exportArchive(book, { kind: 'personal', personal }), book);
    expect(result.personal).toEqual(personal);
    expect(result.book).toBeUndefined();
  });

  it('imports representable legacy assignments into defaults', () => {
    const result = importArchive(exportArchive(book, { kind: 'legacy' }), book);
    expect(result.book?.base['model:boy']).toBe('glyph:bad-moons:1');
    expect(result.warnings[0]).toMatch(/Legacy/);
  });

  it('CSV codec preserves quoted commas, line breaks, Unicode and leading zeroes', () => {
    const rows = [['key', 'quoted, "text"\n日本語', '0012']];
    expect(decodeCSV(encodeCSV(rows))).toEqual(rows);
  });
});

it('keeps sheet CSV editable as individual columns and merges a single edited row', () => {
  const csv = exportCSVSheet(book, 'appearance');
  expect(csv.split('\r\n')[0]).toBe('scope,packId,key,value');
  const next = importCSVSheet(
    'scope,packId,key,value\npack,compact,catalogueSize,21\n',
    book,
    'appearance'
  );
  expect(next.book?.packs[0].values).toEqual({ ...book.packs[0].values, catalogueSize: '21' });
  expect(next.book?.base).toEqual(book.base);
});
it('keeps apostrophes distinct from formula escaping and rejects dangerous keys', () => {
  const cells = [["'=already", "'quoted", '=1+1', '-3', '@text']];
  expect(decodeCSV(encodeCSV(cells))).toEqual(cells);
  expect(() =>
    importCSVSheet('scope,packId,key,value\nbase,base,__proto__,oops\n', book, 'appearance')
  ).toThrow();
});
it('refuses unexpected ZIP members and checks declarations', () => {
  const payload = (text: string) => Uint8Array.from(strToU8(text));
  const bad = zipSync({ 'manifest.json': payload('{}'), 'unexpected.txt': payload('bad') });
  expect(() => importArchive(bad, book)).toThrow(/unsafe/);
  const missing = zipSync({
    'manifest.json': payload(
      JSON.stringify({
        version: 1,
        transferKind: 'all',
        format: 'depot-configuration',
        tables: ['packs.csv', 'values.csv']
      })
    )
  });
  expect(() => importArchive(missing, book)).toThrow(/missing/);
});
it('shows removals for a whole pack and keeps other packs untouched', () => {
  const next = { ...book, packs: [{ ...book.packs[0], values: {} }] };
  const result = importArchive(exportArchive(next, { kind: 'pack', packId: 'compact' }), book);
  expect(result.removed).toContain('pack:compact:catalogueSize');
  expect(result.book?.packs[1]).toEqual(book.packs[1]);
});
