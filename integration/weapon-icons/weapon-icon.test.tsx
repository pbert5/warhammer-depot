import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { getOrkGlyph, orkGlyphMask, orkGlyphs } from './ork-glyph';
import { WeaponIcon } from './weapon-icon';
import { weaponGlyphs } from './weapon-glyph';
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
    ['Big Shoota', 'ranged', 'nob'],
    ['Kustom Mega-blasta', 'ranged', 'zzap'],
    ['Busta Rokkit', 'ranged', 'rokkit'],
    ['Twin-linked heavy flamer', 'ranged', 'skorch'],
    ['Bolt rifle', 'ranged', 'eavy-weapon'],
    ['Power Klaw', 'melee', 'snaga'],
    ['Kustom Krumpa', 'melee', 'snaga'],
    ['Astartes chainsword', 'melee', 'buzz'],
    ['Unlisted ranged profile', 'ranged', 'dakka'],
    ['Unlisted melee profile', 'melee', 'dreg'],
    ['Unlisted loadout', undefined, 'speshul-weapon']
  ] as const)('uses the shared glyph for %s', (name, kind, id) => {
    expect(weaponGlyphs(name, kind)).toEqual([{ id, variant: 0 }]);
    expect(getOrkGlyph(id)).toBeDefined();
  });

  it.each([
    ['Choppa', 'dreg', 0],
    ['Kustom Choppa', 'dreg', 1],
    ['Kustom Krumpa', 'snaga', 0],
    ['Slugga', 'slug', 2],
    ['Stikka Kannon', 'kannon', 2],
    ['Killkannon', 'kannon', 2],
    ['Mek Gun', 'kannon', 1],
    ['Smasha Gun', 'kannon', 1],
    ['Bubblechukka', 'kannon', 1],
    ['Kustom Mega-kannon', 'kannon', 1],
    ['Traktor Kannon', 'kannon', 1],
    ['Savage Horns and Hooves', 'gof', 0],
    ['’Eavy Lobba', 'chukk', 0],
    ['Close combat weapons', 'skar', 1]
  ] as const)('renders the selected atlas cell for %s', (name, id, variant) => {
    render(<button><WeaponIcon name={name} />{name}</button>);
    const glyph = screen.getByRole('button', { name }).querySelector<HTMLElement>('[data-weapon-glyph]');
    expect(glyph).toHaveAttribute('data-weapon-glyph', id);
    expect(glyph).toHaveAttribute('aria-hidden', 'true');
    expect(glyph?.style.maskPosition).toBe(orkGlyphMask(getOrkGlyph(id)!, variant).maskPosition);
  });

  it.each(['Kombi-skorcha', 'Kombi-skorcha - Shoota', 'Kombi-skorcha - Skorcha'])(
    'renders both decorative glyphs for %s',
    (name) => {
      render(<button><WeaponIcon name={name} kind="ranged" />{name}</button>);
      const glyphs = [...screen.getByRole('button', { name }).querySelectorAll('[data-weapon-glyph]')];
      expect(glyphs.map((glyph) => glyph.getAttribute('data-weapon-glyph'))).toEqual(['nob', 'skorch']);
      expect(glyphs.every((glyph) => glyph.getAttribute('aria-hidden') === 'true')).toBe(true);
    }
  );
});
