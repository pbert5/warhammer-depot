import { flightClips } from './flight-clips';
import type { FlightContact } from './flight-collisions';
import { clamp, type WallContact } from './flight-motion';

export type Gesture = 'pet' | 'grab' | 'throw' | 'drop' | 'split' | 'merge';
type Actor = { assetId?: string; action?: object; radius: number; pan: number };
export type FlightCue =
  | ({ kind: 'wheel'; speed: number; heat: number } & Actor)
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

// Use the simulation clock for the chain clicks so pauses and grabs silence them.
export function wheelInterval(speed: number) {
  return speed < 460 ? Infinity : clamp(70000 / speed, 60, 150);
}

// Slot zero is a pair of chain clicks. The other three are increasingly
// heavy metal impacts. Use normal speed so a fast graze still sounds light.
export function metalImpact(speed: number) {
  return {
    offset: speed < 500 ? 0.28 : speed < 1100 ? 0.56 : 0.84,
    duration: 0.28,
    volume: 0.36 + 0.48 * unit(speed / 1500)
  };
}

// The default cat has a body radius close to 25 px. Size changes loudness,
// with a soft bound so extreme sprites remain comfortable in the mix.
export function sizeVolume(radius: number) {
  const size = Number.isFinite(radius) && radius > 0 ? radius : 25;
  return 1 + 0.5 * Math.tanh(Math.log(size / 25) * 1.6);
}

// Rates are pitch ratios. A bend above one rises toward the end of the hit.
export function flightMix(cue: FlightCue) {
  let rate: number;
  let gain: number;
  let bend = 1;
  let cutoff = 10000;
  let spark = 0;
  let travel = 0;
  if (cue.kind === 'wheel') {
    const rpm = unit((cue.speed - 460) / 1100);
    rate = 0.86 + 0.42 * rpm;
    gain = sizeVolume(cue.radius) * (0.075 + 0.12 * rpm);
    cutoff = 5100 + 4000 * rpm;
  } else if (cue.kind === 'bump') {
    const { a, b, closing, impulse } = cue;
    const heat = Math.max(a.heat, b.heat);
    const difference = a.heat - b.heat;
    const size = (a.radius - b.radius) / (a.radius + b.radius);
    const mass = (a.mass - b.mass) / (a.mass + b.mass);
    const pa = a.mass * a.normalSpeed;
    const pb = b.mass * b.normalSpeed;
    const momentum = (pa - pb) / Math.max(1, Math.abs(pa) + Math.abs(pb));
    // Only normal speed contributes. A capped push loses some of its punch.
    const force = closing > 0
      ? unit(Math.sqrt(closing / 1450) * (0.45 + 0.55 * unit(impulse / (2 * closing))))
      : 0;
    const contrast = 0.6 * size + 0.4 * mass;
    // Heat direction follows which participant is moving faster along the
    // contact normal. Multiplying both signed differences makes it invariant
    // when the solver presents the pair in the opposite order.
    const hotDirection = difference * Math.sign(a.normalSpeed - b.normalSpeed);
    const speed = unit(Math.sqrt(Math.max(0, closing) / 1450));
    rate = 1 + 0.3 * speed;
    bend = 1 + 0.18 * hotDirection - 0.08 * speed;
    gain = sizeVolume((a.radius + b.radius) / 2) * (0.09 + 0.74 * force)
      * (0.88 + 0.12 * Math.abs(momentum)) * (1 + 0.08 * Math.abs(contrast));
    cutoff = 950 + 6500 * force + 2400 * heat + 800 * contrast * difference;
    spark = (0.23 * heat + 0.37 * Math.abs(difference)) * (0.35 + 0.65 * force);
  } else if (cue.kind === 'wall') {
    const force = unit(Math.sqrt(cue.speed / 1500));
    const graze = cue.tangent / Math.max(1, Math.hypot(cue.speed, cue.tangent));
    rate = 1 + 0.28 * force + 0.04 * graze;
    bend = 1 + (cue.axis === 'x' ? 0.32 : -0.29) * force * (1 - 0.5 * graze);
    gain = sizeVolume(cue.radius) * (0.07 + 0.7 * force) * (1 - 0.22 * graze);
    cutoff = 1200 + 7200 * force + 1500 * cue.heat + 900 * graze;
    spark = 0.32 * cue.heat * force;
  } else {
    const force = unit(cue.speed / 1500);
    rate = 1 + 0.28 * force + 0.018 * cue.heat;
    gain = sizeVolume(cue.radius) * { pet: 0.44, grab: 0.32, drop: 0.28, split: 0.38, merge: 0.57, throw: 0.3 + 0.44 * force }[cue.kind];
    if (cue.kind === 'throw') {
      rate *= 0.83 + 0.42 * force;
      bend = 1 - 0.32 * force;
      cutoff = 3400 + 6600 * force;
      travel = clamp(cue.vx / 1500, -1, 1);
    }
  }
  return { rate, gain, bend, cutoff, spark, pan: cue.pan, travel };
}
