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
const gremlin = [
  '...........xx...........',
  '.........xxggxx.........',
  'xx.....xxggghhgxx.....xx',
  'xgxx..xggggggggggx..xxgx',
  'xgpgxxggggggggggggxxgpgx',
  '.xppxggggggggggggggxppx.',
  '.xpgxggxxggggggxxggxgpx.',
  '..xgxggwxggggggwxggxgx..',
  '...xxggxxggxxggxxggxx...',
  '....xgppggggggggppgx....',
  '....xdgggxxxxxxgggdx....',
  '.....xddgwggggwgddx.....',
  '......xxddddddddxx......',
  '.....xggxbbbbbbxggx.....',
  '.....xgdxppppppxdgx.....',
  '......xxwwwwwwwwxx......',
  '.......xpppyypppx.......',
  '.......xbbyyyybbx.......',
  '.......xxxxxxxxxx.......',
  '......xgggx..xgggx......',
  '.......xxx....xxx.......'
];
type Pet = 'cat' | 'goblin' | 'pupgoblin' | 'snotling' | 'mage';
const colours = {
  goblin: { g: '#a7dd77', d: '#639853', h: '#def7a5' },
  pupgoblin: { g: '#ffc3df', d: '#d879aa', h: '#fff1ec' },
  snotling: { g: '#d8ee68', d: '#83b950', h: '#ffffb5' },
  mage: { g: '#cbb6ff', d: '#9060b5', h: '#f8e6ff' }
};
export function PixelPet({ pet }: { pet: Pet }) {
  const cat = pet === 'cat';
  const pixels = cat ? kitten : gremlin;
  const palette: Record<string, string> = cat ? ink : { ...ink, ...colours[pet] };
  const paths: Record<string, string> = {};
  pixels.forEach((row, y) =>
    [...row].forEach((color, x) => {
      if (color !== '.') paths[color] = (paths[color] ?? '') + 'M' + x + ' ' + y + 'h1v1h-1Z';
    })
  );
  return (
    <svg
      className={cat ? 'puppy-cat' : 'puppy-companion__art'}
      viewBox={cat ? '0 -1 29 18' : '0 -5 24 27'}
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      {Object.entries(paths).map(([color, d]) => (
        <path key={color} d={d} fill={palette[color]} />
      ))}
      {pet === 'mage' && (
        <>
          <path fill={ink.x} d="M3 4V2H7V0H9V-2H11V-5H15V-3H14V-1H16V1H18V2H21V4Z" />
          <path fill="#9659e0" d="M8 2V1H10V-1H12V-4H14V-3H13V0H15V1H17V2Z" />
          <path fill={ink.y} d="M11 1h2v2h-2Z" />
        </>
      )}
      {(pet === 'snotling' || pet === 'pupgoblin') && (
        <>
          <path fill={ink.x} d="M5 5V1H7V-1H10V2H8V5ZM14 2V-1H17V1H19V5H16V2Z" />
          <path
            fill={pet === 'snotling' ? '#ab6846' : ink.r}
            d="M6 4V1H7V0H9V1H7V4ZM15 1V0H17V1H18V4H17V1Z"
          />
          <path fill={ink.r} d="M11 11h2v2h-2z" />
          {pet === 'snotling' && <path fill="#42bc78" d="M13 9h1v3h-1z" />}
        </>
      )}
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
