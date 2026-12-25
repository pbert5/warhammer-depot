import type { depot } from '@depot/core';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import WargearTable from './index';

const name = 'Shoota';
const datasheetId = '000004227';
const wargear: depot.Wargear[] = [
  {
    id: `${datasheetId}-1`,
    datasheetId,
    line: '1',
    name,
    type: 'Ranged',
    profiles: [
      {
        datasheetId,
        line: '1',
        lineInWargear: '1',
        dice: '',
        name,
        description: 'LETHAL HITS: non-MONSTER/VEHICLE, Rapid Fire 1, Conversion',
        range: '18',
        type: 'Ranged',
        a: '2',
        bsWs: '5',
        s: '4',
        ap: '0',
        d: '1'
      }
    ]
  }
];
const meleeWargear: depot.Wargear[] = [{
  ...wargear[0],
  id: `${datasheetId}-2`,
  name: 'Close combat weapon',
  type: 'Melee',
  profiles: [{ ...wargear[0].profiles[0], name: 'Close combat weapon', type: 'Melee', range: '', bsWs: '3', description: '' }]
}];

describe('WargearTable rule reference', () => {
  it('opens the selected ability and shows the weapon’s target or range qualification', () => {
    render(<WargearTable title="Ranged Wargear" type="Ranged" wargear={wargear} />);

    const lethal = 'LETHAL HITS: non-MONSTER/VEHICLE';
    const row = screen.getByText('Shoota', { exact: true }).closest('tr');
    expect(row?.querySelector('[data-weapon-glyph="nob"]')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: lethal }));
    const lethalSheet = screen.getByRole('dialog', { name: lethal });
    expect(lethalSheet).toHaveTextContent('automatic wound');
    expect(lethalSheet).toHaveTextContent('neither MONSTER nor VEHICLE');
    fireEvent.click(within(lethalSheet).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog', { name: lethal })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Rapid Fire 1' }));
    const rapidFireSheet = screen.getByRole('dialog', { name: 'Rapid Fire 1' });
    expect(rapidFireSheet).toHaveTextContent('1 extra attack die');
    expect(rapidFireSheet).toHaveTextContent('Shoota reaches half range at 9″.');
    expect(screen.getByText('Conversion')).toBeVisible();
    fireEvent.click(within(rapidFireSheet).getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'Conversion, Shoota' }));
    expect(screen.getByRole('dialog', { name: 'Conversion' })).toHaveTextContent('no matching rule');
  });

  it('provides the stat key using the same compact table heading', () => {
    render(<WargearTable title="Selected Wargear" type="Mixed" wargear={wargear} />);
    expect(screen.queryByText('Ballistic Skill', { exact: false })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Selected Wargear stat key' }));
    const sheet = screen.getByRole('dialog', { name: 'Weapon stat key' });
    expect(sheet).toHaveTextContent('Ballistic Skill');
    expect(sheet).toHaveTextContent('Weapon Skill');
  });

  it('keeps the ranged arrow and melee mark in table range cells', () => {
    const { rerender } = render(<WargearTable title="Ranged Wargear" type="Ranged" wargear={wargear} />);
    const ranged = screen.getByRole('button', { name: /Range, 18", Shoota/ });
    expect(ranged).toHaveTextContent('18');
    expect(ranged.querySelectorAll('.range-effects path')).toHaveLength(1);

    rerender(<WargearTable title="Melee Wargear" type="Melee" wargear={meleeWargear} />);
    const melee = screen.getByRole('button', { name: /Range, –, Close combat weapon/ });
    expect(melee.querySelector('[data-profile-mark="melee"]')).toBeInTheDocument();
    fireEvent.click(melee);
    expect(screen.getByRole('dialog', { name: 'Range' })).toHaveTextContent('engaged');
  });

  it('uses the datasheet’s own rule text for a profile-specific keyword', () => {
    const ability: depot.Ability = {
      id: 'conversion',
      name: 'Conversion',
      legend: '',
      factionId: 'test',
      type: 'Wargear profile',
      description: '<p>This is the <strong>profile-specific</strong> rule.</p>'
    };
    render(<WargearTable title="Selected Wargear" type="Mixed" wargear={wargear} abilities={[ability]} />);

    fireEvent.click(screen.getByRole('button', { name: 'Conversion' }));
    const dialog = screen.getByRole('dialog', { name: 'Conversion' });
    expect(dialog).toHaveTextContent('This is the profile-specific rule.');
    expect(within(dialog).getByText('profile-specific').tagName).toBe('STRONG');
  });
});
