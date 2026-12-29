import type { Voice } from './sprite-voices';

export const signatureCount = 30;
export const signatureRate = 24000;
const tau = Math.PI * 2;
const { sin, exp } = Math;

// A deterministic, short one-shot. The take sets the articulation of the whole
// flight. Impact strength, direction and size are applied later by the mixer.
export function renderSignature([texture, hz, ratio, pulses]: Voice, take: number) {
  let seed = (hz * 503 + take * 7919 + pulses * 101) | 0;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const seconds = (0.096 + pulses * 0.026) * (0.85 + random() * 0.36);
  const samples = new Float32Array(Math.round(seconds * signatureRate));
  const step = samples.length / (pulses + 0.6);
  const pitch = hz * (0.84 + random() * 0.32);
  const sweep = ratio * (0.94 + random() * 0.12);
  const flutter = 12 + random() * 24;
  const grit = 0.4 + random() * 0.6;
  for (let pulse = 0; pulse < pulses; ++pulse) {
    const start = Math.round(step * (pulse + (pulse ? random() * 0.19 : 0)));
    const length = Math.min(samples.length - start, Math.floor(step * (1.1 + random() * 0.5)));
    const base = pitch * (pulse ? 0.74 + random() * 0.61 : 1);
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
      phase += tau * base * (1 + (sweep - 1) * progress) / signatureRate;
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
