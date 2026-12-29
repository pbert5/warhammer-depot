import { act, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useFlightSound } from './use-flight-sound';

const wall = { kind: 'wall', axis: 'x', speed: 800, tangent: 0, heat: 1, radius: 40, pan: 1 } as const;
const grab = { kind: 'grab', vx: 0, speed: 0, heat: 0, radius: 40, pan: 0 } as const;

function audio() {
  const starts = vi.fn();
  const stop = vi.fn();
  const close = vi.fn(async () => {});
  const decode = vi.fn(async () => ({}));
  const parameter = () => ({
    value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn()
  });
  const node = () => ({
    connect: (output: unknown) => output, gain: parameter(), pan: parameter(), frequency: parameter()
  });
  vi.stubGlobal('AudioContext', class {
    state = 'running';
    currentTime = 2;
    createGain = node;
    createStereoPanner = node;
    createBiquadFilter = node;
    decodeAudioData = decode;
    close = close;
    createBufferSource() {
      return { ...node(), start: starts, playbackRate: parameter(), stop };
    }
  });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(new ArrayBuffer(10))));
  vi.stubGlobal('navigator', { ...navigator, userActivation: { hasBeenActive: false } });
  return { starts, stop, close, decode };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('unlocks on a gesture, shares a decode, throttles a wall pileup and silences live voices on mute', async () => {
  const { starts, stop, close, decode } = audio();
  vi.spyOn(performance, 'now').mockReturnValue(100);
  const { result, rerender } = renderHook(useFlightSound, { initialProps: 0 });
  fireEvent.pointerDown(document);
  rerender(5);
  result.current(wall);
  expect(fetch).not.toHaveBeenCalled();
  await act(async () => {
    fireEvent.pointerDown(document);
    result.current(grab);
  });
  expect(starts).toHaveBeenCalledOnce();
  rerender(6);
  await act(async () => {
    result.current(wall);
    result.current(wall);
  });
  // One grab, the wall and its heat accent.
  expect(starts).toHaveBeenCalledTimes(3);
  expect(decode).toHaveBeenCalledTimes(3);
  rerender(0);
  expect(stop).toHaveBeenCalledTimes(3);
  expect(close).toHaveBeenCalledOnce();
  await act(async () => {
    fireEvent.keyDown(document);
    result.current(grab);
  });
  expect(starts).toHaveBeenCalledTimes(3);
  expect(fetch).toHaveBeenCalledTimes(3);
});

it('lets the simulation run without audio if the sound bank cannot be loaded', async () => {
  const { starts, close } = audio();
  vi.mocked(fetch).mockRejectedValueOnce(new Error('offline'));
  const { result, unmount } = renderHook(useFlightSound, { initialProps: 5 });
  await act(async () => {
    fireEvent.keyDown(document);
    result.current(grab);
  });
  expect(starts).not.toHaveBeenCalled();
  unmount();
  expect(close).toHaveBeenCalledOnce();
});
