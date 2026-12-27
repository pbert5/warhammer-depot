import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { neonDefaults } from './neon-catalogue';
import { NeonScene } from './NeonScene';

beforeEach(() => {
  sessionStorage.clear();
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
});

afterEach(() => vi.unstubAllGlobals());

it('chooses a different enabled background, sky and font after a reload', () => {
  const profileId = 'shuffle-scene';
  sessionStorage.setItem(`depot:nyan-shuffle:${profileId}:background`, 'backgrounds--x19');
  sessionStorage.setItem(`depot:nyan-shuffle:${profileId}:sky`, 'starry-skies--x16');
  sessionStorage.setItem(`depot:nyan-shuffle:${profileId}:font`, 'silkscreen');
  const values = {
    ...neonDefaults,
    neonBackgroundPool: '["backgrounds--x19","backgrounds--x7"]',
    neonSkyPool: '["starry-skies--x16","starry-skies--x24"]',
    neonFontPool: '["silkscreen","pixelify-sans"]'
  };
  const root = document.documentElement;
  const scene = render(<NeonScene profileId={profileId} values={values} paused={false} />);
  expect(root.style.getPropertyValue('--neon-background-art')).toContain('backgrounds--x7.gif');
  expect(root.style.getPropertyValue('--neon-sky-art')).toContain('starry-skies--x24.png');
  expect(root).toHaveAttribute('data-nyan-font', 'pixelify-sans');
  expect(sessionStorage.getItem(`depot:nyan-shuffle:${profileId}:background`)).toBe('backgrounds--x7');

  scene.rerender(<NeonScene profileId={profileId} values={values} paused />);
  expect(root.style.getPropertyValue('--neon-background-art')).toContain('backgrounds--x7.gif.webp');
  expect(root).toHaveAttribute('data-nyan-font', 'pixelify-sans');

  scene.rerender(<NeonScene profileId={profileId} values={{ ...values, neonBackgroundShuffle: 'false' }} paused={false} />);
  expect(root.style.getPropertyValue('--neon-background-art')).toContain('backgrounds--x19.gif');
  scene.unmount();
  expect(root.style.getPropertyValue('--neon-background-art')).toBe('');
  expect(root.style.getPropertyValue('--nyan-display-font')).toBe('');
  expect(root).not.toHaveAttribute('data-nyan-font');
});

it('shows enabled props up to the limit and leaves ambient cats out of a cleared pool', () => {
  const profileId = 'pooled-scene';
  const values = {
    ...neonDefaults,
    neonCatPool: '[]',
    neonWinkyPool: '["winky--x1","winky--x2","winky--x3"]',
    neonPropLimit: '2'
  };
  const scene = render(<NeonScene profileId={profileId} values={values} paused={false} />);
  expect(screen.getAllByRole('button', { name: /Move Winky/ })).toHaveLength(2);
  expect(scene.container.querySelector('.neon-scene__wanderer')).toBeNull();
  scene.rerender(<NeonScene profileId={profileId} values={{ ...values, neonPropLimit: '3' }} paused />);
  expect(screen.getAllByRole('button', { name: /Move Winky/ })).toHaveLength(3);
});
