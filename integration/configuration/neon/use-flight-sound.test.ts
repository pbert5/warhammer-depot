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
  const createBuffer = vi.fn((_: number, length: number, rate: number) => ({
    duration: length / rate, getChannelData: () => new Float32Array(length)
  }));
  const parameter = () => ({
    value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn()
  });
  const node = () => ({
    connect: (output: unknown) => output, gain: parameter(), pan: parameter(), frequency: parameter()
  });
  vi.stubGlobal('AudioContext', class {
    state = 'running';
    currentTime = 2;
    createBuffer = createBuffer;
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
  return { starts, stop, close, decode, createBuffer };
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('unlocks on a gesture, loads only requested banks, throttles a pileup and silences voices on mute', async () => {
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

it('shares the accent from grab to flight and pins wall and spark takes until the next grab', async () => {
  const { starts, decode, createBuffer } = audio();
  const time = vi.spyOn(performance, 'now').mockReturnValue(0);
  const { result } = renderHook(useFlightSound, { initialProps: 5 });
  fireEvent.pointerDown(document);
  const cat = { assetId: 'biker--gif', action: {} };
  await act(async () => result.current({ ...grab, ...cat }));
  await act(async () => result.current({ ...grab, ...cat, kind: 'throw', speed: 850 }));
  await act(async () => result.current({ ...wall, ...cat }));
  time.mockReturnValue(200);
  await act(async () => result.current({ ...wall, ...cat, speed: 650, tangent: 470, axis: 'y' }));
  // Two sources each for grab and throw, three each for both hot rebounds.
  expect(starts).toHaveBeenCalledTimes(10);
  expect(starts.mock.calls.slice(4, 7)).toEqual(starts.mock.calls.slice(7, 10));
  expect(createBuffer).toHaveBeenCalledOnce();
  expect(decode).toHaveBeenCalledTimes(4);
  const next = { ...cat, action: {} };
  await act(async () => result.current({ ...grab, ...next }));
  time.mockReturnValue(400);
  await act(async () => result.current({ ...wall, ...next }));
  expect(createBuffer).toHaveBeenCalledTimes(2);
  expect(starts.mock.calls[12][1]).not.toBe(starts.mock.calls[4][1]);
  expect(decode).toHaveBeenCalledTimes(4);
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
