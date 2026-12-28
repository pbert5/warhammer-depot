import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import StratagemsTab from '@/routes/rosters/[rosterId]/_components/stratagems-tab';
import { createMockDatasheet, createMockRosterUnit, createMockStratagem } from '@/test/mock-data';
import { TestWrapper } from '@/test/test-utils';
import { StratagemSection } from './views';

const mount = () => render(
  <TestWrapper>
    <StratagemsTab
      coreStratagems={[
        createMockStratagem({ type: 'Core – Battle Tactic', phase: 'Shooting phase' }),
        createMockStratagem({ id: 'fallback', name: 'Fallback', type: '', phase: '', turn: '' })
      ]}
      detachmentStratagems={[createMockStratagem({ id: 'custom', name: 'Counter attack' })]}
      units={[createMockRosterUnit({ datasheet: createMockDatasheet({ name: 'Test squad', stratagemIds: ['rapid-fire'] }) })]}
      loadingCore={false} coreError={null}
    />
  </TestWrapper>
);

afterEach(() => localStorage.removeItem('depot:stratagem-views'));

const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

it('keeps the category and exposes the complete rule and eligible units from Quick nav', async () => {
  mount();
  click('List view');
  expect(screen.getAllByTestId('stratagem-card')).toHaveLength(3);
  fireEvent.click(screen.getByRole('tab', { name: /Core/ }));
  click('Quick nav');
  expect(screen.queryByText(/fallback/i)).toBeNull();
  expect(screen.getByRole('button', { name: /counter attack/i })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: /1 CP.*rapid fire.*shooting phase/i }));
  const dialog = await screen.findByRole('dialog', { name: 'Rapid Fire' });
  const preview = within(dialog);
  expect(preview.getByText('Test squad')).toBeVisible();
  expect(dialog).toHaveTextContent('Test stratagem description');
  expect(preview.getByRole('button', { name: 'stratagem' })).toBeVisible();
  click('Back to stratagems');
  click('Grid view');
  expect(screen.getByRole('tab', { name: /Core/, selected: true })).toBeVisible();
  expect(screen.getAllByTestId('stratagem-card')).toHaveLength(2);
});

it('steps between cards within the displayed stratagem grid', async () => {
  render(
    <TestWrapper>
      <StratagemSection stratagems={[
        createMockStratagem({ name: 'Rapid Fire' }),
        createMockStratagem({ id: 'counter', name: 'Counter attack' })
      ]} />
    </TestWrapper>
  );
  click('Quick nav');
  click(/rapid fire/i);
  const preview = within(await screen.findByRole('dialog', { name: 'Rapid Fire' }));
  expect(preview.getByRole('button', { name: 'Previous' })).toHaveAttribute('aria-disabled', 'true');
  expect(preview.getByRole('status')).toHaveTextContent('1 of 2');
  fireEvent.click(preview.getByRole('button', { name: 'Next' }));
  const next = within(await screen.findByRole('dialog', { name: 'Counter attack' }));
  expect(next.getByRole('status')).toHaveTextContent('2 of 2');
  expect(next.getByRole('button', { name: 'Next' })).toHaveAttribute('aria-disabled', 'true');
});

it('remembers independent grid and quick details without changing unit settings', async () => {
  const unitView = localStorage.getItem('depot:unit-view');
  const first = mount();
  click('Grid view');
  click('Grid settings');
  click('2 per row');
  fireEvent.click(screen.getByLabelText('Dynamic fill'));
  expect(screen.queryByLabelText('Stretch limit')).toBeNull();
  fireEvent.click(screen.getByLabelText('Show timing'));
  click('Done');
  expect(screen.queryByText('Shooting phase')).toBeNull();
  fireEvent.click(screen.getAllByRole('button', { name: 'Full stratagem' })[0]);
  expect(await screen.findByText('Shooting phase')).toBeVisible();
  click('Back to stratagems');
  click('Quick nav');
  click('Quick view settings');
  expect(screen.getByLabelText('Show timing')).toBeChecked();
  expect(screen.getByLabelText('Stretch limit')).toHaveValue('150');
  fireEvent.change(screen.getByLabelText('Stretch limit'), { target: { value: '175' } });
  expect(screen.getByText('175%')).toBeVisible();
  expect(screen.getByLabelText('Dynamic fill')).toBeChecked();
  click('3 per row');
  fireEvent.click(screen.getByLabelText('Show stratagem type'));
  first.unmount();
  mount();
  expect(screen.getByRole('button', { name: 'Quick nav', pressed: true })).toBeVisible();
  expect(screen.getByRole('button', { name: /rapid fire.*battle tactic/i })).toBeVisible();
  click('Quick view settings');
  expect(screen.getByRole('button', { name: '3 per row', pressed: true })).toBeVisible();
  click('Done');
  click('Grid view');
  click('Grid settings');
  expect(screen.getByRole('button', { name: '2 per row', pressed: true })).toBeVisible();
  expect(screen.getByLabelText('Show timing')).not.toBeChecked();
  expect(screen.getByLabelText('Dynamic fill')).not.toBeChecked();
  expect(localStorage.getItem('depot:unit-view')).toBe(unitView);
});
