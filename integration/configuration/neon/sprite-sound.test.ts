import { expect, it } from 'vitest';
import { neonArt, neonModels, stillNeonArt } from './neon-catalogue';
import { takePicker } from './flight-sound';
import { spriteVoice, voices } from './sprite-voices';
import { renderSignature, signatureCount, signatureRate } from './sprite-sound';

it('covers all draggable artwork and collapses stills, animations and model revisions', () => {
  const families = new Set<string>();
  for (const item of neonArt) {
    if (item.group === 'sky' || item.group === 'background') continue;
    const family = spriteVoice(item.id);
    expect(spriteVoice(stillNeonArt(item).id)).toBe(family);
    families.add(family);
  }
  for (const item of neonModels) families.add(spriteVoice(item.id));
  expect(families).toEqual(new Set(Object.keys(voices)));
  expect(spriteVoice('angel--gif')).toBe(spriteVoice('angel--short'));
  expect(spriteVoice('a2d20df9e710fd2e8b9179264169146a')).toBe(spriteVoice('glitch-nyan-cat--gif'));
  expect(spriteVoice('honey-bee-nyan-balloon--gif')).toBe(spriteVoice('glb-honeybeeballoon-anim'));
});

it('draws 30 different accents per family, with reproducible one-shots and quiet edges', () => {
  expect(signatureCount).toBe(30);
  const draw = takePicker();
  for (const [key, voice] of Object.entries(voices)) {
    const selections = Array.from({ length: signatureCount }, () => draw(key, signatureCount));
    expect(new Set(selections).size).toBe(signatureCount);
    expect(draw(key, signatureCount)).not.toBe(selections.at(-1));
    const first = renderSignature(voice, selections[0]);
    expect(first.length / signatureRate).toBeLessThan(0.35);
    expect(Math.max(...first.map(Math.abs))).toBeGreaterThan(0.05);
    expect(Math.max(...first.map(Math.abs))).toBeLessThan(0.801);
    expect(Math.abs(first[0]) + Math.abs(first[first.length - 1])).toBe(0);
  }
  const take = renderSignature(voices.biker, 5);
  expect(take).toEqual(renderSignature(voices.biker, 5));
  expect(take).not.toEqual(renderSignature(voices.biker, 6));
  expect(take).not.toEqual(renderSignature(voices.angel, 5));
});
