import type { CompanionPet } from './PuppyCompanion';
import './pixel-buddy.css';

type Palette = {
  body: string;
  light: string;
  shade: string;
  deep: string;
  ear: string;
  accent: string;
};

const palettes: Record<CompanionPet, Palette> = {
  goblin: {
    body: '#a7dd77',
    light: '#def7a5',
    shade: '#639853',
    deep: '#3d2145',
    ear: '#f2a5b9',
    accent: '#ffcf5c'
  },
  pupgoblin: {
    body: '#ffc3df',
    light: '#fff1ec',
    shade: '#d879aa',
    deep: '#3d2145',
    ear: '#7ccdf0',
    accent: '#f5a9d0'
  },
  snotling: {
    body: '#d8ee68',
    light: '#ffffb5',
    shade: '#83b950',
    deep: '#3d2145',
    ear: '#bf764a',
    accent: '#73d6ef'
  },
  mage: {
    body: '#cbb6ff',
    light: '#f8e6ff',
    shade: '#9060b5',
    deep: '#3d2145',
    ear: '#f0aac4',
    accent: '#ffd76c'
  }
};

// The two halves share ear and paw shapes but step on opposite beats.
const sides = [0, 1];
const mirror = (side: number) => (side ? 'translate(32 0) scale(-1 1)' : undefined);
export function PixelBuddy({ pet }: { pet: CompanionPet }) {
  const c = palettes[pet];
  const puppy = pet === 'pupgoblin' || pet === 'snotling';
  return (
    <svg
      className="puppy-companion__art puppy-companion__art--pixel pixel-buddy"
      viewBox="0 0 64 64"
      shapeRendering="crispEdges"
      aria-hidden="true"
      fill={c.deep}
    >
      <path fill="#3d21453d" d="M16 58h32v2h4v2H12v-2h4Z" />
      <g className="pixel-buddy__sprite">
        <g transform="scale(2)">
          <g className="pixel-buddy__tail">
            <path d="M19 24h5v-2h1v-2h4v1h1v4h-1v2h-2v1h-8Z" />
            <path fill={c.shade} d="M21 25h4v-2h1v-2h2v1h1v3h-1v1h-2v1h-5Z" />
            <path fill={c.light} d="M26 21h2v1h1v2h-2v-1h-1Z" />
          </g>
          {sides.map((side) => (
            <g key={side} transform={mirror(side)}>
              <g className={'pixel-buddy__foot foot-' + side}>
                <path d="M10 26h5v4H9v-3h1Z" />
                <path fill={c.body} d="M11 27h3v2h-4v-1h1Z" />
              </g>
            </g>
          ))}
          <path d="M9 20h14v8H9Z" />
          {['#5bcff2', '#ff9aba', '#fff', '#ff9aba', '#5bcff2'].map((fill, i) => (
            <path key={i} fill={fill} d={'M10 ' + (22 + i) + 'h12v1H10Z'} />
          ))}
          <path d="M14 23h1v1h2v-1h1v2h-1v1h-2v-1h-1Z" fill="#ff488f" />
          <g className="pixel-buddy__head">
            <g className="pixel-buddy__ears">
              {sides.map((side) => (
                <g key={side} transform={mirror(side)}>
                  <path d="M0 6h3v1h2v1h2v1h3v8H4v-1H3v-2H2v-2H1V9H0Z" />
                  <path fill={c.body} d="M1 7h1v1h2v1h2v1h3v6H5v-1H4v-2H3v-2H2V9H1Z" />
                  <path fill={c.ear} d="M3 10h2v1h3v4H6v-1H5v-2H4v-1H3Z" />
                </g>
              ))}
            </g>
            <path d="M5 10h1V8h2V6h3V5h3V3h2V2h3v3h3v1h2v2h2v2h1v8h-1v2h-2v1h-3v1H11v-1H8v-1H6v-2H5Z" />
            <path
              fill={c.shade}
              d="M6 11h1V9h2V7h3V6h3V4h2V3h1v3h3v1h2v2h2v2h1v7h-1v1h-2v1h-3v1h-8v-1H9v-1H7v-1H6Z"
            />
            <path
              fill={c.body}
              d="M6 11h1V9h2V7h3V6h3V4h2V3h1v3h3v1h2v2h2v2h1v5h-1v2h-2v1h-3v1h-8v-1H9v-1H7v-2H6Z"
            />
            <path fill={c.light} d="M10 8h2V7h3v1h-2v1h-3ZM15 5h2v1h-2Z" />
            {puppy && (
              <g className="pixel-buddy__floppy-ears">
                {sides.map((side) => (
                  <g key={side} transform={mirror(side)}>
                    <path d="M4 6h1V4h2V3h3v1h2v3h-2v2H9v3H8v3H7v1H4v-1H3V8h1Z" />
                    <path
                      fill={pet === 'snotling' ? c.ear : c.shade}
                      d="M5 6h1V5h1V4h3v1h1v1H9v2H8v3H7v3H6v1H4V9h1Z"
                    />
                    <path fill={c.light} d="M6 6h1V5h2v1H7v2H6Z" />
                  </g>
                ))}
              </g>
            )}
            <g className="pixel-buddy__face">
              <g className="pixel-buddy__eyes">
                <path d="M9 12h1v-1h3v5h-3v-1H9ZM19 11h3v1h1v3h-1v1h-3Z" />
                <path fill="white" d="M10 12h1v1h-1ZM20 12h1v1h-1Z" />
                <path fill="#9774e5" d="M11 15h1v1h-1ZM20 15h1v1h-1Z" />
              </g>
              <path className="pixel-buddy__closed" d="M9 14h4v1H9ZM19 14h4v1h-4Z" />
              <path
                className="pixel-buddy__happy"
                d="M9 14h1v-1h2v1h1v1h-1v-1h-2v1H9ZM19 14h1v-1h2v1h1v1h-1v-1h-2v1h-1Z"
              />
              <path className="pixel-buddy__blush" fill="#ff6995" d="M8 16h3v1H8ZM21 16h3v1h-3Z" />
              <path fill={c.light} d="M12 16h2v-1h4v1h2v2h-2v1h-4v-1h-2Z" />
              <path
                className="pixel-buddy__mouth"
                d="M14 15h4v1h-1v1h-2v-1h-1ZM12 17h3v1h-3ZM17 17h3v1h-3Z"
              />
              <path className="pixel-buddy__tongue" fill="#fa5586" d="M15 17h2v3h-2Z" />
              {pet === 'snotling' && <path fill="#36c876" d="M17 16h1v3h-1Z" />}
            </g>
            {pet === 'mage' ? (
              <g>
                <path d="M5 8h3V6h3V4h2V2h2V0h6v3h-2v2h2v1h3v2h3v2H5Z" />
                <path fill="#7541b3" d="M9 8V7h3V5h2V3h2V1h4v1h-2v3h1v1h1v1h3v1Z" />
                <path fill={c.accent} d="M14 7h1V6h2v1h1v1h-1v1h-2V8h-1Z" />
              </g>
            ) : (
              <g>
                <path d="M20 4h2v1h2V4h2v4h-2V7h-2v1h-2Z" />
                <path
                  fill={pet === 'goblin' ? c.accent : '#ff559f'}
                  d="M20 5h2v1h2V5h2v2h-2V6h-2v1h-2Z"
                />
                <path fill="#87eaff" d="M22 5h2v2h-2Z" />
              </g>
            )}
          </g>
          {sides.map((side) => (
            <g key={side} transform={mirror(side)}>
              <g className={'pixel-buddy__paws paw-' + side}>
                <path d="M8 21h4v5h-1v1H8v-1H7v-4h1Z" />
                <path fill={c.body} d="M8 22h3v3h-1v1H8Z" />
                <path fill={c.light} d="M8 23h2v1H8Z" />
              </g>
            </g>
          ))}
        </g>
      </g>
    </svg>
  );
}
