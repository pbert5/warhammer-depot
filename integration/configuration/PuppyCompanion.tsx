import { isTap } from './sprite-tap';
import { useRef, type PointerEvent as ReactPointerEvent } from 'react';
import './puppy-companion.css';
import { useBuddyMotion } from './puppy-behavior';
import { BuddyEffects } from './BuddyEffects';
import { PixelBuddy } from './PixelBuddy';
export const petNames = {
  goblin: 'Trans goblin',
  pupgoblin: 'Puppygirl goblin',
  snotling: 'Puppy snotling',
  mage: 'Goblin mage',
  none: 'No pet'
};

export type CompanionPet = 'goblin' | 'pupgoblin' | 'snotling' | 'mage';
export type CompanionStyle = 'classic' | 'pixel' | 'poly';

type ArtProps = { pet: CompanionPet; style: CompanionStyle };

const palettes: Record<CompanionPet, { body: string; shade: string; ear: string; accent: string }> =
  {
    goblin: { body: '#9aca62', shade: '#4c7138', ear: '#f2a5b9', accent: '#ffcf5c' },
    pupgoblin: { body: '#f5a9d0', shade: '#bc5d9c', ear: '#7ccdf0', accent: '#fff5ff' },
    snotling: { body: '#b9da55', shade: '#718c31', ear: '#e5a6a7', accent: '#73d6ef' },
    mage: { body: '#9a7bd0', shade: '#5c448e', ear: '#f0aac4', accent: '#ffd76c' }
  };

/** A self-contained, crisp little goblin illustration used in the picker and companion. */
export function PetArt({ pet, style }: ArtProps) {
  const colors = palettes[pet];
  if (style === 'pixel') return <PixelBuddy pet={pet} />;
  const poly = style === 'poly';
  return (
    <svg
      className={`puppy-companion__art puppy-companion__art--${style}`}
      viewBox="0 0 160 128"
      aria-hidden="true"
    >
      <ellipse cx="80" cy="117" rx="49" ry="8" fill="rgb(43 22 49 / .2)" />
      <path
        className="puppy-companion__cape"
        d="M42 92Q80 74 118 92l-8 22H50Z"
        fill={colors.accent}
      />
      <path
        className="puppy-companion__ear"
        d="M54 38 13 14q-8-5-6 6l14 48q3 11 14 4l25-19Z"
        fill={colors.ear}
      />
      <path
        className="puppy-companion__ear"
        d="m106 38 41-24q8-5 6 6l-14 48q-3 11-14 4l-25-19Z"
        fill={colors.ear}
      />
      <path d="m27 28 29 17-23 12Z" fill={colors.shade} opacity=".6" />
      <path d="m133 28-29 17 23 12Z" fill={colors.shade} opacity=".6" />
      <path
        className="puppy-companion__head"
        d={
          poly
            ? 'M36 52 52 29 80 18 109 29 125 55 119 94 98 113 66 116 41 94Z'
            : 'M38 56Q40 22 80 20t42 36v37q-8 24-42 24t-42-24Z'
        }
        fill={colors.body}
      />
      <path d="M48 81q32 22 64 0v21q-32 17-64 0Z" fill={colors.shade} opacity=".5" />
      {poly && (
        <g>
          <path fill="#fffb" d="M38 52 79 20 54 53ZM80 20 108 30 89 45Z" />
          <path fill="#fff5" d="M54 53 79 20 90 45 79 79Z" />
          <path
            fill={colors.shade}
            d="M38 53 57 56 42 92ZM79 78 91 46 123 54 101 59ZM118 92 123 55 105 83Z"
          />
          <path fill="#fff8" d="M42 92 80 77 62 106ZM80 78 103 83 106 99Z" />
        </g>
      )}
      {(pet === 'pupgoblin' || pet === 'snotling') && (
        <g stroke="#482040" strokeWidth="3">
          <path
            fill={pet === 'snotling' ? '#bf764a' : colors.shade}
            d="M62 27Q44 1 33 20Q12 67 36 68Q46 65 62 27ZM98 27Q116 1 127 20Q148 67 124 68Q114 65 98 27Z"
          />
          <path fill="#46243d" d="M73 77Q80 72 87 77Q80 86 73 77Z" />
          <path fill="#ff718e" d="M75 91v5q5 14 10 0v-5Z" />
        </g>
      )}
      <path className="puppy-companion__brow" d="m51 59 17-5m24 5 17-5" />
      <circle cx="61" cy="69" r="6" fill="#fff" />
      <circle cx="99" cy="69" r="6" fill="#fff" />
      <circle cx="62" cy="70" r="2.5" fill="#251a2d" />
      <circle cx="98" cy="70" r="2.5" fill="#251a2d" />
      <path className="puppy-companion__fang" d="m64 86 6 13 5-12m16 0 5 12 6-13" fill="#fff5dc" />
      <path className="puppy-companion__mouth" d="M67 87q13 12 26 0" />
      <circle cx="48" cy="82" r="5" fill={colors.ear} opacity=".7" />
      <circle cx="112" cy="82" r="5" fill={colors.ear} opacity=".7" />
      <g transform="translate(52 103)">
        {['#5bcff2', '#f5a9b8', 'white', '#f5a9b8', '#5bcff2'].map((fill, i) => (
          <rect key={i} x="0" y={i * 3} fill={fill} width="56" height="3.1" />
        ))}
        <path
          d="M28 8C19-1 12 11 28 21C44 11 37-1 28 8Z"
          fill="#ffe46a"
          stroke="#482040"
          strokeWidth="2"
        />
      </g>
      {pet === 'mage' && (
        <path
          className="puppy-companion__hat"
          d="M45 40 80 2l35 38q-35-12-70 0Z"
          fill={colors.accent}
        />
      )}
      {pet === 'snotling' && <circle cx="89" cy="85" r="5" fill="#54df93" />}
    </svg>
  );
}

export function PuppyCompanion({
  pet,
  style,
  onPet,
  patNumber,
  message,
  paused
}: {
  pet: CompanionPet;
  style: CompanionStyle;
  onPet: () => void;
  patNumber: number;
  message?: string;
  paused: boolean;
}) {
  const motion = useBuddyMotion(style === 'pixel', paused, patNumber);
  const drag = useRef({ id: -1, moved: false, time: 0, x: 0, y: 0 });
  const suppressClick = useRef(false);
  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (drag.current.id !== -1 || event.button !== 0) return;
    // Native mouse dragging cancels our captured pointer after the first move.
    event.preventDefault();
    event.currentTarget.focus({ preventScroll: true });
    drag.current = { id: event.pointerId, moved: false, time: event.timeStamp, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
    motion.setHeld(true);
  };
  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (drag.current.id !== event.pointerId) return;
    const dx = event.clientX - drag.current.x;
    const dy = event.clientY - drag.current.y;
    if (Math.hypot(dx, dy) >= 4) drag.current.moved = true;
    if (!drag.current.moved) return;
    motion.moveBy(dx, dy);
    drag.current.x = event.clientX;
    drag.current.y = event.clientY;
  };
  const up = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (drag.current.id !== event.pointerId) return;
    suppressClick.current = !isTap(event, drag.current, drag.current.moved);
    drag.current.id = -1;
    motion.setHeld(false);
    motion.setDropped(drag.current.moved);
  };
  const petCompanion = (event: React.MouseEvent) => {
    if (event.detail && suppressClick.current) return;
    onPet();
  };

  return (
    <div
      ref={motion.buddy}
      className={'puppy-companion' + (motion.stopped ? ' puppy-companion--paused' : '')}
      data-action={motion.pose}
      data-style={style}
    >
      <div className="puppy-companion__speech" aria-live="polite">
        {message}
      </div>
      {style === 'pixel' && !motion.stopped && (
        <BuddyEffects key={motion.pose + patNumber} pose={motion.pose} />
      )}
      <button
        type="button"
        className="puppy-companion__hit"
        aria-label={`Pet ${petNames[pet]}`}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') motion.setHover(true);
        }}
        onPointerLeave={() => motion.setHover(false)}
        onFocus={(event) => motion.setFocused(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => motion.setFocused(false)}
        onKeyDown={(event) => {
          const arrows: Record<string, [number, number]> = {
            ArrowLeft: [-24, 0],
            ArrowRight: [24, 0],
            ArrowUp: [0, -24],
            ArrowDown: [0, 24]
          };
          if (!arrows[event.key]) return;
          event.preventDefault();
          motion.setFocused(true);
          motion.moveBy(...arrows[event.key]);
        }}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
        onClick={petCompanion}
      >
        <PetArt pet={pet} style={style} />
      </button>
    </div>
  );
}
