import { flightClips } from './flight-clips';
import type { FlightContact } from './flight-collisions';
import { clamp, type WallContact } from './flight-motion';

export type Gesture = 'pet' | 'grab' | 'throw' | 'drop' | 'split' | 'merge';
type Actor = { assetId?: string; action?: object; radius: number; pan: number };
export type FlightCue =
  | ({ kind: 'bump' } & FlightContact)
  | ({ kind: 'wall' } & Actor & WallContact)
  | ({ kind: Gesture; heat: number; speed: number; vx: number } & Actor);

export type Bank = keyof typeof flightClips;

// Draw every take before reusing one, including across the shuffle boundary.
export function takePicker() {
  const bags = new Map<string, { remaining: number[]; last: number }>();
  return (bank: string, count: number) => {
    const bag = bags.get(bank) ?? { remaining: [], last: -1 };
    if (!bag.remaining.length) {
      bag.remaining = Array.from({ length: count }, (_, i) => i);
      if (bag.last >= 0) {
        bag.remaining[bag.last] = 0;
        bag.remaining[0] = bag.last;
      }
    }
    const skip = Number(bag.remaining[0] === bag.last);
    const index = skip + Math.floor(Math.random() * (bag.remaining.length - skip));
    bag.last = bag.remaining.splice(index, 1)[0];
    bags.set(bank, bag);
    return bag.last;
  };
}

// An action lasts from pickup through its last ricochet. Weak keys also let
// split siblings share the selection without retaining retired actors.
export function clipPicker() {
  const draw = takePicker();
  const choices = new WeakMap<object, Map<Bank, number>>();
  return (bank: Bank, action: object = {}) => {
    const times = flightClips[bank];
    const takes = choices.get(action) ?? new Map<Bank, number>();
    const index = takes.get(bank) ?? draw(bank, times.length - 1);
    takes.set(bank, index);
    choices.set(action, takes);
    return { offset: times[index] / 1000, duration: (times[index + 1] - times[index]) / 1000 };
  };
}

const unit = (value: number) => clamp(value, 0, 1);

// The default 120 px cat has a body radius close to 25 px. Roll off gently
// at extreme sizes so even a very large cat can still change pitch on split.
export function sizePitch(radius: number, vocal = false) {
  const size = Number.isFinite(radius) && radius > 0 ? radius : 25;
  return Math.exp(0.56 * Math.tanh(Math.log(25 / size) * (vocal ? 1 : 0.5)));
}

// Rates are pitch ratios. A bend above one rises toward the end of the hit.
export function flightMix(cue: FlightCue) {
  let rate: number;
  let gain: number;
  let bend = 1;
  let cutoff = 10000;
  let spark = 0;
  let travel = 0;
  if (cue.kind === 'bump') {
    const { a, b, closing, impulse } = cue;
    const heat = Math.max(a.heat, b.heat);
    const difference = a.heat - b.heat;
    const size = (a.radius - b.radius) / (a.radius + b.radius);
    const mass = (a.mass - b.mass) / (a.mass + b.mass);
    const pa = a.mass * a.normalSpeed;
    const pb = b.mass * b.normalSpeed;
    const momentum = (pa - pb) / Math.max(1, Math.abs(pa) + Math.abs(pb));
    // Only normal speed contributes. A capped push loses some of its punch.
    const force = unit(Math.sqrt(closing / 1450) * (0.45 + 0.55 * unit(impulse / (2 * closing))));
    // Products of signed differences are independent of pair iteration order.
    // A big hot cat hitting a small one sweeps up, the reverse sweeps down.
    const contrast = 0.6 * size + 0.4 * mass;
    const handoff = contrast * difference;
    rate = sizePitch((a.radius + b.radius) / 2) * (1 - 0.23 * handoff - 0.12 * contrast * momentum);
    bend = 1 + 0.56 * handoff + 0.14 * contrast * momentum - 0.08 * force;
    gain = (0.09 + 0.74 * force) * (0.88 + 0.12 * Math.abs(momentum));
    cutoff = 950 + 6500 * force + 2400 * heat;
    spark = (0.23 * heat + 0.37 * Math.abs(difference)) * (0.35 + 0.65 * force);
  } else if (cue.kind === 'wall') {
    const force = unit(Math.sqrt(cue.speed / 1500));
    const graze = cue.tangent / Math.max(1, Math.hypot(cue.speed, cue.tangent));
    rate = sizePitch(cue.radius) * (0.9 + 0.17 * force + 0.12 * cue.heat + 0.1 * graze);
    bend = 1 + (cue.axis === 'x' ? 0.32 : -0.29) * force * (1 - 0.5 * graze);
    gain = (0.07 + 0.7 * force) * (1 - 0.22 * graze);
    cutoff = 1200 + 7200 * force + 1500 * cue.heat + 900 * graze;
    spark = 0.32 * cue.heat * force;
  } else {
    const force = unit(cue.speed / 1500);
    rate = cue.kind === 'pet'
      ? sizePitch(cue.radius, true) * (1 + 0.018 * cue.heat + 0.012 * force)
      : sizePitch(cue.radius) * (1 + 0.1 * cue.heat);
    gain = { pet: 0.44, grab: 0.32, drop: 0.28, split: 0.38, merge: 0.57, throw: 0.3 + 0.44 * force }[cue.kind];
    if (cue.kind === 'throw') {
      rate *= 0.83 + 0.42 * force;
      bend = 1 - 0.32 * force;
      cutoff = 3400 + 6600 * force;
      travel = clamp(cue.vx / 1500, -1, 1);
    }
  }
  return { rate, gain, bend, cutoff, spark, pan: cue.pan, travel };
}
