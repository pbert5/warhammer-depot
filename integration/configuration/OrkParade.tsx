import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { OrkArt } from './OrkArt';
import './ork-parade.css';

export type OrkStyle = 'classic' | 'pixel' | 'poly';
export type OrkPet = 'none' | 'grot' | 'squig' | 'mek' | 'boss';
type ArtPet = Exclude<OrkPet, 'none'>;

const speeds = [1, 1.8, 0.55];
const raceCaptions = [
  'WAAAGH! MOVE YER FEET!',
  'RED WUNZ GO FASTA!',
  'DA SCRAPMOBILE HAS ESCAPED!',
  'NO BRAKES, NO PLAN, MOAR DAKKA!',
  'OI! WATCH THE PAINT!',
  'GROT-POWERED AND PROUD!'
];
const grotCaptions = [
  'WAAAGH! DA GROT SEZ HI!',
  'OI, DAT BUTTON LOOKS LOOTABLE',
  'STOMP STOMP STOMP!',
  'DA BOSS IS WATCHIN’'
];
const corners = ['top left', 'top right', 'bottom left', 'bottom right'];
const pick = <T,>(items: readonly T[]) => items[Math.floor(Math.random() * items.length)];

function Runner({
  style,
  interval,
  onRace
}: {
  style: OrkStyle;
  interval: number;
  onRace: () => void;
}) {
  const runner = useRef<HTMLButtonElement>(null);
  const animation = useRef<Animation | null>(null);
  const [trip, setTrip] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [visible, setVisible] = useState(false);
  const [caption, setCaption] = useState(raceCaptions[0]);
  useEffect(() => {
    const button = runner.current;
    if (!button) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    let timer: number;
    let reverse = false;
    const reset = () => {
      window.clearTimeout(timer);
      animation.current?.cancel();
      animation.current = null;
      setVisible(false);
      setTrip(0);
      reverse = false;
      if (!reduce.matches && !document.hidden && interval > 0)
        timer = window.setTimeout(cross, 450);
    };
    const cross = () => {
      if (document.querySelector('dialog[open],[aria-modal="true"]')) {
        timer = window.setTimeout(cross, 700);
        return;
      }
      const started = performance.now();
      setTrip((value) => value + 1);
      setVisible(true);
      setSpeed(0);
      setCaption(pick(raceCaptions));
      const frames = [
        { transform: 'translateX(-110%)' },
        { transform: 'translateX(calc(100vw + 24px))' }
      ];
      if (reverse) frames.reverse();
      reverse = !reverse;
      const transit = button.animate(frames, { duration: 6500, fill: 'both' });
      animation.current = transit;
      transit.onfinish = () => {
        animation.current = null;
        transit.cancel();
        setVisible(false);
        timer = window.setTimeout(
          cross,
          Math.max(700, interval * 1000 - (performance.now() - started))
        );
      };
    };
    reset();
    reduce.addEventListener('change', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      window.clearTimeout(timer);
      animation.current?.cancel();
      reduce.removeEventListener('change', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, [interval]);
  const boost = () => {
    const next = (speed + 1) % speeds.length;
    setSpeed(next);
    animation.current?.updatePlaybackRate(speeds[next]);
    onRace();
  };
  return (
    <button
      type="button"
      ref={runner}
      hidden={!visible}
      className={`ork-racer ${trip % 2 ? 'from-left' : 'return-trip'}`}
      onClick={boost}
      aria-label={`Boost da buggy. Speed ${speeds[speed]}×`}
      data-speed={speeds[speed]}
    >
      <OrkArt pet="buggy" style={style} />
      <span>{speed === 1 ? 'RED WUNZ! ×1.8' : speed === 2 ? 'SLOWA, YA GIT ×0.55' : caption}</span>
    </button>
  );
}

function SurpriseGrot() {
  const [spot, setSpot] = useState(() => pick(corners));
  const [caption, setCaption] = useState(() => pick(grotCaptions));
  return (
    <div
      aria-hidden="true"
      className={`ork-grot-peek ${spot}`}
      onAnimationIteration={(event) => {
        if (event.animationName === 'ork-grot-peek') {
          setSpot(pick(corners));
          setCaption(pick(grotCaptions));
        }
      }}
    >
      <OrkArt pet="grot" style="classic" />
      <span>{caption}</span>
    </div>
  );
}

function Companion({
  pet,
  style,
  paused,
  onPet
}: {
  pet: ArtPet;
  style: OrkStyle;
  paused: boolean;
  onPet: () => void;
}) {
  const [message, setMessage] = useState('');
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const drag = useRef({ active: false, moved: false, x: 0, y: 0 });
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 2200);
    return () => window.clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    const reset = () => setPosition({ x: 0, y: 0 });
    window.addEventListener('resize', reset);
    return () => window.removeEventListener('resize', reset);
  }, []);
  const down = (event: ReactPointerEvent<HTMLButtonElement>) => {
    drag.current = { active: true, moved: false, x: event.clientX, y: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!drag.current.active) return;
    const dx = event.clientX - drag.current.x,
      dy = event.clientY - drag.current.y;
    if (Math.abs(dx) + Math.abs(dy) > 5) drag.current.moved = true;
    if (drag.current.moved) {
      const rect = event.currentTarget.getBoundingClientRect();
      const proposedLeft = rect.left + dx;
      const proposedRight = rect.right + dx;
      const proposedTop = rect.top + dy;
      const proposedBottom = rect.bottom + dy;
      const correctionX = Math.max(-proposedLeft, Math.min(innerWidth - proposedRight, 0));
      const correctionY = Math.max(42 - proposedTop, Math.min(innerHeight - proposedBottom, 0));
      setPosition((current) => ({
        x: current.x + dx + correctionX,
        y: current.y + dy + correctionY
      }));
    }
    drag.current.x = event.clientX;
    drag.current.y = event.clientY;
  };
  const up = () => {
    drag.current.active = false;
  };
  return (
    <div
      className={`ork-companion ${paused ? 'ork-companion--paused' : ''}`}
      style={{ transform: `translate(${position.x}px, ${position.y}px)` }}
    >
      <div className="ork-companion__speech" aria-live="polite">
        {message}
      </div>
      <button
        type="button"
        className="ork-companion__hit"
        aria-label={`Pet ${pet}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onClick={(event) => {
          if (event.detail !== 0 && drag.current.moved) return;
          drag.current.moved = false;
          setMessage(pick(grotCaptions));
          onPet();
        }}
      >
        <OrkArt pet={pet} style={style} />
      </button>
    </div>
  );
}

export function OrkParade({
  style,
  pet,
  interval,
  corners: showCorners,
  paused,
  onRace,
  onPet
}: {
  style: OrkStyle;
  pet: OrkPet;
  interval: number;
  corners: boolean;
  paused: boolean;
  onRace: () => void;
  onPet: () => void;
}) {
  return (
    <div className="ork-parade" data-ork-parade-style={style}>
      {!paused && interval > 0 && <Runner style={style} interval={interval} onRace={onRace} />}
      {showCorners && !paused && <SurpriseGrot />}
      {pet !== 'none' && <Companion pet={pet} style={style} paused={paused} onPet={onPet} />}
    </div>
  );
}
