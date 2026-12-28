import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { OrkKrump } from './OrkKrump';

afterEach(() => {
  vi.useRealTimers();
});

it('counts only button hits, extends the combo on each hit and leaves earned teef intact', () => {
  vi.useFakeTimers();
  const onKrump = vi.fn();
  const button = (score: number) => <OrkKrump score={score} bursts onKrump={onKrump} />;
  const { rerender, container } = render(button(0));
  const krump = screen.getByRole('button');
  fireEvent.click(krump);
  rerender(button(2)); // One extra tooth from the companion.
  expect(krump).toHaveAccessibleName('Krump da button. 2 teef');
  act(() => vi.advanceTimersByTime(1500));
  fireEvent.click(krump);
  rerender(button(3));
  act(() => vi.advanceTimersByTime(1500));
  expect(krump).toHaveAccessibleName('Krump da button. 3 teef, 2 hit combo');
  expect(onKrump).toHaveBeenCalledTimes(2);
  for (let i = 0; i < 8; i++) fireEvent.click(krump);
  rerender(button(11));
  expect(screen.getByText('UNSTOPPABLE')).toBeInTheDocument();
  expect(container.querySelectorAll('.ork-impact')).toHaveLength(3);
  act(() => vi.advanceTimersByTime(2000));
  expect(container.querySelector('.ork-streak')).toBeNull();
  expect(krump).toHaveAccessibleName('Krump da button. 11 teef');
  fireEvent.click(krump);
  expect(container.querySelector('.ork-combo')).toBeNull();
});

it('keeps a readable multiplier without click explosions and clears the timer on unmount', () => {
  vi.useFakeTimers();
  const { container, unmount } = render(<OrkKrump score={0} bursts={false} onKrump={vi.fn()} />);
  const krump = screen.getByRole('button');
  fireEvent.click(krump);
  fireEvent.click(krump);
  expect(screen.getByText('×2')).toBeInTheDocument();
  expect(container.querySelector('.ork-impact')).toBeNull();
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
