import type { Voice } from './sprite-voices';
import type { Bank } from './flight-sound';

export const signatureCount = 30;
export const signatureRate = 24000;
const tau = Math.PI * 2;
const { sin, exp } = Math;

// Each action excites the same sprite texture in a different way. These are
// relative to the neutral profile, before size and impact physics are applied.
const articulation: Record<Bank, { seed: number; length: number; pitch: number; sweep: number }> = {
  pet:   { seed: 1, length: 1.18, pitch: 1,    sweep: 1.02 },
  grab:  { seed: 2, length: 0.72, pitch: 0.86, sweep: 1.55 },
  throw: { seed: 3, length: 1.22, pitch: 0.95, sweep: 1.32 },
  drop:  { seed: 4, length: 0.76, pitch: 0.8,  sweep: 0.64 },
  bump:  { seed: 5, length: 0.88, pitch: 0.83, sweep: 0.78 },
  wall:  { seed: 6, length: 0.96, pitch: 1.08, sweep: 0.93 },
  spark: { seed: 7, length: 0.57, pitch: 1.36, sweep: 0.61 },
  split: { seed: 8, length: 1.12, pitch: 1.04, sweep: 1.18 },
  merge: { seed: 9, length: 1.16, pitch: 0.88, sweep: 0.91 }
};

export function renderSignature([texture, hz, ratio, pulses]: Voice, bank: Bank, take: number) {
  const shape = articulation[bank];
  let seed = (hz * 503 + take * 7919 + pulses * 101 + shape.seed * 104729) | 0;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const seconds = shape.length * (0.096 + pulses * 0.026) * (0.85 + random() * 0.36);
  const samples = new Float32Array(Math.round(seconds * signatureRate));
  const count = bank === 'split' ? 2 : bank === 'spark' ? Math.max(3, pulses) : pulses;
  const step = samples.length / (count + 0.6);
  const pitch = hz * shape.pitch * (1 + (random() - 0.5) * (bank === 'pet' ? 0.08 : 0.32));
  const sweep = ratio ** 0.65 * shape.sweep * (0.94 + random() * 0.12);
  const flutter = 12 + random() * 24;
  const grit = 0.4 + random() * 0.6;
  for (let pulse = 0; pulse < count; ++pulse) {
    const start = Math.round(step * (pulse + (pulse ? random() * 0.19 : 0)));
    const length = Math.min(samples.length - start, Math.floor(step * (1.1 + random() * 0.5)));
    const base = pitch * (bank === 'split' ? (pulse ? 1.24 : 0.81) : pulse ? 0.74 + random() * 0.61 : 1);
    const level = pulse ? 0.48 + random() * 0.5 : 1;
    const decay = 2.4 + random() * 2.6;
    let phase = 0;
    let low = 0;
    for (let i = 0; i < length; ++i) {
      const u = i / length;
      const t = i / signatureRate;
      const noise = random() * 2 - 1;
      low += (noise - low) * Math.min(0.65, base / 3500);
      const air = noise - low;
      const vibrato = sin(tau * flutter * t);
      const progress = texture === 'pixel' || texture === 'glitch' ? Math.floor(u * 6) / 6 : u;
      phase += tau * Math.min(2900, base * (1 + (sweep - 1) * progress)) / signatureRate;
      const tone = sin(phase);
      const tap = exp(-u * decay);
      const swell = sin(Math.PI * u);
      let x: number;
      switch (texture) {
        case 'pixel': x = (tone + grit * 0.28 * sin(3 * phase)) * (1 - u); break;
        case 'glass': x = (tone + 0.34 * sin(2.71 * phase) * tap) * exp(-u * 2); break;
        case 'bells': x = (tone + 0.46 * sin(2.03 * phase) + 0.2 * sin(3.59 * phase)) * tap; break;
        case 'aurora': x = (tone + 0.62 * sin(phase * 1.018 + vibrato)) * swell; break;
        case 'crunch': x = (grit * air + 2 * low + 0.52 * tone) * tap * tap; break;
        case 'motor': x = (tone + 0.48 * sin(phase * 3) + low) * (0.7 + 0.3 * vibrato) * (1 - u); break;
        case 'rubber': x = sin(phase + 1.8 * sin(u * 7)) * (1 - u); break;
        case 'thump': x = (tone + 0.24 * sin(phase * 2.2) + low) * tap; break;
        case 'wood': x = (tone + 0.53 * sin(1.61 * phase) + low * 1.3) * tap * tap; break;
        case 'growl': x = Math.tanh(2 * tone + sin(2.6 * phase) + low * 3) * swell; break;
        case 'laser': x = sin(phase + grit * sin(phase * 0.54)) * (1 - u); break;
        case 'yip': x = (sin(phase + 2 * vibrato) + 0.4 * sin(2.02 * phase) + low) * swell; break;
        case 'drive': x = (tone + 0.5 * sin(phase * 3.7) + air * grit) * exp(-u * 9); break;
        case 'glitch': x = Math.round(tone * 3) / 3 * (vibrato > 0 ? 0.22 : 1) * (1 - u); break;
        case 'heart': x = (tone + 0.27 * sin(phase * 2)) * swell * tap; break;
        case 'cloth': x = (low + 0.05 * grit * air) * swell; break;
        case 'fizz': x = (grit * air + 0.3 * tone) * tap * (0.68 + 0.32 * vibrato); break;
        case 'bubble': x = sin(phase + 5 * u * u * u) * swell * tap; break;
        case 'shaker': x = (air + 0.4 * sin(phase * 3.12)) * tap; break;
        case 'surf': x = (2.5 * low + 0.16 * air) * swell * (1 - u); break;
        case 'static': x = (low + 0.28 * air + 0.24 * tone) * (1 - u); break;
        case 'whistle': x = sin(phase + 0.78 * vibrato) * swell; break;
      }
      // Keep the material audible while varying the attack, motion and tail.
      switch (bank) {
        case 'pet': x = x * (0.8 + 0.2 * vibrato) + 0.16 * sin(phase + 1.6 * swell) * swell; break;
        case 'grab': x = x * (0.6 + 0.8 * swell) + 0.22 * tone * swell; break;
        case 'throw': x = (0.53 + swell) * x + 0.82 * low * swell; break;
        case 'drop': x = (x + 0.38 * sin(phase * 0.5)) * (1 - u); break;
        case 'bump': x = x * (0.6 + tap) + 0.45 * sin(phase * 0.62) * tap; break;
        case 'wall': x += 0.31 * sin(phase * 1.47) * exp(-2 * u) + 0.3 * air * tap * tap; break;
        case 'spark': x = (x + 0.45 * air) * (0.65 + 0.35 * vibrato) * (1 - u); break;
        case 'split': x += 0.4 * sin(phase + (pulse ? 1 : -1) * 5 * u * u) * tap; break;
        case 'merge': x = x * (0.65 + swell) + 0.44 * tone * sin(6 * (1 - u) ** 2) * swell; break;
      }
      samples[start + i] += x * level * Math.min(1, i / 38, (length - 1 - i) / 100);
    }
  }

  // Match the loudest 40 ms, capping peaks on short transients.
  let peak = 0;
  let energy = 0;
  let loudest = 0;
  const window = signatureRate * 0.04;
  for (let i = 0; i < samples.length; i++) {
    peak = Math.max(peak, Math.abs(samples[i]));
    energy += samples[i] ** 2 - (i >= window ? samples[i - window] ** 2 : 0);
    loudest = Math.max(loudest, energy);
  }
  const gain = Math.min(0.8 / peak, 0.17 * Math.sqrt(window / loudest));
  for (let i = 0; i < samples.length; i++) samples[i] *= gain;
  return samples;
}
