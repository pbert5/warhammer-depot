import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { neonDefaults, neonPreferences } from './neon-catalogue';
import { NeonScene } from './NeonScene';

beforeEach(() => {
  sessionStorage.clear();
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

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
    neonBalloonPool: '[]',
    neonWinkyPool: '["winky--x1","winky--x2","winky--x3"]',
    neonPropLimit: '2'
  };
  const scene = render(<NeonScene profileId={profileId} values={values} paused={false} />);
  expect(screen.getAllByRole('button', { name: /Move Winky/ })).toHaveLength(2);
  expect(scene.container.querySelector('.neon-scene__wanderer')).toBeNull();
  scene.rerender(<NeonScene profileId={profileId} values={{ ...values, neonPropLimit: '3' }} paused />);
  expect(screen.getAllByRole('button', { name: /Move Winky/ })).toHaveLength(3);
});

it('shares one screen limit across Roamers, scheduled flights and every prop layer', () => {
  const values = {
    ...neonDefaults, neonLaunchLimit: '2', neonRoamerCount: '1', neonPropLimit: '4',
    neonMiscPool: '["misc--x81"]',
    neonBalloonPool: '["super-nyan-balloon--gif","heart-nyan-balloon--gif"]'
  };
  const view = (paused: boolean) =>
    <NeonScene profileId="budget" values={values} paused={paused} />;
  const { container, rerender } = render(view(false));
  const count = () => container.querySelectorAll('.neon-scene__actor').length;
  const roamer = container.querySelector('.neon-scene__wanderer');
  expect(roamer).toBeInTheDocument();
  expect(count()).toBe(1);
  rerender(view(true));
  expect(count()).toBe(2);
  rerender(view(false));
  expect(count()).toBe(1);
  expect(container.querySelector('.neon-scene__wanderer')).toBe(roamer);
});

it('applies the saved backdrop speed and keeps the default for older profiles', () => {
  const style = document.documentElement.style;
  const duration = () => style.getPropertyValue('--neon-background-drift-duration');
  const scene = render(
    <NeonScene profileId="speed" values={neonPreferences({})} paused={false} backdropOnly />
  );
  expect(duration()).toBe('64s');

  scene.rerender(
    <NeonScene
      profileId="speed"
      values={neonPreferences({ neonBackgroundSpeed: '0.5' })}
      paused
      backdropOnly
    />
  );
  expect(duration()).toBe('128s');
  expect(document.documentElement).toHaveAttribute('data-neon-moving', 'false');

  scene.unmount();
  expect(duration()).toBe('');
});

it('can render the background without any pet layer', () => {
  const { container } = render(
    <NeonScene profileId="quiet" values={neonDefaults} paused={false} backdropOnly />
  );
  expect(container.querySelector('.neon-scene')).toBeNull();
  expect(document.documentElement.style.getPropertyValue('--neon-sky-art')).toContain('starry-skies');
});

it('keeps a departed roamer out while launches are off, then waits for the configured interval', () => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.75);
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return this.tagName === 'BUTTON' ? new DOMRect(0, 0, 80, 40) : new DOMRect(0, 0, 390, 844);
  });
  const view = (interval: string) => <NeonScene profileId="returns" paused={false} values={{
    ...neonDefaults, neonLaunchInterval: interval, neonLaunchJitter: '0', neonRoamerCount: '1',
    neonPropLimit: '0', neonCatSizeSD: '0'
  }} />;
  const { container, rerender } = render(view('0'));
  const cat = () => container.querySelector('.neon-scene__wanderer');
  expect(cat()).toBeInTheDocument();
  act(() => vi.advanceTimersByTime(8000));
  expect(cat()).toBeNull();
  act(() => vi.advanceTimersByTime(20000));
  expect(cat()).toBeNull();
  rerender(view('6'));
  act(() => vi.advanceTimersByTime(5999));
  expect(cat()).toBeNull();
  act(() => vi.advanceTimersByTime(1));
  expect(cat()).toBeInTheDocument();
});
