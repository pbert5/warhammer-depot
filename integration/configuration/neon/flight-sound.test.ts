import { expect, it } from 'vitest';
import { flightClips } from './flight-clips';
import { clipPicker, flightMix, metalImpact, sizeVolume, wheelInterval } from './flight-sound';

const big = { mass: 400, radius: 40, heat: 1, normalSpeed: 500 };
const small = { mass: 100, radius: 20, heat: 0, normalSpeed: 200 };
const hit = { kind: 'bump', a: big, b: small, closing: 700, impulse: 1400, pan: -0.3 } as const;

it('accelerates the motorcycle clicks above cruising speed and caps their frequency', () => {
  expect(wheelInterval(459)).toBe(Infinity);
  expect(wheelInterval(460)).toBe(150);
  expect(wheelInterval(850)).toBeLessThan(wheelInterval(540));
  expect(wheelInterval(3000)).toBe(60);
  const bike = { kind: 'wheel', speed: 500, radius: 25, pan: 0.4, heat: 0 } as const;
  const fast = flightMix({ ...bike, speed: 1300 });
  expect(fast.rate).toBeGreaterThan(flightMix(bike).rate);
  expect(fast.gain).toBeGreaterThan(flightMix(bike).gain);
  expect(flightMix({ ...bike, radius: 9 }).rate).toBe(flightMix(bike).rate);
  expect(flightMix({ ...bike, radius: 9 }).gain).toBeLessThan(flightMix(bike).gain);
  expect(metalImpact(1100).volume).toBeGreaterThan(metalImpact(230).volume);
});

it('uses size as a softly bounded volume factor', () => {
  const pet = { kind: 'pet', radius: 25, heat: 0, speed: 0, pan: 0, vx: 0 } as const;
  const normal = flightMix(pet);
  const tiny = flightMix({ ...pet, radius: 25 * Math.SQRT1_2 });
  const big = flightMix({ ...pet, radius: 25 * Math.SQRT2, speed: 1600, heat: 1 });
  expect(normal.rate).toBe(1);
  expect(tiny.gain).toBeLessThan(normal.gain);
  expect(big.gain).toBeGreaterThan(normal.gain);
  expect(sizeVolume(12.5)).toBeGreaterThanOrEqual(0.5);
  expect(sizeVolume(12.5)).toBeLessThan(0.65);
  expect(sizeVolume(50)).toBeGreaterThan(1.3);
  expect(sizeVolume(50)).toBeLessThan(1.55);
  expect(sizeVolume(0)).toBe(1);
});

it('keeps size and mass out of initial pitch and bend at fixed motion', () => {
  const smallPet = flightMix({ kind: 'pet', radius: 12, heat: 0, speed: 900, pan: 0, vx: 0 });
  const bigPet = flightMix({ kind: 'pet', radius: 50, heat: 0, speed: 900, pan: 0, vx: 0 });
  expect(bigPet.rate).toBe(smallPet.rate);
  const a = { ...big, radius: 20, mass: 100 };
  const b = { ...small, radius: 40, mass: 400 };
  const first = flightMix({ ...hit, a, b });
  const second = flightMix(hit);
  expect(second.rate).toBe(first.rate);
  expect(second.bend).toBe(first.bend);
  expect(second.cutoff).toBeGreaterThan(first.cutoff);
  expect(flightMix({ ...hit, closing: 0, impulse: 0 }).rate).toBe(1);
});

it('uses nonzero speed to vary pitch across every gesture family', () => {
  for (const kind of ['pet', 'grab', 'drop', 'split', 'merge', 'throw'] as const) {
    const slow = flightMix({ kind, radius: 25, heat: 0, speed: 1, pan: 0, vx: 1 });
    const fast = flightMix({ kind, radius: 25, heat: 0, speed: 1400, pan: 0, vx: 1400 });
    expect(fast.rate).not.toBe(slow.rate);
  }
});

it('bends up when the faster sprite carries the heat, regardless of solver order', () => {
  const outgoing = flightMix(hit);
  expect(flightMix({ ...hit, a: small, b: big })).toEqual(outgoing);
  const incoming = flightMix({ ...hit, a: { ...big, heat: 0 }, b: { ...small, heat: 1 } });
  expect(outgoing.bend).toBeGreaterThan(1);
  expect(incoming.bend).toBeLessThan(1);
  expect(outgoing.rate).toBe(incoming.rate);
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
  expect(otherStriker.rate).toBe(full.rate);
  expect(otherStriker.bend).toBeLessThan(full.bend);
  expect(otherStriker.gain).toBeGreaterThan(full.gain);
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
  expect(hard.rate).toBe(flightMix({ ...wall, radius: 12 }).rate);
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
    expect(times).toHaveLength(21);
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
