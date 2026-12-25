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
  expect(within(library).queryByRole('button', { name: 'Quick nav' })).toBeNull();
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
