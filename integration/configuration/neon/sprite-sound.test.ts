import { expect, it } from 'vitest';
import { neonArt, neonModels, stillNeonArt } from './neon-catalogue';
import { takePicker, type Bank } from './flight-sound';
import { flightClips } from './flight-clips';
import { spriteVoice, voices } from './sprite-voices';
import { materialFrames, renderSignature, signatureCount, signatureRate } from './sprite-sound';

it('covers all draggable artwork and collapses stills, animations and model revisions', () => {
  const families = new Set<string>();
  for (const item of neonArt) {
    if (item.group === 'sky' || item.group === 'background') continue;
    const family = spriteVoice(item.id);
    expect(spriteVoice(stillNeonArt(item).id)).toBe(family);
    families.add(family);
  }
  for (const item of neonModels) {
    families.add(spriteVoice(item.id));
    if (item.id.startsWith('glb-misc-x')) {
      expect(spriteVoice(item.id)).toBe(spriteVoice(item.id.replace('glb-misc-', 'misc--')));
    }
  }
  expect(families).toEqual(new Set(Object.keys(voices)));
  expect(spriteVoice('angel--gif')).toBe(spriteVoice('angel--short'));
  expect(spriteVoice('a2d20df9e710fd2e8b9179264169146a')).toBe(spriteVoice('glitch-nyan-cat--gif'));
  expect(spriteVoice('honey-bee-nyan-balloon--gif')).toBe(spriteVoice('glb-honeybeeballoon-anim'));
});

it('draws 20 different accents per family and class, with quiet edges', () => {
  expect(signatureCount).toBe(20);
  const draw = takePicker();
  for (const [key, voice] of Object.entries(voices)) {
    for (const bank of Object.keys(flightClips)) {
      const name = key + '/' + bank;
      const selections = Array.from({ length: signatureCount }, () => draw(name, signatureCount));
      expect(new Set(selections).size).toBe(signatureCount);
      expect(draw(name, signatureCount)).not.toBe(selections.at(-1));
    }
    const first = renderSignature(voice, 'pet', 0);
    expect(first.length / signatureRate).toBeLessThan(0.35);
    expect(Math.max(...first.map(Math.abs))).toBeGreaterThan(0.05);
    expect(Math.max(...first.map(Math.abs))).toBeLessThan(0.801);
    expect(Math.abs(first[0]) + Math.abs(first[first.length - 1])).toBe(0);
  }
});

it('gives one character distinct articulations for all nine actions', () => {
  const fingerprints = new Set<string>();
  for (const bank of Object.keys(flightClips) as Bank[]) {
    for (let take = 0; take < signatureCount; take++) {
      const wave = renderSignature(voices.biker, bank, take);
      fingerprints.add(wave.slice(0, 64).join(','));
    }
  }
  expect(fingerprints.size).toBe(9 * signatureCount);
  const take = renderSignature(voices.biker, 'grab', 5);
  expect(take).toEqual(renderSignature(voices.biker, 'grab', 5));
  expect(take).not.toEqual(renderSignature(voices.angel, 'grab', 5));
});

it('routes props and their costumes to the matching recorded material', () => {
  for (const [id, material] of Object.entries({
    'fancy--gif': 'clink', 'birthday-nyan-balloon--gif': 'frosting', 'glb-misc-x67': 'frosting',
    'disco--short': 'disco', 'misc--x37': 'disco', 'glb-misc-x19': 'heartbeat',
    'floppy--gif': 'save', 'misc--x62': 'save',
    'glb-biker2-anim': 'engine', 'biker--gif--2': 'engine', 'vrm-biker-2-v1-still': 'engine',
    'zombie--short': 'zombie', 'glb-zombieballoon': 'zombie', 'glb-pirate2-anim': 'pirate',
    'fiesta-dog--gif': 'fiesta', 'fiesta-dog-balloon--still': 'fiesta', 'glb-fiestadog': 'fiesta',
    'taco--gif': 'crunch', 'misc--x22': 'crunch',
    'blue-nyan-balloon--gif': 'helium', 'multi-nyan-balloon--still': 'helium'
  })) {
    expect(voices[spriteVoice(id)].material).toBe(material);
  }
});

it('uses the vocal cuts for gestures and the material cuts on impact', () => {
  const recording = new Int16Array(4 * materialFrames);
  recording.fill(16000, 50, 350);
  recording.fill(-16000, 2 * materialFrames + 50, 2 * materialFrames + 350);
  for (const key of ['zombie', 'pirate', 'fiesta-dog']) {
    for (const bank of ['pet', 'grab', 'throw', 'wall', 'bump', 'drop'] as const) {
      const samples = renderSignature(voices[key], bank, 0, recording);
      const direction = ['wall', 'bump', 'drop'].includes(bank) ? -1 : 1;
      expect(samples[120] * direction).toBeGreaterThan(0);
    }
  }
});
