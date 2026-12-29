import { fireEvent, render } from '@testing-library/react';
import { expect, it } from 'vitest';
import { NewsCrawl } from './NewsCrawl';
import nyanCity from './messages/nyan-city.json';
import nyanSpace from './messages/nyan-space.json';
import puppyArcade from './messages/puppy-arcade.json';
import puppyLife from './messages/puppy-life.json';
import banners from './messages/banners.json';
import pats from './messages/pats.json';

const nyan = [...nyanCity, ...nyanSpace];
const puppy = [...puppyArcade, ...puppyLife];

it('keeps four distinct libraries of a thousand messages within their display limits', () => {
  const seen = new Set<string>();
  for (const [pool, limit] of [[nyan, 92], [puppy, 92], [banners, 30], [pats, 32]] as const) {
    expect(pool).toHaveLength(1000);
    for (const line of pool) {
      const key = line.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
      expect(key, line).not.toBe('');
      expect(seen.has(key), line).toBe(false);
      seen.add(key);
      expect(line.trim()).toBe(line);
      expect(line.length, line).toBeLessThanOrEqual(limit);
    }
  }
});

it.each([true, false])('shows each headline once, ten at a time, with a seamless handoff (Nyan %s)', (neon) => {
  const { container } = render(<NewsCrawl neon={neon} />);
  const displayed: string[] = [];
  const first = container.textContent;
  for (let batch = 0; batch < 100; batch++) {
    const track = container.firstElementChild!;
    const current = track.firstChild!.textContent!;
    const upcoming = track.lastElementChild!.textContent;
    const lines = current.split('✦').map((line) => line.trim()).filter(Boolean);
    expect(lines).toHaveLength(10);
    displayed.push(...lines);
    // In jsdom without AnimationEvent, React listens for the prefixed event.
    const end = typeof AnimationEvent === 'undefined' ? 'webkitAnimationEnd' : 'animationend';
    fireEvent(track, new Event(end, { bubbles: true }));
    expect(container.firstElementChild!.firstChild!.textContent).toBe(upcoming);
  }
  expect(new Set(displayed)).toEqual(new Set(neon ? nyan : puppy));
  expect(container.textContent).toBe(first);
});
