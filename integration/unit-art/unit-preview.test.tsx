import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { UnitPreview } from './unit-preview';

const entry = (slug: string, name: string) => ({
  datasheet: { id: slug, slug, name, factionSlug: 'orks' }
});

describe('UnitPreview', () => {
  it('shows distinct unit glyphs in order and counts additional unit types', () => {
    const trukk = entry('trukk', 'Trukk');
    render(<UnitPreview entries={[
      trukk,
      entry('deffkopta', 'Deffkopta'),
      trukk,
      entry('gretchin', 'Gretchin'),
      entry('stormboyz', 'Stormboyz'),
      entry('warboss', 'Warboss')
    ]} />);

    const preview = screen.getByRole('img', {
      name: 'Unit preview: Trukk, Deffkopta, Gretchin, Stormboyz, 1 more unit type'
    });
    expect(Array.from(preview.querySelectorAll('[title]'), (item) => item.getAttribute('title'))).toEqual([
      'Trukk', 'Deffkopta', 'Gretchin', 'Stormboyz', '1 more unit type'
    ]);
    expect(within(preview).getByTitle('Trukk').querySelector('[data-glyph="ork-trukk"]')).toBeInTheDocument();
    expect(within(preview).getByText('+1')).toBeInTheDocument();
  });

  it('omits the preview when the army is empty', () => {
    render(<UnitPreview entries={[]} />);
    expect(screen.queryByRole('img')).toBeNull();
  });
});
