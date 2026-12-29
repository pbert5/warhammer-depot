import { expect, it } from 'vitest';
import { flightClips } from './flight-clips';
import { clipPicker, flightMix, sizePitch } from './flight-sound';

const big = { mass: 400, radius: 40, heat: 1, normalSpeed: 500 };
const small = { mass: 100, radius: 20, heat: 0, normalSpeed: 200 };
const hit = { kind: 'bump', a: big, b: small, closing: 700, impulse: 1400, pan: -0.3 } as const;

it('gives size the strongest influence on meows, including after a merge or split', () => {
  const pet = { kind: 'pet', radius: 25, heat: 0, speed: 0, pan: 0, vx: 0 } as const;
  const normal = flightMix(pet);
  const tiny = flightMix({ ...pet, radius: 25 * Math.SQRT1_2 });
  const big = flightMix({ ...pet, radius: 25 * Math.SQRT2, speed: 1600, heat: 1 });
  expect(normal.rate).toBe(1);
  expect(tiny.rate).toBeGreaterThan(1.15);
  expect(big.rate).toBeLessThan(0.9);
  expect(tiny.rate).toBeGreaterThan(sizePitch(25 * Math.SQRT1_2));
  expect(sizePitch(5, true)).toBeGreaterThan(sizePitch(8, true));
  expect(sizePitch(140, true)).toBeLessThan(sizePitch(100, true));
  expect(sizePitch(0, true)).toBe(1);
});

it('sweeps up from large to small, down from small to large, regardless of solver order', () => {
  const outgoing = flightMix(hit);
  expect(flightMix({ ...hit, a: small, b: big })).toEqual(outgoing);
  const incoming = flightMix({ ...hit, a: { ...big, heat: 0 }, b: { ...small, heat: 1 } });
  expect(outgoing.bend).toBeGreaterThan(1);
  expect(incoming.bend).toBeLessThan(1);
  expect(outgoing.rate).toBeLessThan(incoming.rate);
  const partial = flightMix({ ...hit, a: { ...big, heat: 0.4 } });
  expect(partial.spark).toBeLessThan(outgoing.spark);
  expect(partial.spark).toBeGreaterThan(0);
  expect(flightMix({ ...hit, a: { ...big, heat: 0 } }).spark).toBe(0);
  expect(flightMix({ ...hit, b: { ...small, heat: 1 } }).spark).toBeLessThan(outgoing.spark);
});

it('hears relative momentum and the delivered impulse even at identical closing speeds', () => {
  const full = flightMix(hit);
  const capped = flightMix({ ...hit, impulse: 600 });
  expect(capped.gain).toBeLessThan(full.gain);
  expect(capped.cutoff).toBeLessThan(full.cutoff);
  const otherStriker = flightMix({
    ...hit, a: { ...big, normalSpeed: 0 }, b: { ...small, normalSpeed: 700 }
  });
  expect(otherStriker.rate).toBeGreaterThan(full.rate);
  expect(otherStriker.bend).toBeLessThan(full.bend);
});

it('distinguishes a grazing wall tap from a hard hit and follows a throw across the stage', () => {
  const wall = { kind: 'wall', speed: 1500, tangent: 0, axis: 'x', heat: 0.8, radius: 30, pan: 1 } as const;
  const hard = flightMix(wall);
  const graze = flightMix({ ...wall, speed: 60 });
  expect(hard.gain).toBeGreaterThan(graze.gain);
  expect(hard.cutoff).toBeGreaterThan(graze.cutoff);
  expect(hard.bend).toBeGreaterThan(graze.bend);
  const oblique = flightMix({ ...wall, tangent: 900 });
  expect(oblique.gain).toBeLessThan(hard.gain);
  expect(oblique.rate).toBeGreaterThan(hard.rate);
  expect(hard.rate).toBeLessThan(flightMix({ ...wall, radius: 12 }).rate);
  expect(flightMix({ ...wall, axis: 'y' }).bend).toBeLessThan(1);
  const left = flightMix({ ...wall, kind: 'throw', vx: -1400 });
  const right = flightMix({ ...wall, kind: 'throw', speed: 400, vx: 400 });
  expect(left.travel).toBeLessThan(0);
  expect(right.travel).toBeGreaterThan(0);
  expect(left.gain).toBeGreaterThan(right.gain);
});

it('plays each take once per round without immediate repeats between rounds', () => {
  const pick = clipPicker();
  expect(Object.keys(flightClips)).toHaveLength(9);
  for (const kind of Object.keys(flightClips) as (keyof typeof flightClips)[]) {
    const times = flightClips[kind];
    expect(times).toHaveLength(101);
    expect(times[0]).toBe(0);
    let previous = -1;
    for (let round = 0; round < 3; round++) {
      const takes = new Set<number>();
      for (let i = 1; i < times.length; i++) {
        const { offset, duration } = pick(kind);
        expect(duration).toBeGreaterThan(0);
        expect(offset).not.toBe(previous);
        takes.add(offset);
        previous = offset;
      }
      expect(takes).toEqual(new Set(times.slice(0, -1).map(ms => ms / 1000)));
    }
  }
});

it('pins each layer to its flight across interleaved collisions and rerolls on a new grab', () => {
  const pick = clipPicker();
  const first = {};
  const second = {};
  for (const kind of ['bump', 'spark', 'wall', 'split'] as const) {
    const a = pick(kind, first);
    const b = pick(kind, second);
    expect(a.offset).not.toBe(b.offset);
    expect(pick(kind, first)).toEqual(a);
    expect(pick(kind, second)).toEqual(b);
  }
});
