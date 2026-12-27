import { PixelBuddy } from './PixelBuddy';

// Each character in a sprite is one square on the original pixel grid.
const ink = {
  x: '#3d2145',
  w: '#fffcff',
  b: '#60d4fc',
  p: '#ffafcb',
  r: '#fb549e',
  y: '#ffe57a',
  s: '#c190ce'
};
const kitten = [
  '.............xx.........xx...',
  '............xwwx.......xwwx..',
  '....y.......xwpwxxxxxxxwpwx..',
  '...yyy......xwppwwwwwwwppwx..',
  '....y......xwwwwwwwwwwwwwwwx.',
  '...........xwwwxxwwwwwwxxwwx.',
  '...bbbbbbbbxwwwxwwwwwwwxwwwx.',
  'bbbpprpppppxwppwwwxxwwwwppwx.',
  'pppwwwwwwwwxwwwwwxwwxwwwwwwx.',
  'wwwpppppppppxwwwwwwwwwwwwwx..',
  'pppbbbbbbbbbbxxsssssssssxx...',
  'bbb..xxxxxxxxwwbbbbbbbbwwx...',
  '.............xwppprrpppwx....',
  '..............xxxxxxxxxx.....',
  '.............xwwx....xwwx....',
  '..............xx......xx.....'
];
type Pet = 'cat' | 'goblin' | 'pupgoblin' | 'snotling' | 'mage';
export function PixelPet({ pet }: { pet: Pet }) {
  if (pet !== 'cat') return <PixelBuddy pet={pet} />;
  const paths: Record<string, string> = {};
  const ribbon: Record<string, string> = {};

  const steps: Record<string, string> = {};
  kitten.forEach((row, y) =>
    [...row].forEach((color, x) => {
      if (color === '.') return;
      const cell = 'M' + x + ' ' + y + 'h1v1h-1Z';
      if ((y === 5 || y === 6) && x >= 15 && x <= 24 && color === 'x') {
        paths.w = (paths.w ?? '') + cell;
      } else if (y >= 6 && y <= 11 && x < 11) ribbon[color] = (ribbon[color] ?? '') + cell;
      else if (y >= 14 && x >= 13 && x <= 24) steps[color] = (steps[color] ?? '') + cell;
      else paths[color] = (paths[color] ?? '') + cell;
    })
  );
  const paint = (segment: Record<string, string>) =>
    Object.entries(segment).map(([color, d]) => (
      <path key={color} d={d} fill={ink[color as keyof typeof ink]} />
    ));
  return (
    <svg className="puppy-cat" viewBox="0 -1 29 18" shapeRendering="crispEdges" aria-hidden="true">
      {paint(paths)}
      <g className="pixel-cat-ribbon">{paint(ribbon)}</g>
      <path className="pixel-cat-eyes" fill={ink.x} d="M15 5h2v1h-1v1h-1ZM23 5h2v1h-1v1h-1Z" />
      <g className="pixel-cat-steps">{paint(steps)}</g>
    </svg>
  );
}

export function FacetedCat() {
  return (
    <svg className="puppy-cat" viewBox="0 0 144 84" aria-hidden="true">
      {['#55cef6', '#ffa9c0', 'white', '#ffa9c0', '#55cef6'].map((fill, i) => (
        <path
          key={fill + i}
          fill={fill}
          transform={'translate(0 ' + i * 6 + ')'}
          d="M0 29 22 24 42 30 82 20V27L42 37 22 31 0 36Z"
        />
      ))}
      <g stroke={ink.x} strokeWidth="2.4" strokeLinejoin="round">
        <path fill="#dbb6ff" d="M48 49 64 23 103 23 122 52 97 73 82 64 69 78 51 76 61 63Z" />
        <path fill="#fff3fd" d="M66 25 69 4 87 16 109 13 132 2 129 27 137 43 111 64 80 58 62 45Z" />
      </g>
      <path fill="#ad91f2" d="M64 25 75 58 50 49ZM86 61 101 64 96 71ZM62 63 70 67 54 74Z" />
      <path fill="#ff92be" d="M70 9 83 18 68 23ZM112 16 130 6 126 25Z" />
      <path fill="#e1c4fd" d="M65 44 83 20 99 40 81 57ZM123 23 135 43 111 62 101 45Z" />
      <path fill="#9bddff" d="M83 19 108 15 99 40Z" />
      <path fill="#ffc4de" d="M108 15 123 23 99 40Z" />
      <path fill="#fff" d="M81 57 99 40 111 62Z" />
      <path
        fill={ink.x}
        d="M79 36 87 32 87 41 81 41ZM110 32 118 34 116 41 110 40ZM96 43H104L100 47Z"
      />
      <path
        d="M94 49 100 47 105 50M77 45 57 42M79 49 60 52M120 46 141 43M118 50 138 54"
        fill="none"
        stroke={ink.x}
        strokeWidth="2"
      />
      <path fill="#ff76a6" d="M84 47 90 44 90 49ZM114 49 111 44 118 45Z" />
    </svg>
  );
}
