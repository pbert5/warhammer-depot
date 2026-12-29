import { expect, it } from 'vitest';
import { nyanVariants } from '../nyan-cat/variants';
import { neonArt, neonModels } from '../neon/neon-catalogue';
import { spriteIdentity } from './sprite-identity';
import { createSpriteReplies } from './sprite-replies';

const voices = import.meta.glob<string>('./sprites/*.txt', { import: 'default', query: '?raw', eager: true });

it('keeps 500 short, distinct tap messages for each character, including across voices', () => {
  const seen = new Map<string, string>();
  for (const [file, text] of Object.entries(voices)) {
    const lines = text.trim().split(/\r?\n/);
    expect(lines, file).toHaveLength(500);
    for (const line of lines) {
      const key = line.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (!key || line.length > 40 || line !== line.trim()) throw new Error(`${file} invalid line "${line}"`);
      if (seen.has(key)) throw new Error(`${file} repeats "${line}" from ${seen.get(key)}`);
      seen.set(key, file);
    }
  }
});

it('deals a whole voice before repeating it, even across formats and simultaneous first taps', async () => {
  const draw = createSpriteReplies();
  const ids = ['apple', 'apple--short', 'apple--gif--2', 'vrm-apple-1-v0-still', 'glb-apple2-anim'];
  const seen = await Promise.all(Array.from({ length: 500 }, (_, i) => draw(ids[i % ids.length])));
  const deck = new Set(voices['./sprites/apple.txt'].trim().split(/\r?\n/));
  expect(new Set(seen)).toEqual(deck);
  expect(deck.has((await draw('apple--gif'))!)).toBe(true);
  expect(await draw('unknown')).toBeUndefined();
});

it('keeps visually different props distinct while resolving revisions and alternate artwork', () => {
  expect(spriteIdentity('9052f23be72a480b0b2ed96afd3083f6')).toBe('glitch-nyan-cat');
  expect(spriteIdentity('misc--x83')).toBe(spriteIdentity('winky--x5'));
  expect(spriteIdentity('misc--x82')).toBe(spriteIdentity('misc--x54'));
  expect(spriteIdentity('misc--x85')).not.toBe(spriteIdentity('misc--x69'));
  expect(spriteIdentity('vampire--short')).not.toBe(spriteIdentity('vampire-nyan-balloon--gif'));
});

it('pairs the same flying characters in both themes, including costumes and model exports', () => {
  const cats = new Set(nyanVariants.map(({ id }) => id));
  expect(cats.size).toEqual(49);
  const art = neonArt.filter(({ group }) => group === 'cat');
  expect(new Set(art.map(({ id }) => spriteIdentity(id)))).toEqual(cats);
  for (const cat of cats) expect(voices).toHaveProperty([`./sprites/${cat}.txt`]);
  for (const { id } of neonModels.filter(({ format }) => format === 'vrm')) {
    expect(cats.has(spriteIdentity(id)), id).toBe(true);
  }
});

it('covers every animated sprite, its stills and the PuppyNet companions', () => {
  const expected = new Set(['trans-cat', 'pupgoblin', 'goblin', 'snotling', 'mage']);
  const props = neonArt.filter(({ group }) => group !== 'background' && group !== 'sky');
  for (const art of props) {
    if (art.animated) expected.add(spriteIdentity(art.id));
  }
  const actual = new Set(Object.keys(voices).map((file) => file.slice('./sprites/'.length, -4)));
  expect(actual).toEqual(expected);
  for (const art of props) {
    if (art.group !== 'misc') expect(actual.has(spriteIdentity(art.id)), art.id).toBe(true);
  }
  for (const { id } of neonModels) {
    if (!id.startsWith('glb-bg-') && !id.startsWith('glb-misc-')) {
      expect(actual.has(spriteIdentity(id)), id).toBe(true);
    }
  }
});
