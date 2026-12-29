import type { Voice } from './sprite-voices';
import type { Bank } from './flight-sound';
import type { Recipe } from './sound-palette';

export const signatureCount = 20;
export const signatureRate = 24000;
const tau = Math.PI * 2;
const frames = (ms: number) => Math.round(ms * signatureRate / 1000);
export const materialFrames = frames(280);

export function hasVocal(voice?: Voice) {
  return voice?.material === 'pirate' || voice?.material === 'fiesta' || voice?.material === 'zombie';
}

// Preserve the character's material while changing its attack and movement.
const articulation: Record<Bank, { seed: number; length: number; pitch: number; sweep: number }> = {
  pet:   { seed: 1, length: 1.08, pitch: 1,    sweep: 1.06 },
  grab:  { seed: 2, length: 0.73, pitch: 0.9,  sweep: 1.25 },
  throw: { seed: 3, length: 1.1,  pitch: 0.95, sweep: 1.45 },
  drop:  { seed: 4, length: 0.83, pitch: 0.85, sweep: 0.72 },
  bump:  { seed: 5, length: 1,    pitch: 1,    sweep: 1 },
  wall:  { seed: 6, length: 0.95, pitch: 1.06, sweep: 0.94 },
  spark: { seed: 7, length: 0.52, pitch: 1.26, sweep: 0.81 },
  split: { seed: 8, length: 1.09, pitch: 1.04, sweep: 1.2 },
  merge: { seed: 9, length: 1.1,  pitch: 0.88, sweep: 0.79 }
};

// The optional mono recordings contain 280 ms cuts in 24 kHz PCM16 WAVs.
// The same renderer works with no recording, including offline on a first hit.
export function renderSignature(voice: Voice, bank: Bank, take: number, recording?: Int16Array) {
  const shape = articulation[bank];
  let seed = take * 7919 + shape.seed * 104729;
  for (let i = 0; i < voice.family.length; i++) seed = Math.imul(seed, 31) + voice.family.charCodeAt(i);
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const stretch = shape.length * (0.91 + 0.18 * random());
  const pitch = shape.pitch * (0.93 + 0.14 * random());
  const samples = new Float32Array(frames(280 * stretch));
  let used = 0;
  const paint: Parameters<Recipe>[0] = {
    take, random,
    tone(at, ms, from, to, level, decay = 4, vibrato = 0) {
      const start = frames(at * stretch);
      const length = Math.min(frames(ms * stretch), samples.length - start);
      const base = from * pitch;
      const delta = to * pitch * shape.sweep - base;
      let phase = 0;
      for (let i = 0; i < length; i++) {
        const u = i / length;
        const wobble = vibrato && vibrato * Math.sin(i * tau * 22 / signatureRate);
        phase += tau / signatureRate * Math.min(9300, base + delta * u + wobble);
        samples[start + i] += level * Math.sin(phase) * Math.exp(-decay * u)
          * Math.min(1, i / 32, (length - 1 - i) / 95);
      }
      used = Math.max(used, start + length);
    },
    noise(at, ms, low, high, level, decay = 4) {
      const start = frames(at * stretch);
      const length = Math.min(frames(ms * stretch), samples.length - start);
      const fast = 1 - Math.exp(-tau * high * pitch / signatureRate);
      const slow = 1 - Math.exp(-tau * low * pitch / signatureRate);
      let top = 0;
      let bottom = 0;
      for (let i = 0; i < length; i++) {
        const white = random() * 2 - 1;
        top += fast * (white - top);
        bottom += slow * (white - bottom);
        samples[start + i] += level * (top - bottom) * Math.exp(-decay * i / length)
          * Math.min(1, i / 13, (length - 1 - i) / 65);
      }
      used = Math.max(used, start + length);
    }
  };
  voice.recipe(paint);

  const cut = materialFrames;
  if (recording && recording.length >= cut) {
    // These four-cut sets put the vocal up front on gestures, then let the
    // wood, shell or slime lead the two impact takes.
    const hit = bank === 'bump' || bank === 'wall' || bank === 'drop' || bank === 'spark';
    const index = hasVocal(voice) ? (hit ? 2 : 0) + take % 2 : take;
    const start = index % Math.floor(recording.length / cut) * cut;
    const level = voice.material === 'save' ? 0.57 : 1.35;
    // Vary the recorded texture independently of the synthesized resonances.
    const step = (0.93 + 0.14 * random()) / stretch;
    for (let i = 0; i < samples.length && i * step < cut - 1; i++) {
      const pos = i * step;
      const at = start + Math.floor(pos);
      const v = recording[at] + (recording[at + 1] - recording[at]) * (pos % 1);
      samples[i] += v * level / 32768;
    }
    used = samples.length;
  }
  if (bank === 'throw') paint.noise(0, 229, 410, 3600, 0.21, 1.6);
  if (bank === 'spark') paint.noise(0, 130, 3000, 8400, 0.35, 4);
  if (bank === 'split') paint.tone(73, 103, 640, 1560, 0.09);
  if (bank === 'merge') paint.tone(19, 150, 312, 126, 0.17);

  // Match the loudest 40 ms and keep sharp transients below the peak limit.
  const wave = samples.subarray(0, used);
  const window = frames(40);
  let peak = 0;
  let energy = 0;
  let loudest = 0;
  for (let i = 0; i < wave.length; i++) {
    wave[i] *= Math.min(1, i / 20, (wave.length - 1 - i) / 114);
    peak = Math.max(peak, Math.abs(wave[i]));
    energy += wave[i] ** 2 - (i >= window ? wave[i - window] ** 2 : 0);
    loudest = Math.max(loudest, energy);
  }
  const gain = Math.min(0.8 / peak, 0.17 * Math.sqrt(window / loudest));
  for (let i = 0; i < wave.length; i++) wave[i] *= gain;
  return wave;
}
