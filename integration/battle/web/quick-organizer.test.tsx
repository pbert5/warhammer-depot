import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { createMockDatasheet, createMockRoster, createMockRosterUnit } from '@/test/mock-data';
import { battleLoadout } from './attacks';
import { transportPlan } from './passengers';
import { quickGroups } from './quick-groups';
import { Organizer } from './quick-organizer';

const saveTransports = vi.fn();
vi.mock('@/contexts/roster/context', () => ({
  useRoster: () => ({ saveTransports })
}));

it('reorders locally and keeps the source selected after a failed passenger save', async () => {
  const units = ['Squad', 'Truck'].map((id) =>
    createMockRosterUnit({
      id,
      datasheet: createMockDatasheet({
        name: id,
        transport: id === 'Truck' ? 'This model has a transport capacity of 12 models.' : ''
      })
    })
  );
  const roster = createMockRoster({ units });
  const squads = units.map((unit) => ({
    ...battleLoadout(unit),
    models: [{ key: 'Model', equipment: [] }],
    dead: new Set<string>()
  }));
  const plan = transportPlan(roster, squads);
  const reorder = vi.fn();
  render(
    <Organizer
      roster={roster}
      plan={plan}
      groups={quickGroups(roster, plan, ['missing', 'Squad', 'Squad'])}
      squads={new Map(squads.map((squad) => [squad.unit.id, squad]))}
      reorder={reorder}
      finish={vi.fn()}
    />
  );
  const squad = screen.getByRole('button', { name: /^Squad/ });
  const truck = screen.getByRole('button', { name: /^Truck/ });
  fireEvent.click(truck);
  fireEvent.click(screen.getByRole('button', { name: 'Move before Squad' }));
  expect(reorder).toHaveBeenCalledWith(['Truck', 'Squad']);
  expect(saveTransports).not.toHaveBeenCalled();

  saveTransports.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce(undefined);
  fireEvent.click(squad);
  fireEvent.click(screen.getByRole('button', { name: 'Place in Truck' }));
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not save');
  expect(squad).toHaveAttribute('aria-pressed', 'true');
  fireEvent.click(truck);
  await waitFor(() => expect(squad).toHaveAttribute('aria-pressed', 'false'));
  expect(saveTransports).toHaveBeenLastCalledWith([{ unitId: 'Squad', transportId: 'Truck' }]);
});

it('offers only eligible bodyguards even when there are no transports', () => {
  const units = ['Leader', 'Squad', 'Vehicle'].map((id) =>
    createMockRosterUnit({
      id,
      datasheet: createMockDatasheet({
        id,
        name: id,
        leaders: id === 'Leader' ? [{ id: 'Squad', slug: 'squad' }] : []
      })
    })
  );
  const roster = createMockRoster({ units });
  const squads = units.map((unit) => ({ ...battleLoadout(unit), dead: new Set<string>() }));
  const plan = transportPlan(roster, squads);
  render(
    <Organizer
      roster={roster}
      plan={plan}
      groups={quickGroups(roster, plan, [])}
      squads={new Map(squads.map((squad) => [squad.unit.id, squad]))}
      reorder={vi.fn()}
      finish={vi.fn()}
    />
  );
  fireEvent.click(screen.getByRole('button', { name: /^Leader/ }));
  expect(screen.getByRole('button', { name: 'Attach to Squad' })).toBeEnabled();
  expect(screen.queryByRole('button', { name: 'Attach to Vehicle' })).toBeNull();
  expect(screen.getByRole('button', { name: 'On foot' })).toBeDisabled();
});

it('accepts drops over existing cargo and prevents an invalid drop from saving or sorting', async () => {
  saveTransports.mockClear();
  const units = ['Truck', 'Aboard', 'Fits', 'Too big'].map(id => createMockRosterUnit({
    id, datasheet: createMockDatasheet({
      name: id, transport: id === 'Truck' ? 'This model has a transport capacity of 2 models.' : ''
    })
  }));
  const first = { unitId: 'Aboard', transportId: 'Truck' };
  const roster = createMockRoster({ units, transports: [first] });
  const squads = units.map(unit => ({
    ...battleLoadout(unit), dead: new Set<string>(),
    models: (unit.id === 'Too big' ? ['One', 'Two'] : ['One']).map(key => ({ key, equipment: [] }))
  }));
  const plan = transportPlan(roster, squads);
  const reorder = vi.fn();
  render(<Organizer roster={roster} plan={plan} groups={quickGroups(roster, plan, [])}
    squads={new Map(squads.map(squad => [squad.unit.id, squad]))} reorder={reorder} finish={vi.fn()} />);
  const truck = screen.getByRole('button', { name: /^Truck/ });
  const cargo = screen.getByRole('button', { name: /^Aboard/ });
  expect(truck).toHaveAccessibleDescription('1/2 used · 1 left');
  const drag = { dataTransfer: { setData: vi.fn() } };
  fireEvent.dragStart(screen.getByRole('button', { name: /^Too big/ }), drag);
  fireEvent.dragOver(cargo, drag);
  expect(truck).toHaveAttribute('data-over', 'Won’t fit');
  fireEvent.drop(cargo, drag);
  expect(screen.getByRole('alert')).toHaveTextContent('Won’t fit in Truck');
  expect(saveTransports).not.toHaveBeenCalled();
  expect(reorder).not.toHaveBeenCalled();

  fireEvent.dragStart(screen.getByRole('button', { name: /^Fits/ }), drag);
  fireEvent.dragOver(cargo, drag);
  expect(truck).toHaveAttribute('data-over', 'Embark');
  fireEvent.drop(cargo, drag);
  await waitFor(() => expect(truck).toBeEnabled());
  expect(saveTransports).toHaveBeenCalledExactlyOnceWith([first, { unitId: 'Fits', transportId: 'Truck' }]);
});
