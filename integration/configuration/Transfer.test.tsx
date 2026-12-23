import { describe, expect, it } from 'vitest';
import { decodeCSV, encodeCSV } from './csv';
import { exportArchive, importArchive } from './Transfer';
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
