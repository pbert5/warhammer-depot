import { type CSSProperties } from 'react';
import atlas from './ork-glyphs.webp';
import library from './ork-glyphs';

export const orkGlyphs = library.glyphs;
export type OrkGlyphEntry = (typeof orkGlyphs)[number];

const glyphsById = new Map(orkGlyphs.map((glyph) => [glyph.id, glyph]));

export function getOrkGlyph(id: string): OrkGlyphEntry | undefined {
  return glyphsById.get(id);
}

const maskImage = `url(${atlas})`;
const maskSize = `${library.columns * 100}% ${library.rows * 100}%`;

export function orkGlyphMask(glyph: OrkGlyphEntry, variant = 0): CSSProperties {
  const cell = glyph.first + (variant >= 0 && variant < glyph.variants && Number.isInteger(variant) ? variant : 0);
  const column = cell % library.columns;
  const row = Math.floor(cell / library.columns);

  return {
    maskImage,
    maskSize,
    maskRepeat: 'no-repeat',
    maskPosition: `${(100 * column) / (library.columns - 1)}% ${(100 * row) / (library.rows - 1)}%`
  };
}
