import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { createMockDatasheet, createMockRosterUnit } from '@/test/mock-data';
import { battleLoadout } from './attacks';
import { WoundControls } from './battle';

it('keeps hearts at ten wounds and uses the maximum to choose a bar even after damage', () => {
  const profile = createMockDatasheet().models[0];
  const controls = (maximum: number) => {
    const datasheet = createMockDatasheet({ models: [{ ...profile, w: String(maximum) }] });
    const squad = {
      ...battleLoadout(createMockRosterUnit({ datasheet })),
      dead: new Set<string>(),
      wounds: { 'Captain 1': 3 }
    };
    return <WoundControls squad={squad} modelKey="Captain 1" update={vi.fn()} />;
  };
  const { rerender } = render(controls(10));
  expect(screen.getAllByRole('button')).toHaveLength(10);
  rerender(controls(11));
  expect(screen.queryByRole('button')).toBeNull();
  expect(screen.getByRole('meter')).toHaveTextContent('3/11 W');
  expect(screen.getByRole('meter')).toHaveAttribute('aria-valuenow', '3');
});
