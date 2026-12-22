import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getOrkGlyph, orkGlyphMask, orkGlyphs } from './ork-glyph';
import { WeaponIcon } from './weapon-icon';
import { weaponGlyphId } from './weapon-glyph';
import manifest from './ork-glyphs';

describe('Ork glyph library', () => {
  it('indexes every symbol and alternate form without overlaps', () => {
    const ids = orkGlyphs.map(({ id }) => id);
    const cells = orkGlyphs.flatMap(({ first, variants }) =>
      Array.from({ length: variants }, (_, offset) => first + offset)
    );
    expect(new Set(ids).size).toBe(252);
    expect(cells).toEqual(Array.from({ length: 419 }, (_, index) => index));
    expect(cells.at(-1)).toBeLessThan(manifest.columns * manifest.rows);

    const clan = getOrkGlyph('bad-moons')!;
    expect(orkGlyphMask(clan, 4).maskPosition).not.toBe(orkGlyphMask(clan).maskPosition);
  });
});

describe('weapon glyphs', () => {
  it.each([
    ['Big Shoota', 'ranged', 'dakka'],
    ['Kustom Mega-blasta', 'ranged', 'zzap'],
    ['Busta Rokkit', 'ranged', 'rokkit'],
    ['Twin-linked heavy flamer', 'ranged', 'skorch'],
    ['Bolt rifle', 'ranged', 'eavy-weapon'],
    ['Power Klaw', 'melee', 'snaga'],
    ['Kustom Choppa', 'melee', 'dreg'],
    ['Astartes chainsword', 'melee', 'buzz'],
    ['Unlisted ranged profile', 'ranged', 'dakka'],
    ['Unlisted melee profile', 'melee', 'dreg'],
    ['Unlisted loadout', undefined, 'speshul-weapon']
  ] as const)('uses the shared glyph for %s', (name, kind, id) => {
    expect(weaponGlyphId(name, kind)).toBe(id);
    expect(getOrkGlyph(id)).toBeDefined();
  });

  it('keeps the text as the accessible name', () => {
    render(<button><WeaponIcon name="Slugga" kind="ranged" />Slugga</button>);
    const glyph = screen.getByRole('button', { name: 'Slugga' }).querySelector('[data-weapon-glyph]');
    expect(glyph).toHaveAttribute('data-weapon-glyph', 'slug');
    expect(glyph).toHaveAttribute('aria-hidden', 'true');
  });
});
