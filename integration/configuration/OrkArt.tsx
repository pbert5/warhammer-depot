/** Original scrap-comic Ork art for the WAAAGH! extreme layer. */
import './ork-art.css';
export type OrkPet = 'buggy' | 'grot' | 'squig' | 'mek' | 'boss';
export type OrkStyle = 'classic' | 'pixel' | 'poly';

const palette: Record<Exclude<OrkPet, 'buggy'>, { body: string; shade: string; accent: string }> = {
  grot: { body: '#7fb548', shade: '#3d672a', accent: '#e0bd39' },
  squig: { body: '#dc4b43', shade: '#812b36', accent: '#f5d44f' },
  mek: { body: '#778277', shade: '#394743', accent: '#e57e2e' },
  boss: { body: '#4f9b42', shade: '#205b32', accent: '#f0bd31' }
};

function Eyes({ x = 0, y = 0 }: { x?: number; y?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} fill="#161b17" stroke="#0e110f" strokeWidth="1">
      <ellipse cx="-9" cy="0" rx="6" ry="8" />
      <ellipse cx="9" cy="-3" rx="6" ry="8" />
      <circle fill="#f7d64a" cx="-7" cy="-2" r="2" />
      <circle fill="#f7d64a" cx="10" cy="-5" r="2" />
    </g>
  );
}

function BuggyClassic() {
  return (
    <svg className="ork-art ork-art--buggy" viewBox="0 0 220 118" aria-hidden="true">
      <g stroke="#1b211c" strokeWidth="3" strokeLinejoin="round">
        <path fill="#a83c2c" d="M21 65 34 35 89 25 125 43 194 48 211 75 193 90 37 90 11 78Z" />
        <path fill="#d56826" d="m37 38 15-22 15 20-7 7ZM160 46l17-26 17 29-13 7Z" />
        <path fill="#273b2a" d="M74 30h48l18 29H61Z" />
        <path fill="#83b84b" d="M80 44q10-28 28-12l5 18-15 11-20-5Z" />
        <path fill="#f1ce45" d="M91 63q13-17 26-2l-2 12H93Z" />
        <path fill="#202820" d="m130 59 23-20 14 8-9 15Z" />
        <path fill="#dc8c2f" d="M178 45h23l-8 12h-18Z" />
        <path fill="#4a5147" d="m22 64-16 7 16 8 15-11ZM201 63l15 5-14 11-16-8Z" />
        <path fill="#3c4940" d="M45 82h24l-7 12H39ZM156 81h27l6 13h-31Z" />
        <path
          fill="#141a16"
          d="M34 90a18 18 0 1 0 36 0a18 18 0 1 0-36 0ZM154 90a18 18 0 1 0 36 0a18 18 0 1 0-36 0Z"
        />
        <circle fill="#d4a33c" cx="52" cy="90" r="7" />
        <circle fill="#d4a33c" cx="172" cy="90" r="7" />
        <path fill="#d74b29" d="m3 33 15-8 7 11-15 8ZM202 30l15-8-2 17-15 2Z" />
        <path fill="#f5c636" d="M135 22h8v26h-8ZM145 17h8v31h-8Z" />
      </g>
      <path
        className="ork-art__smoke"
        d="M197 24q-10-15 2-22m9 25q-4-14 6-20"
        fill="none"
        stroke="#8a9382"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        className="ork-art__motion"
        d="M18 99h-15m35 9H16m163-4h-19"
        fill="none"
        stroke="#e9c84b"
        strokeWidth="4"
      />
    </svg>
  );
}

function BuggyPixel() {
  return (
    <svg
      className="ork-art ork-art--buggy ork-art--pixel"
      viewBox="0 0 32 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <path fill="#172018" d="M1 9h3V6h5V4h8v2h8v1h5v4h-3v3h-5v-2H8v2H3v-2H1Z" />
      <path fill="#a83c2c" d="M4 8V6h7V5h6v3h10v3H4Z" />
      <path fill="#dc8c2f" d="M8 5 10 2l2 3Zm13 2 2-4 2 4Z" />
      <path fill="#83b84b" d="M12 8V5h4l2 3Z" />
      <path fill="#f1ce45" d="M14 8h3v3h-3Z" />
      <path fill="#e9c84b" d="M18 3h1v5h-1Zm2-1h1v6h-1Z" />
      <path fill="#141a16" d="M5 11h6v4H5Zm17 0h6v4h-6Z" />
      <path fill="#d4a33c" d="M7 12h2v2H7Zm17 0h2v2h-2Z" />
      <path fill="#8a9382" d="M27 4h1V1h1v3h1v1h-3Z" />
    </svg>
  );
}

function BuggyPoly() {
  return (
    <svg className="ork-art ork-art--buggy ork-art--poly" viewBox="0 0 220 118" aria-hidden="true">
      <path
        fill="#532d29"
        stroke="#142018"
        strokeWidth="4"
        d="M11 78 33 40 91 25 129 43 199 49 214 76 193 94 35 94Z"
      />
      <path fill="#c6502d" stroke="#142018" strokeWidth="3" d="m28 68 16-27 49-10 32 19-18 30Z" />
      <path
        fill="#e6a22e"
        stroke="#142018"
        strokeWidth="3"
        d="m39 42 13-25 16 23Zm123 8 18-30 16 32Z"
      />
      <path fill="#709b4b" stroke="#142018" strokeWidth="3" d="m73 34 48 8 15 24H60Z" />
      <path fill="#d9ba3b" d="m85 49 19-12 10 22-17 10Z" />
      <path
        fill="#151b16"
        stroke="#142018"
        strokeWidth="4"
        d="M33 88a19 19 0 0 0 38 0Zm120 0a19 19 0 0 0 38 0Z"
      />
      <circle fill="#e3ac38" cx="52" cy="89" r="8" />
      <circle fill="#e3ac38" cx="172" cy="89" r="8" />
      <path
        fill="#e1472b"
        stroke="#142018"
        strokeWidth="3"
        d="m5 33 20-8 5 13-18 8Zm194 0 16-10 1 16-17 5Z"
      />
      <path
        className="ork-art__smoke"
        d="M195 23q-10-14 1-21m10 23q-4-13 6-19"
        fill="none"
        stroke="#899485"
        strokeWidth="5"
      />
    </svg>
  );
}

function CharacterClassic({ pet }: { pet: Exclude<OrkPet, 'buggy'> }) {
  const c = palette[pet];
  const isSquig = pet === 'squig';
  return (
    <svg className={`ork-art ork-art--${pet}`} viewBox="0 0 120 128" aria-hidden="true">
      <g stroke="#1b211c" strokeWidth="3" strokeLinejoin="round">
        <path
          fill={c.shade}
          d={
            isSquig
              ? 'M19 82q-7-30 21-47 36-25 63 8 19 25-4 50-27 29-62 7Z'
              : 'M30 111 21 56Q19 25 60 20t40 36l-8 55Z'
          }
        />
        {!isSquig && <path fill={c.body} d="M24 57Q22 18 60 19t36 38q-8 21-34 20T24 57Z" />}
        {isSquig ? (
          <>
            <path fill={c.body} d="M20 62q-4-31 26-34 42-5 53 30-12 26-41 30-31-1-38-26Z" />
            <path fill="#f0d449" d="m32 36-19-18 24 6ZM87 35l19-19-6 27Z" />
          </>
        ) : (
          <>
            <path fill="#e9b437" d="M27 35 8 6l32 20ZM83 27l28-23-15 37Z" />
            <path fill="#f1d047" d="m47 83 11 23-14 12-8-24Zm31 1 8 19-12 15-6-30Z" />
          </>
        )}
        <Eyes x={60} y={isSquig ? 52 : 48} />
        <path
          fill="#d7b32f"
          d={isSquig ? 'M48 65q12 10 24 0l-5 14H53Z' : 'M43 62q17 14 34 0l-7 21H51Z'}
        />
        <path d="M47 70h5m17 0h5" stroke="#fff1a4" strokeWidth="3" />
        {!isSquig && <path fill={c.accent} d="M40 94h40l10 26H29Z" />}
        {pet === 'mek' && (
          <>
            <path fill="#9da49b" d="m34 58-18 19 19 4 14-19ZM85 58l22 11-13 13-18-15Z" />
            <circle fill="#e14a2d" cx="61" cy="101" r="8" />
          </>
        )}
        {pet === 'boss' && (
          <path fill="#d14a31" d="m23 41 12-30 12 25 17-32 12 35 23-25-7 35q-34 18-69 0Z" />
        )}
        <path fill="#181f19" d="M39 119h17l-3 7H34ZM71 119h17l5 7H72Z" />
      </g>
      {pet === 'mek' && (
        <path
          className="ork-art__smoke"
          d="M28 16q-8-10 2-15m8 17q-3-10 5-15"
          fill="none"
          stroke="#aab29e"
          strokeWidth="4"
        />
      )}
    </svg>
  );
}

const pixelBits: Record<Exclude<OrkPet, 'buggy'>, string[]> = {
  grot: [
    '....xx....',
    '..xggggx..',
    '.xggggggx.',
    'xgggyygggx',
    'xggxxxxggx',
    '.xggggggx.',
    '..xgxxgx..',
    '...xxxx...'
  ],
  squig: [
    '...xx.....',
    '..xrrrrx..',
    '.xrrrrrrx.',
    'xrrryyrrrx',
    'xrrrrrrrrx',
    '.xrrrrrrx.',
    '..xrrrrx..',
    '...xxxx...'
  ],
  mek: [
    '...xxxx...',
    '..xddddx..',
    '.xddddddx.',
    'xdddyydddx',
    'xddddddddx',
    '.xddddddx.',
    '..xddddx..',
    '...xxxx...'
  ],
  boss: [
    '..xx..xx..',
    '.xggggggx.',
    'xgggyygggx',
    'xggggggggx',
    '.xggggggx.',
    '..xggggx..',
    '...xxxx...',
    '..xx..xx..'
  ]
};

function PixelCharacter({ pet }: { pet: Exclude<OrkPet, 'buggy'> }) {
  const bits = pixelBits[pet];
  const colors: Record<string, string> = {
    x: '#172018',
    g: palette[pet].body,
    r: palette[pet].body,
    d: palette[pet].shade,
    y: '#e6c738'
  };
  return (
    <svg
      className="ork-art ork-art--pixel"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
    >
      <g transform="translate(3 4) scale(1.25)">
        {bits.flatMap((row, y) =>
          [...row].map((char, x) =>
            char === '.' ? null : (
              <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill={colors[char]} />
            )
          )
        )}
      </g>
      {pet === 'grot' && <path fill="#e6c738" d="M3 5 0 0l5 3Zm10-2 4-3-2 6Z" />}
      {pet === 'squig' && <path fill="#fff4b0" d="M6 12h2v3H6Zm3 0h2v3H9Z" />}
      {pet === 'mek' && (
        <>
          <path fill="#e57e2e" d="M0 12h4v2H0Zm12-3h4v2h-4Z" />
          <path fill="#b6c0ae" d="M5 1h6v2H5Z" />
        </>
      )}
      {pet === 'boss' && <path fill="#e3b42e" d="M3 5 1 0l5 4 2-5 2 5 5-4-3 6Z" />}
    </svg>
  );
}

function PolyCharacter({ pet }: { pet: Exclude<OrkPet, 'buggy'> }) {
  const c = palette[pet];
  return (
    <svg className="ork-art ork-art--poly" viewBox="0 0 120 128" aria-hidden="true">
      <path
        fill={c.shade}
        stroke="#152018"
        strokeWidth="3"
        d="M20 112 27 48 45 22 77 18 99 45 101 112 78 124 41 122Z"
      />
      <path
        fill={c.body}
        stroke="#152018"
        strokeWidth="3"
        d="m28 50 18-28 31-4 21 27-17 41-36 0Z"
      />
      {pet === 'grot' && (
        <path
          fill="#e9c63d"
          stroke="#152018"
          strokeWidth="3"
          d="M40 38 9 11l15 39ZM80 32l31-28-16 44Z"
        />
      )}
      {pet === 'boss' && (
        <path
          fill="#d14a31"
          stroke="#152018"
          strokeWidth="3"
          d="m27 45 15-36 18 28L77 5l12 34 22-25-9 37q-38 17-75-6Z"
        />
      )}
      {pet === 'mek' && (
        <>
          <path
            fill="#b7c1b2"
            stroke="#152018"
            strokeWidth="3"
            d="M22 55 5 72l17 12 16-21ZM98 54l18 12-14 18-18-18Z"
          />
          <circle fill="#e14a2d" stroke="#152018" strokeWidth="2" cx="60" cy="101" r="9" />
          <path stroke="#e57e2e" strokeWidth="4" d="M26 82 10 101m84-22 17 18" />
        </>
      )}
      {pet === 'squig' && (
        <path
          fill="#fff4b0"
          stroke="#152018"
          strokeWidth="2"
          d="M43 68h8v16h-8Zm11 0h8v16h-8Zm11 0h8v16h-8Z"
        />
      )}
      <path fill="#e9c63d" d="M45 26 55 55 28 50ZM77 18 70 56 98 45ZM48 79 70 57 86 84 68 95Z" />
      <Eyes x={60} y={52} />
      <path fill="#d0a92d" d="M47 68h27l-8 20H53Z" />
      <path fill={c.accent} d="M39 91h42l11 29H29Z" />
    </svg>
  );
}

export function OrkArt({ pet, style }: { pet: OrkPet; style: OrkStyle }) {
  if (pet === 'buggy')
    return style === 'pixel' ? <BuggyPixel /> : style === 'poly' ? <BuggyPoly /> : <BuggyClassic />;
  if (style === 'pixel') return <PixelCharacter pet={pet} />;
  if (style === 'poly') return <PolyCharacter pet={pet} />;
  return <CharacterClassic pet={pet} />;
}
