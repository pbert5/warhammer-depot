import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { UnitViewProvider, UnitViewSwitch, useUnitView } from './unit-view';

afterEach(() => {
  for (const key of ['unit-view', 'grid:quick', 'grid:cards', 'grid:list', 'roster-detachment-summaries']) {
    localStorage.removeItem('depot:' + key);
  }
});

const mount = () => render(<UnitViewProvider><UnitViewSwitch /></UnitViewProvider>);
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));

it('shows roster summaries by default and shares the preference across layouts', () => {
  const Status = () => useUnitView().showDetachmentSummaries ? <p>Roster summary</p> : null;
  const renderRoster = () => render(
    <UnitViewProvider>
      <UnitViewSwitch detachmentSummaryOption />
      <Status />
    </UnitViewProvider>
  );

  const first = renderRoster();
  expect(screen.getByText('Roster summary')).toBeVisible();
  click('List settings');
  const toggle = () => screen.getByRole('checkbox', { name: 'Show detachment summaries' });
  expect(toggle()).toBeChecked();
  fireEvent.click(toggle());
  expect(screen.queryByText('Roster summary')).toBeNull();
  click('Done');
  click('Grid view');
  click('Grid settings');
  expect(toggle()).not.toBeChecked();

  first.unmount();
  renderRoster();
  click('Grid settings');
  expect(toggle()).not.toBeChecked();
  fireEvent.click(toggle());
  expect(screen.getByText('Roster summary')).toBeVisible();
});

it('keeps the magnifier before the mode group and remembers the layout and its options', () => {
  const first = mount();
  const modes = screen.getByRole('group', { name: 'Card layout' });
  expect(within(modes).getAllByRole('button')).toHaveLength(3);
  const trigger = screen.getByRole('button', { name: 'List settings' });
  expect(modes.parentElement).toBe(trigger.parentElement);
  expect(trigger.compareDocumentPosition(modes) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  click('List settings');
  expect(screen.queryByText('Auto')).toBeNull();
  fireEvent.click(screen.getByLabelText('Show details'));
  click('Done');
  click('Quick nav');
  click('Quick view settings');
  expect(screen.getByLabelText('Show thumbnails')).not.toBeChecked();
  expect(screen.getByLabelText('Show details')).toBeChecked();
  click('3 per row');
  fireEvent.click(screen.getByLabelText('Show thumbnails'));
  first.unmount();
  mount();
  expect(screen.getByRole('button', { name: 'Quick nav', pressed: true })).toBeVisible();
  click('Quick view settings');
  expect(screen.getByLabelText('Show thumbnails')).toBeChecked();
  expect(screen.getByRole('button', { name: '3 per row', pressed: true })).toBeVisible();
  click('Reset this view');
  expect(screen.getByLabelText('Show thumbnails')).not.toBeChecked();
  expect(screen.getByRole('button', { name: 'Auto', pressed: true })).toBeVisible();
  click('Done');
  click('List view');
  click('List settings');
  expect(screen.getByLabelText('Show details')).not.toBeChecked();
});

it('remembers dynamic fill separately for Grid and Quick and resets it per view', () => {
  const first = mount();
  click('List settings');
  expect(screen.queryByLabelText('Dynamic fill')).toBeNull();
  click('Done');
  click('Grid view');
  click('Grid settings');
  expect(screen.getByLabelText('Dynamic fill')).toBeChecked();
  expect(screen.getByLabelText('Stretch limit')).toHaveValue('150');
  fireEvent.change(screen.getByLabelText('Stretch limit'), { target: { value: '175' } });
  expect(screen.getByText('175%')).toBeVisible();
  fireEvent.click(screen.getByLabelText('Dynamic fill'));
  first.unmount();
  mount();
  click('Grid settings');
  expect(screen.getByLabelText('Dynamic fill')).not.toBeChecked();
  expect(screen.queryByLabelText('Stretch limit')).toBeNull();
  fireEvent.click(screen.getByLabelText('Dynamic fill'));
  expect(screen.getByLabelText('Stretch limit')).toHaveValue('175');
  click('Done');
  click('Quick nav');
  click('Quick view settings');
  expect(screen.getByLabelText('Dynamic fill')).toBeChecked();
  expect(screen.getByLabelText('Stretch limit')).toHaveValue('150');
  click('Done');
  click('Grid view');
  click('Grid settings');
  click('Reset this view');
  expect(screen.getByLabelText('Dynamic fill')).toBeChecked();
  expect(screen.getByLabelText('Stretch limit')).toHaveValue('150');
});
