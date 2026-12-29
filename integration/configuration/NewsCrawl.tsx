import { useState } from 'react';
import nyanCity from './messages/nyan-city.json';
import nyanSpace from './messages/nyan-space.json';
import puppyArcade from './messages/puppy-arcade.json';
import puppyLife from './messages/puppy-life.json';
import { shuffleMessages } from './messages/shuffle';

const batchSize = 10;
const separator = '　 ✦　 ';

export function NewsCrawl({ neon }: { neon: boolean }) {
  const [headlines] = useState(() =>
    shuffleMessages(neon ? [...nyanCity, ...nyanSpace] : [...puppyArcade, ...puppyLife])
  );
  const [start, setStart] = useState(0);
  const next = (start + batchSize) % headlines.length;
  const batch = (offset: number) =>
    headlines.slice(offset, offset + batchSize).join(separator) + separator;
  const current = batch(start);

  // Only the current batch determines the travel distance. Its successor follows
  // just outside the track and lands at the same position when we swap them.
  return (
    <span
      key={start}
      style={{ animationDuration: `${current.length / 7}s` }}
      onAnimationEnd={() => setStart(next)}
    >
      {current}
      <span>{batch(next)}</span>
    </span>
  );
}
