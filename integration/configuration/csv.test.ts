import { describe, expect, it } from 'vitest';
import { decodeBook, decodeCSV, encodeBook, encodeCSV } from './csv';

describe('configuration CSV', () => {
  it('round trips quoted commas, line breaks, unicode, leading zeroes and paired glyphs', () => {
    const rows = [
      ['key', 'value'],
      ['weapon:kombi-skorcha', '00,paired|glyph\nnext'],
      ['name', '☃']
    ];
    expect(decodeCSV(encodeCSV(rows))).toEqual(rows);
  });

  it('round trips a sparse workbook deterministically', () => {
    const book = {
      version: 1 as const,
      base: { textScale: '0', 'weapon:kombi-skorcha': 'a|b' },
      packs: [{ id: 'tabletop', name: 'Tabletop', archived: false, values: { textScale: '110' } }]
    };
    expect(decodeBook(encodeBook(book))).toEqual(book);
    expect(encodeBook(book)).toEqual(encodeBook(book));
  });
});
