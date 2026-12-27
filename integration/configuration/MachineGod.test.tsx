import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { MachineGodStyle, MachineGodSwitch } from './MachineGod';

const root = document.documentElement;
const mount = () =>
  render(
    <>
      <MachineGodStyle />
      <MachineGodSwitch />
    </>
  );
const toggle = () => screen.getByRole('switch', { name: 'Machine God' });

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.removeItem('depot-machine-god');
  root.classList.remove('dark');
});

it('defaults on, remembers opting out across reloads and preserves dark mode', () => {
  root.classList.add('dark');
  const first = mount();
  expect(toggle()).toBeChecked();
  expect(root).toHaveAttribute('data-machine-god');
  fireEvent.click(toggle());
  expect(root).not.toHaveAttribute('data-machine-god');
  first.unmount();
  mount();
  expect(toggle()).not.toBeChecked();
  expect(root).not.toHaveAttribute('data-machine-god');
  fireEvent.click(toggle());
  expect(root).toHaveAttribute('data-machine-god');
  expect(localStorage.getItem('depot-machine-god')).toBeNull();
  expect(root).toHaveClass('dark');
});

it('respects a previous opt-in and follows changes from another tab', () => {
  localStorage.setItem('depot-machine-god', 'on');
  mount();
  expect(toggle()).toBeChecked();
  localStorage.setItem('depot-machine-god', 'off');
  fireEvent(window, new StorageEvent('storage', { key: 'depot-machine-god' }));
  expect(toggle()).not.toBeChecked();
  expect(root).not.toHaveAttribute('data-machine-god');
});

it('allows a temporary opt-out when browser storage is blocked', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked');
  });
  mount();
  fireEvent.click(toggle());
  expect(root).not.toHaveAttribute('data-machine-god');
  expect(screen.getByRole('status')).toHaveTextContent('until you reload');
});
