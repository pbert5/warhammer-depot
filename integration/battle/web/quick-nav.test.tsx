import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import UnitsTab from '@/routes/rosters/[rosterId]/_components/units-tab';
import { createMockDatasheet, createMockRoster, createMockRosterUnit } from '@/test/mock-data';
import { TestWrapper } from '@/test/test-utils';
import { UnitViewProvider, UnitViewSwitch } from '@/unit-art/unit-view';

it('keeps Quick nav local to the roster without overriding the shared card layout', async () => {
  render(
    <TestWrapper>
      <UnitViewProvider>
        <UnitViewSwitch />
        <UnitsTab roster={createMockRoster()} />
      </UnitViewProvider>
    </TestWrapper>
  );
  const roster = within(await screen.findByTestId('units-tab'));
  const [library] = screen.getAllByRole('group', { name: 'Card layout' });
  fireEvent.click(roster.getByRole('button', { name: 'Grid view' }));
  fireEvent.click(roster.getByRole('button', { name: 'Quick nav' }));
  expect(roster.getByRole('button', { pressed: true, name: 'Quick nav' })).toBeVisible();
  expect(roster.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'false');
  expect(within(library).getByRole('button', { name: 'Quick nav', pressed: false })).toBeVisible();
  expect(within(library).getByRole('button', { name: 'Grid view', pressed: true })).toBeVisible();
  fireEvent.click(roster.getByRole('button', { name: 'Grid view' }));
  expect(roster.queryByRole('group', { name: 'Quick nav units' })).toBeNull();
  expect(roster.getByRole('button', { name: /Unit sheet for/ })).toBeVisible();
});

it('falls back to the picker for a missing preview and never claims an unknown unit is destroyed', async () => {
  const unit = createMockRosterUnit({
    datasheet: createMockDatasheet({ name: 'Custom unit', unitComposition: [], models: [] }),
    modelCost: { ...createMockRosterUnit().modelCost, description: 'Variable' }
  });
  render(
    <TestWrapper initialEntries={['/rosters/example?view=quick&preview=removed']}>
      <UnitsTab roster={createMockRoster({ units: [unit] })} />
    </TestWrapper>
  );
  const picker = await screen.findByRole('group', { name: 'Quick nav units' });
  const button = within(picker).getByRole('button', { name: 'Custom unit' });
  expect(button).toBeEnabled();
  expect(button).not.toHaveTextContent(/0\/0|destroyed/i);
  expect(screen.queryByRole('dialog')).toBeNull();
});

it('remembers quick nav density and artwork independently of card grids', async () => {
  const renderRoster = () => render(
    <TestWrapper initialEntries={['/rosters/example?view=quick']}>
      <UnitViewProvider>
        <UnitsTab roster={createMockRoster()} />
      </UnitViewProvider>
    </TestWrapper>
  );
  const first = renderRoster();
  const open = async (name = 'Quick view settings') => {
    fireEvent.click(await screen.findByRole('button', { name }));
    return within(await screen.findByRole('dialog', { name }));
  };
  const settings = await open();
  fireEvent.click(settings.getByRole('button', { name: '1 per row' }));
  expect(settings.getByRole('button', { name: 'Fewer columns' })).toBeDisabled();
  fireEvent.click(settings.getByRole('button', { name: 'More columns' }));
  expect(settings.getByRole('button', { name: '2 per row', pressed: true })).toBeVisible();
  fireEvent.click(settings.getByLabelText('Show icons'));
  fireEvent.click(settings.getByLabelText('Show points'));
  fireEvent.click(settings.getByLabelText('Show thumbnails'));
  first.unmount();

  renderRoster();
  const saved = await open();
  expect(saved.getByLabelText('Show icons')).not.toBeChecked();
  expect(saved.getByLabelText('Show thumbnails')).toBeChecked();
  expect(saved.getByLabelText('Show points')).toBeChecked();
  expect(saved.getByRole('button', { name: '2 per row', pressed: true })).toBeVisible();
  fireEvent.click(saved.getByRole('button', { name: 'Done' }));
  fireEvent.click(screen.getByRole('button', { name: 'Grid view' }));
  const cards = await open('Grid settings');
  expect(cards.getByRole('button', { name: 'Auto', pressed: true })).toBeVisible();
  expect(cards.getByLabelText('Show icons')).toBeChecked();
  localStorage.removeItem('depot:grid:quick');
});

it('nests a leader with passengers and protects a shared roster from organization', async () => {
  const units = ['Truck', 'Squad', 'Leader'].map((id) => createMockRosterUnit({
    id, datasheet: createMockDatasheet({ name: id }),
    attachedToUnitId: id === 'Leader' ? 'Squad' : null
  }));
  const roster = createMockRoster({
    units, transports: [{ transportId: 'Truck', unitId: 'Squad' }],
    _sharing: { ownerId: 'owner', ownerName: 'Player', revision: '1', access: 'view' }
  });
  render(
    <TestWrapper initialEntries={['/rosters/example?view=quick']}>
      <UnitsTab roster={roster} />
    </TestWrapper>
  );
  const picker = await screen.findByRole('group', { name: 'Quick nav units' });
  expect(picker.querySelectorAll(':scope > .quick-group')).toHaveLength(1);
  expect(picker.querySelector('.quick-child .quick-child')).toHaveTextContent('Leader');
  expect(picker).toHaveTextContent('Aboard');
  expect(screen.queryByRole('button', { name: 'Organize' })).toBeNull();
});
