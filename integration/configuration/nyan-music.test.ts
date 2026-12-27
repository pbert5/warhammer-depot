import { fireEvent, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useNyanMusic } from './nyan-music';

const options = {
  profileId: '',
  enabled: true,
  paused: false,
  crossing: false,
  volume: 5,
  bundledTrack: { path: '/test-recording' }
};

const nyanOptions = {
  ...options,
  bundledTrack: { ...options.bundledTrack, startTime: 12, crossingStartTime: 60 }
};

function mockAudio() {
  const player = {
    paused: true,
    loop: false,
    currentTime: 0,
    volume: 0,
    onended: null as (() => void) | null,
    play: vi.fn(async () => {
      player.paused = false;
    }),
    pause: vi.fn(() => {
      player.paused = true;
    }),
    removeAttribute: vi.fn()
  };
  vi.stubGlobal('Audio', vi.fn(function () {
    return player;
  }));
  return player;
}

afterEach(() => vi.unstubAllGlobals());

it('obeys the selected playback window, pause and volume', () => {
  const player = mockAudio();
  const { result, rerender, unmount } = renderHook(useNyanMusic, {
    initialProps: { ...options, mode: 'with-cat' }
  });
  expect(result.current.hasTrack).toBe(true);
  expect(result.current.hasLocalTrack).toBe(false);
  expect(player.loop).toBe(true);
  expect(player.play).not.toHaveBeenCalled();

  rerender({ ...options, mode: 'with-cat', crossing: true });
  expect(player.paused).toBe(false);
  expect(player.volume).toBeCloseTo(0.15);
  rerender({ ...options, mode: 'with-cat' });
  expect(player.paused).toBe(true);

  rerender({ ...options, mode: 'always' });
  expect(player.paused).toBe(false);
  rerender({ ...options, mode: 'always', paused: true });
  expect(player.paused).toBe(true);
  rerender({ ...options, mode: 'always', volume: 0 });
  expect(player.paused).toBe(true);
  expect(player.volume).toBe(0);
  rerender({ ...options, mode: 'always' });
  unmount();
  expect(player.paused).toBe(true);
  expect(player.removeAttribute).toHaveBeenCalledWith('src');
});

it('waits for the next gesture when browser autoplay is denied', () => {
  const player = mockAudio();
  player.play.mockRejectedValueOnce(new DOMException('Autoplay blocked', 'NotAllowedError'));
  const { rerender } = renderHook(useNyanMusic, {
    initialProps: { ...options, mode: 'always' }
  });
  expect(player.paused).toBe(true);
  fireEvent.click(document.body);
  expect(player.paused).toBe(false);
  rerender({ ...options, mode: 'off' });
  expect(player.paused).toBe(true);
  fireEvent.click(document.body);
  expect(player.play).toHaveBeenCalledTimes(2);
});

it('cues each crossing from inside the track and preserves position during a crossing', () => {
  const player = mockAudio();
  const idle = { ...nyanOptions, mode: 'with-cat' as const };
  const active = { ...idle, crossing: true };
  const { rerender } = renderHook(useNyanMusic, { initialProps: idle });
  expect(player.play).not.toHaveBeenCalled();

  rerender(active);
  expect(player.paused).toBe(false);
  expect(player.currentTime).toBe(60);

  player.currentTime = 62;
  rerender({ ...active, paused: true });
  rerender({ ...active, volume: 4 });
  expect(player.paused).toBe(false);
  expect(player.currentTime).toBe(62);

  rerender(idle);
  expect(player.paused).toBe(true);
  rerender(active);
  expect(player.paused).toBe(false);
  expect(player.currentTime).toBe(60);
});

it('skips the intro on initial playback and every repeat in Always mode', () => {
  const player = mockAudio();
  const always = { ...nyanOptions, mode: 'always' as const };
  const { rerender } = renderHook(useNyanMusic, { initialProps: always });
  expect(player.currentTime).toBe(12);
  expect(player.paused).toBe(false);
  expect(player.loop).toBe(false);

  player.currentTime = 226;
  player.paused = true;
  player.onended?.();
  expect(player.currentTime).toBe(12);
  expect(player.play).toHaveBeenCalledTimes(2);

  rerender({ ...always, paused: true });
  expect(player.onended).toBeNull();
});
