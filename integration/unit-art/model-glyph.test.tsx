import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { factionGlyphs } from './faction-glyphs';
import { CatalogueModels, ModelGlyph, ModelPortrait, RulesModelTitle } from './model-glyph';

describe('model art', () => {
  it.each([
    ['Boy', 'ork-boy'],
    ['Beast Snagga Boy', 'ork-boy'],
    ['Nob', 'ork-nob'],
    ['Nob on Smasha Squig', 'ork-nob'],
    ['Gretchin', 'ork-grot'],
    ['Spanners', 'ork-mek']
  ])('draws the %s role next to the text label', (role, glyph) => {
    const { container } = render(<ModelGlyph faction="orks" role={role} />);
    expect(container.firstChild).toHaveAttribute('data-glyph', glyph);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
  });

  it('provides distinct artwork for the other catalogue factions', () => {
    expect(Object.keys(factionGlyphs)).toHaveLength(24);
    expect(new Set(Object.values(factionGlyphs)).size).toBe(24);
  });

  it('distinguishes leaders and specialists from rank and file in mixed units', () => {
    const roles = ['Sergeant', 'Intercessor', 'Gunner'];
    const { container } = render(
      <>
        {roles.map((role) => (
          <ModelGlyph key={role} role={role} roles={roles} faction="space-marines" />
        ))}
      </>
    );
    const icons = Array.from(container.querySelectorAll('svg'));
    expect(new Set(icons.map((icon) => icon.innerHTML)).size).toBe(3);
    expect(icons[1].querySelector('path')).toHaveAttribute('d', factionGlyphs['space-marines']);
  });

  it('keeps a single labelled glyph for each Rules profile when photos are unavailable', () => {
    const sheet = {
      factionSlug: 'orks',
      slug: 'boyz',
      name: 'Boyz',
      models: [{ name: 'Boy' }, { name: 'Nob' }]
    };
    const { container } = render(
      <>
        <CatalogueModels sheet={sheet} />
        <RulesModelTitle sheet={sheet} model={{ name: 'Boy', baseSize: '32mm' }} />
      </>
    );
    container.querySelectorAll('img').forEach((img) => fireEvent.error(img));
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelectorAll('[data-glyph="ork-boy"]')).toHaveLength(2);
    expect(container.querySelectorAll('[data-glyph="ork-nob"]')).toHaveLength(1);
    expect(container).toHaveTextContent('Boy[32mm]');
  });

  it('never substitutes a squad photo or borrows another faction’s portrait', () => {
    const { container } = render(
      <ModelPortrait sheet={{ factionSlug: 'necrons', slug: 'boyz' }} modelKey="Boy 1" role="Boy" />
    );
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('path')).toHaveAttribute('d', factionGlyphs.necrons);
  });
});
