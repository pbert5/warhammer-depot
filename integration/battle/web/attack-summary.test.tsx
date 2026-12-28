import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { createMockRosterUnit, mockDatasheet } from '@/test/mock-data';
import { TestWrapper } from '@/test/test-utils';
import { AttackSummary } from './attack-summary';
import { battleLoadout } from './attacks';

async function renderAttack(description: string) {
  const weapon = mockDatasheet.wargear[0];
  const unit = createMockRosterUnit({
    modelCost: { ...mockDatasheet.modelCosts[0], description: '1 model' },
    selectedWargear: [{
      ...weapon,
      bearers: ['Captain 1'],
      profiles: [{ ...weapon.profiles[0], description }]
    }]
  });
  render(<AttackSummary squad={{ ...battleLoadout(unit), dead: new Set() }} />, { wrapper: TestWrapper });
  await screen.findByTestId('attack-summary');
}

it('distinguishes restricted hits from unconditional hits and explains the printed target restriction', async () => {
  await renderAttack('LETHAL HITS: non-MONSTER/VEHICLE, [Sustained Hits D3]');
  const hits = screen.getByRole('button', { name: /LETHAL HITS: non-MONSTER\/VEHICLE/ });
  expect(hits).toHaveTextContent('LH*');
  expect(screen.getByRole('button', { name: /Sustained Hits D3/ })).toHaveTextContent('SHD3');
  fireEvent.click(hits);
  const popup = screen.getByRole('dialog', { name: 'LETHAL HITS: non-MONSTER/VEHICLE' });
  expect(popup).toHaveTextContent('Bolt pistol');
  expect(popup).toHaveTextContent('automatic wound');
  expect(popup).toHaveTextContent('neither MONSTER nor VEHICLE');
  fireEvent.keyDown(popup, { key: 'Escape' });
  expect(hits).toHaveFocus();
});

it('keeps numbered effects and avoids repeating rules already shown by the range arrow', async () => {
  await renderAttack('Lethal Hits, Blast 2, Torrent, Rapid Fire 2');
  expect(screen.getByRole('button', { name: /Lethal Hits/ })).toHaveTextContent(/^LH$/);
  expect(screen.getByRole('button', { name: /^Blast 2/ })).toHaveTextContent('B2');
  expect(screen.getAllByRole('button', { name: /Torrent|Rapid Fire/ })).toEqual([
    screen.getByRole('button', { name: /^Range,/ })
  ]);
});

it('keeps unrecognized terms legible and points to the datasheet when coverage is missing', async () => {
  await renderAttack('Unknown effect');
  fireEvent.click(screen.getByText('Unknown effect'));
  const popup = await screen.findByRole('dialog', { name: 'Unknown effect' });
  expect(popup).toHaveTextContent('no matching rule');
  expect(popup).toHaveTextContent('Full datasheet');
});
