import { guides } from './gang-guide-data';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Glyph } from './glyph';
import { orkMark, weaponType, type GlyphSubject } from './glyphs';
import { getOrkGlyph } from '@/weapon-icons/ork-glyph';
import catalogue from './catalogue.json';
import { goliathFighters } from './goliath-fighters';
import { gorkFighters } from '../gorkamunda/gork-fighters';
import { gorkGear, gorkGearHouses } from '../gorkamunda/gork-gear';
import { presets2026 } from './presets-2026';
import { statuses, statLabels } from './gang-model';
import { skillSets } from './skills-2026';

describe('Necromunda symbols', () => {
  it('renders a decorative, colorable mark for every listed identity and custom fallback', () => {
    const subjects: GlyphSubject[] = [
      ...[...catalogue.houses, ...gorkGearHouses, 'Hired Guns', 'Custom gang'].map((name) => ({
        kind: 'gang' as const,
        name
      })),
      ...[...catalogue.fighters, ...presets2026, ...guides.flatMap((guide) => guide.fighters), ...goliathFighters, ...gorkFighters].map(
        ({ name, role }) => ({ kind: 'fighter' as const, name, role })
      ),
      ...catalogue.vehicles.map(({ name }) => ({ kind: 'vehicle' as const, name })),
      ...statuses.map((name) => ({ kind: 'status' as const, name })),
      ...[...statLabels, 'Sv'].map((name) => ({ kind: 'stat' as const, name })),
      ...Object.keys(skillSets).map((name) => ({ kind: 'skill' as const, name })),
      { kind: 'fighter', name: 'Custom fighter' },
      { kind: 'vehicle', name: 'Custom ride' },
      { kind: 'equipment', name: 'Custom item' },
      { kind: 'trait', name: 'Custom trait' },
      { kind: 'rule', name: 'Custom rule' }
    ];
    const { container } = render(
      <>
        {subjects.map((s, i) => (
          <Glyph key={i} {...s} />
        ))}
      </>
    );
    const marks = [...container.querySelectorAll('[data-munda-glyph]')];
    expect(marks).toHaveLength(subjects.length);
    for (const mark of marks) {
      expect(mark).toHaveAttribute('aria-hidden', 'true');
      expect(mark).toHaveAttribute('data-symbol-color');
      if (mark.tagName === 'SPAN')
        expect(getOrkGlyph(mark.getAttribute('data-glyph')!)).toBeDefined();
    }
    const gangs = marks.filter((mark) => mark.getAttribute('data-munda-glyph') === 'gang');
    expect(new Set(gangs.map((mark) => mark.getAttribute('data-glyph'))).size).toBe(gangs.length);
  });

  it('preserves fighter roles and skill families across cards and named lookups', () => {
    expect(orkMark({ kind: 'fighter', name: 'Road Boss' })).toBe('boss');
    expect(orkMark({ kind: 'fighter', name: 'Goliath Forge Boss' })).toBe('nob');
    expect(orkMark({ kind: 'fighter', name: 'Custom', role: 'Leader' })).toBe('boss');
    expect(orkMark({ kind: 'fighter', name: 'Killa Kan' })).toBe('kan');
    expect(orkMark({ kind: 'skill', name: 'Sprint' })).toBe(
      orkMark({ kind: 'skill', name: 'Agility' })
    );
  });

  it('uses the shared weapon resolver across starter and mob lists without turning wargear into weapons', () => {
    const gear = [...catalogue.equipment, ...gorkGearHouses.flatMap((h) => gorkGear(h))];
    const { container } = render(
      <>
        {gear.map((item, i) => (
          <div key={i}>
            <Glyph kind="equipment" name={item.name} />
            {item.name}
          </div>
        ))}
      </>
    );
    gear.forEach((item, i) => {
      const weapon =
        'profiles' in item
          ? item.itemClass === 'Weapons' || item.profiles.length > 0
          : ['melee', 'basic', 'pistol', 'special', 'heavy', 'grenade'].includes(item.category);
      const entry = container.children[i];
      expect(!!entry.querySelector('[data-weapon-glyph]'), item.name).toBe(weapon);
      expect(entry.querySelector('[data-symbol-color]'), item.name).toBeTruthy();
    });
    expect(weaponType({ kind: 'equipment', name: 'Spud-jacker' })).toBe('melee');
    expect(weaponType({ kind: 'equipment', name: 'Ignition cannon' })).toBe('ranged');
    expect(weaponType({ kind: 'equipment', name: 'Goliath Mauler' })).toBeUndefined();
  });

  it.each([
    ['Lasgun', 'ranged', 'zzap'],
    ['Fighting Knife', 'melee', 'snik'],
    ['Unlisted', 'melee', 'dreg'],
    ['Unlisted', 'ranged', 'dakka']
  ])('uses the shared %s mark with %s metadata', (name, category, id) => {
    const { container } = render(<Glyph kind="weapon" name={name} category={category} />);
    expect(container.querySelector('[data-weapon-glyph]')).toHaveAttribute('data-weapon-glyph', id);
  });
});
