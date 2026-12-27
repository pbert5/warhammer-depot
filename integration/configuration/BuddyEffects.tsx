import './buddy-effects.css';

// Seven-pixel emotes, drawn in the same palette as the pets.
const glyphs = {
  heart: 'M1 1h2v1h1V1h2v1h1v2H6v1H5v1H4v1H3V6H2V5H1V4H0V2h1Z',
  star: 'M3 0h1v2h1v1h2v1H5v1H4v2H3V5H2V4H0V3h2V2h1Z',
  note: 'M2 1h2V0h3v5H6v1H4V4h2V2H4v1H3v3H2v1H0V5h2Z',
  nap: 'M1 1h5v1H5v1H4v1H3v1h3v1H1V5h1V4h1V3h1V2H1Z',
  alert: 'M3 0h2v3H4v1H3ZM3 5h2v2H3Z',
  dust: 'M1 3h2V2h2v2h1v1H1ZM0 1h1v1H0Z',
  drop: 'M3 0h1v2h1v1h1v3H5v1H2V6H1V3h1V2h1Z',
  speed: 'M0 1h6v1H0ZM2 3h5v1H2ZM0 5h4v1H0Z'
};
const effects: Record<string, keyof typeof glyphs> = {
  love: 'heart',
  beg: 'heart',
  wiggle: 'heart',
  dance: 'note',
  nap: 'nap',
  surprise: 'alert',
  dig: 'dust',
  land: 'dust',
  zoom: 'speed',
  sneeze: 'drop',
  shake: 'drop',
  pant: 'drop',
  spin: 'star',
  hop: 'star',
  wave: 'star',
  wake: 'star',
  scratch: 'dust',
  peek: 'star',
  howl: 'note',
  roll: 'dust',
  shiver: 'drop',
  squint: 'alert',
  kiss: 'heart',
  prance: 'star'
};

export function BuddyEffects({ pose }: { pose: string }) {
  const glyph = effects[pose];
  if (!glyph) return null;
  return (
    <span className="buddy-emotes" data-glyph={glyph} aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <svg key={index} viewBox="-1 -1 9 9" shapeRendering="crispEdges">
          <path stroke="#442046" strokeWidth="1.4" paintOrder="stroke" d={glyphs[glyph]} />
        </svg>
      ))}
    </span>
  );
}
