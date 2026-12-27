import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type ReactNode
} from 'react';
import './neon-actor.css';

type Point = { x: number; y: number };

type ActorProps = {
  profileId: string;
  assetId: string;
  label: string;
  className: string;
  children: ReactNode;
};

const directions: Record<string, Point> = {
  ArrowLeft: { x: -24, y: 0 },
  ArrowRight: { x: 24, y: 0 },
  ArrowUp: { x: 0, y: -24 },
  ArrowDown: { x: 0, y: 24 }
};

function readPlacement(storageKey: string): Point | null {
  try {
    const point = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)
      && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1) {
      return { x: point.x, y: point.y };
    }
  } catch {
    // Moving artwork still works without persistent browser storage.
  }
  return null;
}

function savePlacement(storageKey: string, point: Point | null) {
  try {
    if (point) localStorage.setItem(storageKey, JSON.stringify(point));
    else localStorage.removeItem(storageKey);
  } catch {
    // Keep the current placement for this visit.
  }
}

function centerOf(actor: HTMLElement): Point {
  const rect = actor.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function scenePoint(actor: HTMLElement, center: Point): Point | null {
  const scene = actor.parentElement?.getBoundingClientRect();
  if (!scene?.width || !scene.height) return null;
  return {
    x: Math.min(1, Math.max(0, (center.x - scene.left) / scene.width)),
    y: Math.min(1, Math.max(0, (center.y - scene.top) / scene.height))
  };
}

function NeonActor({
  className, label, children, storageKey
}: Pick<ActorProps, 'className' | 'label' | 'children'> & { storageKey: string }) {
  const actor = useRef<HTMLButtonElement>(null);
  const [placement, setPlacement] = useState(() => readPlacement(storageKey));
  const [keyboardAnchor, setKeyboardAnchor] = useState<Point | null>(null);
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ pointerId: number; origin: Point; center: Point; point?: Point } | null>(null);

  useLayoutEffect(() => {
    const element = actor.current!;
    const measure = () => {
      element.style.setProperty('--neon-edge-x', `${element.offsetWidth / 2 + 12}px`);
      element.style.setProperty('--neon-edge-y', `${element.offsetHeight / 2 + 12}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const down = (event: PointerEvent<HTMLButtonElement>) => {
    if (drag.current || event.button !== 0) return;
    const element = event.currentTarget;
    drag.current = {
      pointerId: event.pointerId,
      origin: { x: event.clientX, y: event.clientY },
      center: centerOf(element)
    };
    event.preventDefault();
    element.focus({ preventScroll: true });
    element.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  const move = (event: PointerEvent<HTMLButtonElement>) => {
    const active = drag.current;
    if (active?.pointerId !== event.pointerId) return;
    const dx = event.clientX - active.origin.x;
    const dy = event.clientY - active.origin.y;
    if (!active.point && Math.abs(dx) + Math.abs(dy) < 4) return;
    const point = scenePoint(event.currentTarget, { x: active.center.x + dx, y: active.center.y + dy });
    if (!point) return;
    active.point = point;
    setPlacement(point);
  };

  const end = (event: PointerEvent<HTMLButtonElement>) => {
    const active = drag.current;
    if (active?.pointerId !== event.pointerId) return;
    drag.current = null;
    setDragging(false);
    if (active.point) savePlacement(storageKey, active.point);
  };

  const anchor = placement ?? keyboardAnchor;
  const style = anchor && {
    '--neon-point-x': `${anchor.x * 100}%`,
    '--neon-point-y': `${anchor.y * 100}%`
  } as CSSProperties;

  return (
    <button
      ref={actor}
      type="button"
      className={`neon-scene__actor ${className}`}
      aria-label={`Move ${label}`}
      aria-description="Use the arrow keys to move. Press Home to reset."
      data-anchored={!!anchor}
      data-placed={!!placement}
      data-dragging={dragging}
      style={style ?? undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
      onFocus={(event) => {
        if (!placement && !drag.current && event.currentTarget.matches(':focus-visible')) {
          setKeyboardAnchor(scenePoint(event.currentTarget, centerOf(event.currentTarget)));
        }
      }}
      onBlur={() => setKeyboardAnchor(null)}
      onKeyDown={(event) => {
        if (event.key === 'Home') {
          event.preventDefault();
          setPlacement(null);
          setKeyboardAnchor(null);
          savePlacement(storageKey, null);
          return;
        }
        const direction = directions[event.key];
        if (!direction) return;
        event.preventDefault();
        const center = centerOf(event.currentTarget);
        const point = scenePoint(event.currentTarget, { x: center.x + direction.x, y: center.y + direction.y });
        if (point) {
          setPlacement(point);
          savePlacement(storageKey, point);
        }
      }}
    >
      <span className="neon-scene__actor-visual" aria-hidden="true">{children}</span>
    </button>
  );
}

export function DraggableNeonActor({ profileId, assetId, ...props }: ActorProps) {
  const storageKey = `depot:nyan-actor:${profileId}:${props.className}:${assetId}`;
  return <NeonActor key={storageKey} storageKey={storageKey} {...props} />;
}
