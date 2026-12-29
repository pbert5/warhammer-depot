import { act, fireEvent, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { useFlightSound } from './use-flight-sound';

const wall = { kind: 'wall', axis: 'x', speed: 800, tangent: 0, heat: 1, radius: 40, pan: 1 } as const;
const grab = { kind: 'grab', vx: 0, speed: 0, heat: 0, radius: 40, pan: 0 } as const;

function audio() {
  const gains: Array<ReturnType<typeof node>> = [];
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
  const sources: Array<{ buffer?: object; onended?: () => void; playbackRate: ReturnType<typeof parameter> }> = [];
  vi.stubGlobal('AudioContext', class {
    state = 'running';
    currentTime = 2;
    createBuffer = createBuffer;
    createGain = () => {
      const gain = node();
      gains.push(gain);
      return gain;
    };
    createStereoPanner = node;
    createBiquadFilter = node;
    decodeAudioData = decode;
    close = close;
    createBufferSource() {
      const source = { ...node(), start: starts, playbackRate: parameter(), stop };
      sources.push(source);
      return source;
    }
  });
  vi.stubGlobal('fetch', vi.fn(async () => new Response(new ArrayBuffer(10))));
  vi.stubGlobal('navigator', { ...navigator, userActivation: { hasBeenActive: false } });
  return { starts, stop, close, decode, createBuffer, sources, gains };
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

it('separates grab, throw, wall and spark accents and pins each until the next grab', async () => {
  const { starts, decode, createBuffer, sources } = audio();
  const time = vi.spyOn(performance, 'now').mockReturnValue(0);
  const { result } = renderHook(useFlightSound, { initialProps: 5 });
  fireEvent.pointerDown(document);
  const cat = { assetId: 'biker--gif', action: {} };
  await act(async () => result.current({ ...grab, ...cat }));
  await act(async () => result.current({ ...grab, ...cat, kind: 'throw', speed: 850 }));
  await act(async () => result.current({ ...wall, ...cat }));
  time.mockReturnValue(200);
  await act(async () => result.current({ ...wall, ...cat, speed: 650, tangent: 470, axis: 'y' }));
  // Grab and throw have one accent each. Each hot wall plays two pairs and a clank.
  expect(starts).toHaveBeenCalledTimes(14);
  expect(starts.mock.calls.slice(4, 9)).toEqual(starts.mock.calls.slice(9, 14));
  expect(sources[5].buffer).toBe(sources[10].buffer);
  expect(starts.mock.calls[8].slice(1)).toEqual([0.56, 0.28]);
  expect(starts.mock.calls[8][0]).toBeLessThan(starts.mock.calls[5][0]);
  expect(createBuffer).toHaveBeenCalledTimes(4);
  expect(decode).toHaveBeenCalledTimes(5);
  sources.forEach(source => source.onended?.());
  const next = { ...cat, action: {} };
  await act(async () => result.current({ ...grab, ...next }));
  time.mockReturnValue(400);
  await act(async () => result.current({ ...wall, ...next }));
  expect(createBuffer).toHaveBeenCalledTimes(7);
  expect(starts.mock.calls[16][1]).not.toBe(starts.mock.calls[4][1]);
  expect(decode).toHaveBeenCalledTimes(5);
});

it('remembers each sprite pairing through a throw, including aliases and a reversed contact', async () => {
  const { sources, starts, decode } = audio();
  const time = vi.spyOn(performance, 'now').mockReturnValue(0);
  const { result } = renderHook(useFlightSound, { initialProps: 5 });
  fireEvent.pointerDown(document);
  const a = { assetId: 'biker--gif', action: {}, radius: 42, mass: 400, heat: 1, normalSpeed: 420 };
  await act(async () => result.current({ ...grab, ...a }));
  let at = 0;
  async function hit(assetId: string, reverse = false) {
    const b = { ...a, assetId, action: {}, heat: 0 };
    time.mockReturnValue(at += 150);
    const index = sources.length;
    await act(async () => result.current({
      kind: 'bump', a: reverse ? b : a, b: reverse ? a : b, closing: 490, impulse: 810, pan: 0
    }));
    const layers = sources.slice(index);
    expect(layers).toHaveLength(6);
    expect(starts.mock.calls[index + 5].slice(1)).toEqual([0.28, 0.28]);
    layers.forEach(source => source.onended?.());
    return {
      bump: starts.mock.calls[index][1], spark: starts.mock.calls[index + 2][1],
      accents: [layers[1].buffer, layers[3].buffer, layers[4].buffer]
    };
  }
  const angel = await hit('angel--short');
  const fish = await hit('misc--x82');
  expect(fish.bump).not.toBe(angel.bump);
  expect(fish.spark).not.toBe(angel.spark);
  fish.accents.forEach((buffer, i) => expect(buffer).not.toBe(angel.accents[i]));
  const again = await hit('angel--gif', true);
  expect(again.bump).toBe(angel.bump);
  expect(again.spark).toBe(angel.spark);
  again.accents.forEach((buffer, i) => expect(buffer).toBe(angel.accents[i]));
  // The WAV banks are shared. Only the selected cuts and generated voices change.
  expect(decode).toHaveBeenCalledTimes(4);
});

it('lets each collision accent follow its own size and gives the spark to the hotter sprite', async () => {
  const { sources, createBuffer, gains } = audio();
  const { result } = renderHook(useFlightSound, { initialProps: 5 });
  fireEvent.pointerDown(document);
  const a = { assetId: 'biker--gif', action: {}, radius: 42, mass: 400, heat: 0, normalSpeed: 420 };
  const b = { assetId: 'angel--short', action: {}, radius: 14, mass: 50, heat: 1, normalSpeed: 70 };
  await act(async () => result.current({ kind: 'bump', a, b, closing: 490, impulse: 810, pan: 0 }));
  const rates = sources.map(source => source.playbackRate.setValueAtTime.mock.calls[0][0]);
  expect(rates).toHaveLength(6);
  expect(rates[1]).toBe(rates[0]);
  expect(rates[4]).toBe(rates[0]);
  expect(rates[3]).toBe(rates[2]);
  // First gain is the overall output. The two voices follow their own radii.
  expect(gains[2].gain.value).toBeGreaterThan(gains[5].gain.value);
  expect(gains[4].gain.value).toBeCloseTo(gains[3].gain.value * 0.42);
  await act(async () => result.current({ ...wall, ...b }));
  // A wall is a new contact type with its own spark and wall accent.
  expect(createBuffer).toHaveBeenCalledTimes(5);
});

it('plays only the wheel cut in flight and reuses its bank when another sprite hits the bike', async () => {
  const { sources, starts, createBuffer, stop } = audio();
  const { result, rerender } = renderHook(useFlightSound, { initialProps: 5 });
  fireEvent.pointerDown(document);
  const bike = { ...grab, assetId: 'glb-biker2-anim', action: {}, mass: 100, normalSpeed: 400 };
  await act(async () => result.current({ ...bike, kind: 'wheel', speed: 800 }));
  expect(starts.mock.calls).toEqual([[2, 0, 0.1]]);
  expect(createBuffer).not.toHaveBeenCalled();
  expect(fetch).toHaveBeenCalledOnce();
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('motorcycle.wav'));
  const cat = { ...bike, assetId: 'angel--gif', action: {}, normalSpeed: 1000 };
  await act(async () => result.current(cat));
  await act(async () => result.current({ kind: 'bump', a: cat, b: bike, closing: 1400, impulse: 2800, pan: 0 }));
  expect(starts.mock.calls.at(-1)?.slice(1)).toEqual([0.84, 0.28]);
  expect(sources.at(-1)?.buffer).toBe(sources[0].buffer);
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('engine.wav'));
  rerender(0);
  expect(stop).toHaveBeenCalledTimes(sources.length);
});

it('taps a dog, pirate or zombie without loading or playing a meow underneath', async () => {
  const { starts, decode, createBuffer } = audio();
  const time = vi.spyOn(performance, 'now').mockReturnValue(0);
  const { result } = renderHook(useFlightSound, { initialProps: 5 });
  fireEvent.pointerDown(document);
  for (const [i, assetId] of ['fiesta-dog--gif', 'pirate--gif', 'zombie--gif'].entries()) {
    time.mockReturnValue(100 * i);
    await act(async () => result.current({ ...grab, kind: 'pet', assetId }));
  }
  expect(starts).toHaveBeenCalledTimes(3);
  expect(createBuffer).toHaveBeenCalledTimes(3);
  expect(decode).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalledWith(expect.stringContaining('pet.wav'));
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

it('loads each material on first use and keeps wall takes separate within a shared flight', async () => {
  const { starts, createBuffer } = audio();
  const time = vi.spyOn(performance, 'now').mockReturnValue(0);
  const { result } = renderHook(useFlightSound, { initialProps: 5 });
  fireEvent.pointerDown(document);
  const action = {};
  for (const [index, assetId] of ['misc--x37', 'fancy--short', 'glb-misc-x37'].entries()) {
    time.mockReturnValue(160 * index);
    await act(async () => result.current({ ...wall, action, assetId, heat: 0 }));
  }
  expect(starts.mock.calls[0][1]).not.toBe(starts.mock.calls[2][1]);
  expect(starts.mock.calls[0][1]).toBe(starts.mock.calls[4][1]);
  expect(createBuffer).toHaveBeenCalledTimes(2);
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('disco.wav'));
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining('clink.wav'));
});
