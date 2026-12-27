import { useEffect, useLayoutEffect, useRef, useState } from 'react';

// Each outing tells a short story. Play them all before repeating one.
const outings = [
  ['wave', 'trot', 'squint', 'sniff', 'dig', 'surprise', 'hop'],
  ['bow', 'zoom', 'spin', 'zoom', 'pant'],
  ['stretch', 'trot', 'sniff', 'sneeze', 'shake'],
  ['beg', 'hop', 'dance', 'wiggle', 'love'],
  ['trot', 'stretch', 'nap', 'wake', 'shake'],
  ['sniff', 'hop', 'sniff', 'hop', 'dig', 'zoom'],
  ['surprise', 'zoom', 'bow', 'hop', 'pant', 'wave'],
  ['wiggle', 'prance', 'dance', 'spin', 'bow'],
  ['scratch', 'shiver', 'shake', 'prance', 'peek'],
  ['squint', 'prance', 'howl', 'wiggle', 'kiss'],
  ['trot', 'sniff', 'roll', 'scratch', 'zoom'],
  ['peek', 'bow', 'roll', 'prance', 'hop', 'pant']
] as const;

const pats = [
  ['love', 'awruff! right behind the ears ♡'],
  ['peek', 'where did i go? …boo!'],
  ['wiggle', 'tail speed +10!'],
  ['kiss', 'a little smooch for u ♡'],
  ['beg', 'one more? pretty please?'],
  ['dance', 'happy paws! happy paws!'],
  ['hop', 'boing! caught a heart!'],
  ['pant', 'blep. that’s puppy for thanks!'],
  ['spin', 'a twirl for my favourite human!'],
  ['howl', 'awoooo! sing it with me!'],
  ['scratch', 'you found the good spot!'],
  ['wave', 'high paw!'],
  ['bow', 'ready for fetch, captain!'],
  ['shake', 'fluff reset complete!'],
  ['love', 'tiny fangs, enormous affection!'],
  ['surprise', 'a critical pat!']
] as const;

type Action = (typeof outings)[number][number] | 'idle' | 'held' | 'land';
const durations: Partial<Record<Action, number>> = {
  nap: 5800,
  dance: 2200,
  spin: 700,
  sneeze: 800,
  dig: 1650,
  wake: 950,
  scratch: 2100,
  peek: 1250,
  howl: 1350,
  roll: 1250,
  shiver: 720,
  squint: 1150,
  kiss: 1100
};
type Point = { x: number; y: number };
const origin = { x: 0, y: 0 };
const clip = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

// Offsets from the CSS dock keep the safe area and mobile navigation clear.
// Reserve space above the highest draggable spot for two lines of dialogue.
function bounds(node: HTMLElement) {
  const width = document.documentElement.clientWidth || innerWidth;
  return {
    left: 8 - node.offsetLeft,
    right: width - node.offsetLeft - node.offsetWidth - 8,
    top: Math.min(0, 126 - node.offsetTop)
  };
}

export function useBuddyMotion(pixel: boolean, paused: boolean, patNumber: number) {
  const buddy = useRef<HTMLDivElement>(null);
  const position = useRef(origin);
  const home = useRef<Point | null>(null);
  const itinerary = useRef({ story: 0, step: 0, remaining: outings.map((_, i) => i).slice(1) });
  const [action, setAction] = useState<Action>('idle');
  const [hover, setHover] = useState(false);
  const [focused, setFocused] = useState(false);
  const [held, setHeld] = useState(false);
  const [dropped, setDropped] = useState(false);
  const [still, setStill] = useState(false);

  // Keep travel on the wrapper. The sprite and hit area don't need to re-render each frame.
  function place(x: number, y: number) {
    const node = buddy.current!;
    position.current = { x, y };
    const center = node.offsetLeft + x + node.offsetWidth / 2;
    node.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
    node.style.setProperty('--buddy-center', center + 'px');
  }

  function moveBy(dx: number, dy: number) {
    const { left, right, top } = bounds(buddy.current!);
    place(clip(position.current.x + dx, left, right), clip(position.current.y + dy, top, 0));
    home.current = position.current;
  }

  useLayoutEffect(() => {
    const reset = () => {
      home.current = null;
      place(0, 0);
    };
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setStill(reduce.matches || document.hidden);
    reset();
    update();
    window.addEventListener('resize', reset);
    reduce.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.removeEventListener('resize', reset);
      reduce.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, [pixel]);

  // Picking a new buddy while the modal is open temporarily hides its layout.
  useLayoutEffect(() => {
    if (patNumber) place(position.current.x, position.current.y);
  }, [patNumber]);

  const stopped = paused || still;
  const waiting = hover || focused;
  useEffect(() => {
    if (!pixel || stopped || held || patNumber) return;
    let timer: number;
    let greeting = 0;
    const trip = itinerary.current;

    function next() {
      if (document.querySelector('dialog[open], [aria-modal="true"]')) {
        timer = window.setTimeout(next, 800);
        return;
      }
      if (waiting) {
        const poses = ['beg', 'peek', 'wave', 'wiggle', 'kiss', 'bow', 'pant'] as const;
        setAction(poses[greeting++ % poses.length]);
        timer = window.setTimeout(next, 1800);
        return;
      }
      const pose = outings[trip.story][trip.step++];
      if (!pose) {
        const { remaining } = trip;
        if (!remaining.length) remaining.push(...outings.map((_, i) => i));
        let index = Math.floor(Math.random() * remaining.length);
        if (remaining[index] === trip.story) index = (index + 1) % remaining.length;
        trip.story = remaining.splice(index, 1)[0];
        trip.step = 0;
        setAction('idle');
        timer = window.setTimeout(next, 900 + Math.random() * 1200);
        return;
      }
      setAction(pose);
      if (pose === 'trot' || pose === 'zoom' || pose === 'hop' || pose === 'prance') {
        travel(pose);
      } else {
        timer = window.setTimeout(next, durations[pose] ?? 1250);
      }
    }

    function travel(gait: 'hop' | 'zoom' | 'trot' | 'prance') {
      const node = buddy.current!;
      const start = position.current;
      const anchor = home.current;
      const { left, right, top } = bounds(node);
      const min = anchor ? Math.max(left, anchor.x - 128) : left;
      const max = anchor ? Math.min(right, anchor.x + 128) : right;
      const direction = start.x > (min + max) / 2 ? -1 : 1;
      const range = { hop: 75, trot: 240, prance: 180, zoom: 640 }[gait];
      const dx =
        clip(start.x + direction * range * (0.65 + Math.random() * 0.5), min, max) - start.x;
      const dy = Math.max(top, (anchor?.y ?? 0) - Math.round(Math.random() * 48)) - start.y;
      const frames =
        gait === 'hop' ? 9 : Math.max(8, Math.round(Math.abs(dx) / (gait === 'zoom' ? 25 : 10)));
      node.dataset.facing = direction > 0 ? 'right' : 'left';
      let frame = 0;
      function tick() {
        if (document.querySelector('dialog[open], [aria-modal="true"]')) {
          timer = window.setTimeout(next, 800);
          return;
        }
        const t = ++frame / frames;
        const lift = gait === 'hop' ? 32 : gait === 'zoom' ? 15 : 0;
        const skip = gait === 'prance' ? 11 * Math.abs(Math.sin(2 * Math.PI * t)) : 0;
        place(
          Math.round(start.x + dx * t),
          Math.round(Math.max(top, start.y + dy * t - skip - lift * 4 * t * (1 - t)))
        );
        timer = window.setTimeout(frame === frames ? next : tick, 80);
      }
      timer = window.setTimeout(tick, 80);
    }

    setAction(dropped ? 'land' : waiting ? 'surprise' : 'idle');
    timer = window.setTimeout(
      () => {
        if (dropped) {
          setDropped(false);
          return;
        }
        next();
      },
      dropped ? 700 : waiting ? 600 : 850
    );
    // A resize cancels an in-flight destination computed for the old viewport.
    const restart = () => {
      clearTimeout(timer);
      setAction('idle');
      timer = window.setTimeout(next, 900);
    };
    window.addEventListener('resize', restart);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', restart);
    };
  }, [pixel, stopped, waiting, held, dropped, patNumber]);

  const reaction = patNumber ? pats[(patNumber - 1) % pats.length] : undefined;
  return {
    buddy,
    moveBy,
    setHover,
    setFocused,
    setHeld,
    setDropped,
    stopped,
    message: reaction?.[1],
    pose: !pixel || stopped ? 'idle' : held ? 'held' : (reaction?.[0] ?? action)
  };
}
