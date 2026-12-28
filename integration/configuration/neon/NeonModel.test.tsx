import { render, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { NeonModel } from './NeonModel';

vi.mock('@google/model-viewer', () => ({}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function mockMotion(reduced: boolean) {
  const motion = Object.assign(new EventTarget(), { matches: reduced });
  vi.stubGlobal('matchMedia', () => motion);
  return motion;
}

it('starts model-viewer rotation immediately at 36 degrees per second while moving', async () => {
  mockMotion(false);
  render(<NeonModel src="/models/cat.glb" label="Nyan Cat" animated />);
  const viewer = document.querySelector('model-viewer')!;
  await waitFor(() => expect(viewer).toHaveAttribute('auto-rotate'));
  expect(viewer).toHaveAttribute('auto-rotate-delay', '0');
  expect(viewer).toHaveAttribute('rotation-per-second', '36deg');
});

it('removes rotation while paused or reduced motion is enabled', async () => {
  const motion = mockMotion(false);
  const { rerender } = render(<NeonModel src="/models/cat.glb" label="Nyan Cat" animated={false} />);
  const viewer = document.querySelector('model-viewer')!;
  await waitFor(() => expect(viewer).not.toHaveAttribute('auto-rotate'));
  rerender(<NeonModel src="/models/cat.glb" label="Nyan Cat" animated />);
  await waitFor(() => expect(viewer).toHaveAttribute('auto-rotate'));

  motion.matches = true;
  motion.dispatchEvent(new Event('change'));
  await waitFor(() => expect(viewer).not.toHaveAttribute('auto-rotate'));
});
