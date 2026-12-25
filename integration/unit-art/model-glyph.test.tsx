import { fireEvent, render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { factionGlyphs } from './faction-glyphs';
import {
  CatalogueModels,
  ModelGlyph,
  ModelPortrait,
  RulesModelTitle,
  configuredAssignment
} from './model-glyph';
import { orkGlyphPaths } from './ork-glyph-paths';

// These checks cover the built-in glyphs. The user's saved overrides can change
// independently, including replacing a single glyph with a pair.
vi.mock('@/weapon-icons/assignments.json', () => ({
  default: { version: 1, models: {}, weapons: {} }
}));

describe('model art', () => {
  it('preserves ordered paired glyph overrides from configuration values', () => {
    expect(
      configuredAssignment(
        { 'model:kombi-skorcha': 'glyph:skorch:0|glyph:skorch:1' },
        'Kombi-skorcha'
      )
    ).toEqual(['glyph:skorch:0', 'glyph:skorch:1']);
  });

  it('uses readable default and catalogue icon sizes', () => {
    const { container } = render(
      <>
        <ModelGlyph faction="orks" role="Boy" />
        <CatalogueModels
          sheet={{
            id: 'intercessors',
            factionSlug: 'space-marines',
            slug: 'intercessors',
            name: 'Intercessors'
          }}
        />
      </>
    );
    expect(container.querySelector('svg')).toHaveAttribute('width', '26');
    expect(container.querySelectorAll('svg')[1]).toHaveAttribute('width', '22');
  });

  it.each([
    ['Boy', 'ork-boy'],
    ['Beast Snagga Boy', 'ork-snagga'],
    ['Nob', 'ork-nob'],
    ['Biker Nob', 'ork-nob'],
    ['Meganob', 'ork-meganob'],
    ['Nob on Smasha Squig', 'ork-nob'],
    ['Gretchin', 'ork-grot'],
    ['Spanners', 'ork-mek'],
    ['Big Mek', 'ork-mek'],
    ['Dakkajet', 'ork-flya'],
    ['Blitza-bommer', 'ork-bommer'],
    ['Wazbom Blastajet', 'ork-blastajet'],
    ['Deffkopta', 'ork-kopta'],
    ['Odd Boy', 'ork-oddboy'],
    ['Mad Dok Grotsnik', 'ork-painboy'],
    ['Runtherd', 'ork-runtherd'],
    ['Stormboy', 'ork-stormboy'],
    ['Grot Mega-tank', 'ork-tank'],
    ['Big ’Ed Bossbunka', 'ork-bunker'],
    ['Rukkatrukk Squigbuggy', 'ork-buggy']
  ])('draws the %s role next to the text label', (role, glyph) => {
    const { container } = render(<ModelGlyph faction="orks" role={role} />);
    expect(container.firstChild).toHaveAttribute('data-glyph', glyph);
    expect(container.firstChild).toHaveAttribute('aria-hidden', 'true');
    expect(container.querySelector('[data-glyph-mark]')).toBeNull();
  });

  it.each([
    ['Weirdboy', orkGlyphPaths.oddboy, 'warp'],
    ['Weirdboy Boss', orkGlyphPaths.oddboy, 'boss'],
    ['Warboss in Mega Armour', orkGlyphPaths.meganob, 'boss'],
    ['Big Mek in Mega Armour', orkGlyphPaths.meganob, 'mek'],
    ['Kaptin', orkGlyphPaths.flashGit, 'boss'],
    ['Boss Zagstruk', orkGlyphPaths.stormboy, 'boss'],
    ['Boss Snikrot', orkGlyphPaths.kommando, 'boss'],
    ['Kill Rig', orkGlyphPaths.rig, 'warp']
  ])('pairs the %s glyph with its second mark', (role, path, mark) => {
    const { container } = render(<ModelGlyph faction="orks" role={role} />);
    const [silhouette, modifier] = container.querySelectorAll('path');
    expect(silhouette).toHaveAttribute('d', path);
    expect(modifier).toHaveAttribute('data-glyph-mark', mark);
    expect(modifier).toHaveAttribute('d');
  });

  it('keeps a combo mark and the role dot when two roles share the same icon', () => {
    const { container } = render(
      <ModelGlyph faction="orks" role="Wurrboy" roles={['Weirdboy', 'Wurrboy']} />
    );
    expect(container.querySelector('[data-glyph-mark="warp"]')).toBeInTheDocument();
    expect(container.querySelector('circle')).toBeInTheDocument();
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
      id: 'boyz',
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
