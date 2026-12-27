import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MachineGodStyle, MachineGodSwitch } from './MachineGod';

const root = document.documentElement;
const mount = () => render(<><MachineGodStyle /><MachineGodSwitch /></>);
const toggle = () => screen.getByRole('switch', { name: 'Machine God' });

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.removeItem('depot-machine-god');
  root.classList.remove('dark');
});

it('opts in across reloads and returns to the original dark mode on opt-out', () => {
  root.classList.add('dark');
  const first = mount();
  expect(toggle()).not.toBeChecked();
  expect(root).not.toHaveAttribute('data-machine-god');
  fireEvent.click(toggle());
  expect(root).toHaveAttribute('data-machine-god');
  first.unmount();
  expect(root).not.toHaveAttribute('data-machine-god');
  mount();
  expect(toggle()).toBeChecked();
  expect(root).toHaveAttribute('data-machine-god');
  fireEvent.click(toggle());
  expect(root).not.toHaveAttribute('data-machine-god');
  expect(localStorage.getItem('depot-machine-god')).toBeNull();
  expect(root).toHaveClass('dark');
});

it('still previews the style when browser storage is blocked', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  mount();
  fireEvent.click(toggle());
  expect(root).toHaveAttribute('data-machine-god');
  expect(screen.getByRole('status')).toHaveTextContent('until you reload');
});
