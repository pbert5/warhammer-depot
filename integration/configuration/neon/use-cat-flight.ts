import { useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { joinFlights } from './flight-loop';
import { clamp, flightPath, release, stepFlight, trailAngle, type FlightKind, type Point } from './flight-motion';

type FlightOptions = {
  kind: FlightKind;
  moving: boolean;
  repeat?: boolean;
  trail?: 'horizontal' | 'vertical';
  reverse?: boolean;
  lane?: number;
  speed?: number;
  storageKey?: string;
  onExit?: () => void;
  onPet?: () => void;
};

const nudges: Record<string, Point> = {
  ArrowLeft: { x: -24, y: 0 }, ArrowRight: { x: 24, y: 0 },
  ArrowUp: { x: 0, y: -24 }, ArrowDown: { x: 0, y: 24 }
};

function readPlacement(key: string): Point | undefined {
  try {
    const point = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (Number.isFinite(point?.x) && Number.isFinite(point?.y)
      && point.x >= 0 && point.x <= 1 && point.y >= 0 && point.y <= 1) return point;
  } catch {
    // Local storage may be unavailable.
  }
}

function remember(key: string, point?: Point) {
  try {
    if (point) localStorage.setItem(key, JSON.stringify(point));
    else localStorage.removeItem(key);
  } catch {
    // Keep this visit's placement in memory.
  }
}

type Sample = Point & { time: number };
type Grab = { id: number; origin: Point; start: Point; samples: Sample[]; moved: boolean };

function sample(event: PointerEvent): Sample {
  return { x: event.clientX, y: event.clientY, time: event.timeStamp };
}

export function useCatFlight(options: FlightOptions) {
  const actor = useRef<HTMLButtonElement>(null);
  const latest = useRef(options);
  const suppressClick = useRef(false);
  const { kind, moving, repeat, reverse, lane, storageKey, trail } = options;
  const [arrival, setArrival] = useState<'initial' | 'waiting' | 'edge'>('initial');
  const pathRef = useRef<ReturnType<typeof flightPath> | null>(null);
  useLayoutEffect(() => { latest.current = options; });

  useLayoutEffect(() => {
    if (arrival === 'waiting') {
      if (!moving) {
        setArrival('initial');
        return;
      }
      const timer = window.setTimeout(() => setArrival('edge'), 1200 + Math.random() * 1600);
      return () => clearTimeout(timer);
    }

    const button = actor.current!;
    // Rotate the live hit target with the sprite. A banner has a separate, upright caption.
    const sprite = kind === 'banner' ? button.querySelector('img') : button;
    const scene = button.parentElement!;
    let content = document.getElementById('app-content');
    let bounds = scene.getBoundingClientRect();
    let origin = { x: 0, y: 0 };
    let stage = { width: 0, height: 0, halfWidth: 0, halfHeight: 0 };
    let halfWidth = 0;
    let halfHeight = 0;
    let exited = false;
    let loop: ReturnType<typeof joinFlights> | undefined;
    let radius = 0;
    let offsetX = 0;
    const arm = { x: 0, y: 0 };
    let extension = 0;
    let drag: Grab | undefined;
    let keyboard = false;
    let cursor: Point | undefined;
    let control: Point | undefined;
    let nextCheck = 0;
    let lastScroll = content?.scrollTop ?? 0;
    let placed = !moving && storageKey ? readPlacement(storageKey) : undefined;

    function alignBody(angle: number) {
      const axis = extension < 0 ? angle + Math.PI / 2 : angle;
      arm.x = Math.abs(extension) * Math.cos(axis);
      arm.y = Math.abs(extension) * Math.sin(axis);
    }

    function measure() {
      bounds = scene.getBoundingClientRect();
      const rect = button.getBoundingClientRect();
      const scale = Number.parseFloat(getComputedStyle(button).scale) || 1;
      halfWidth = (button.offsetWidth || rect.width) * scale / 2;
      halfHeight = (button.offsetHeight || rect.height) * scale / 2;
      // The caption is draggable but only the art makes physical contact.
      const banner = sprite && sprite !== button ? sprite : null;
      offsetX = banner ? (banner.offsetLeft + (banner.offsetWidth - button.offsetWidth) / 2) * scale : 0;
      const width = banner?.offsetWidth ? banner.offsetWidth * scale : halfWidth * 2;
      const height = banner?.offsetHeight ? banner.offsetHeight * scale : halfHeight * 2;
      radius = Math.max(12, Math.min(width, height) * 0.48);
      extension = (width - height) * 0.37;
      alignBody(Number.parseFloat(sprite?.style.rotate ?? '') || 0);
      origin = { x: button.offsetLeft + button.offsetWidth / 2, y: button.offsetTop + button.offsetHeight / 2 };
      stage = {
        width: bounds.width, height: bounds.height,
        halfWidth: rect.width / 2, halfHeight: rect.height / 2
      };
    }
    measure();
    const launch = () => flightPath(stage, kind, repeat && arrival === 'initial' ? origin : undefined, reverse, lane);
    let path = pathRef.current ?? launch();

    function paint() {
      const x = path.x - origin.x;
      const y = path.y + path.scroll - origin.y;
      button.style.translate = `${x}px ${y}px`;
      const dizzy = moving && !drag && !keyboard && path.dizzy > 0;
      if (dizzy !== (button.dataset.dizzy === 'true')) {
        if (dizzy) button.dataset.dizzy = 'true';
        else delete button.dataset.dizzy;
      }
      // Keep the last facing through near-vertical turns and while held.
      if (moving && !drag && Math.abs(path.vx) > 4) {
        const facing = path.vx < 0 ? 'left' : 'right';
        if (button.dataset.facing !== facing) button.dataset.facing = facing;
      }
      if (trail && sprite && moving && !drag && Math.hypot(path.vx, path.vy) > 4) {
        const radians = trailAngle(path.vx, path.vy, button.dataset.facing === 'left', trail === 'vertical');
        sprite.style.rotate = `${radians}rad`;
        alignBody(radians);
        if (sprite === button) {
          // Project the rotated rectangle without forcing a layout read every frame.
          const c = Math.abs(Math.cos(radians));
          const s = Math.abs(Math.sin(radians));
          stage.halfWidth = halfWidth * c + halfHeight * s;
          stage.halfHeight = halfHeight * c + halfWidth * s;
        }
      }
    }

    function position(center: Point, seconds?: number) {
      const mx = Math.min(stage.halfWidth, stage.width / 2);
      const my = Math.min(stage.halfHeight, stage.height / 2);
      const to = { x: clamp(center.x, mx, stage.width - mx), y: clamp(center.y, my, stage.height - my) };
      if (loop && seconds !== undefined) {
        loop.move(to, seconds);
      } else {
        path.x = to.x;
        path.y = to.y;
        path.scroll = 0;
      }
      paint();
    }

    function resize() {
      const old = stage;
      measure();
      if (!stage.width || !stage.height) return;
      if (placed) {
        position({ x: placed.x * stage.width, y: placed.y * stage.height });
      } else if (!old.width || !old.height) {
        path = launch();
      } else if (!drag) {
        path.x *= stage.width / old.width;
        path.y *= stage.height / old.height;
      }
      paint();
    }

    function save() {
      if (moving || !stage.width || !stage.height) return;
      placed = { x: path.x / stage.width, y: path.y / stage.height };
      button.dataset.placed = 'true';
      if (storageKey) remember(storageKey, placed);
    }

    // Probe just ahead occasionally instead of measuring every control on every frame.
    function lookAhead() {
      const x = bounds.left + path.x + path.vx * 0.6;
      const y = bounds.top + path.y + path.scroll + path.vy * 0.6;
      const hit = document.elementFromPoint?.(x, y)?.closest('button, a, input, select, textarea, [role=button]');
      if (!hit || hit.closest('.puppynet')) return;
      const rect = hit.getBoundingClientRect();
      return { x: rect.left + rect.width / 2 - bounds.left, y: rect.top + rect.height / 2 - bounds.top };
    }

    const rate = () => path.escaping || path.dizzy > 0 ? 1 : latest.current.speed ?? 1;

    function advance(now: number, dt: number) {
      if (!stage.width || !stage.height) return false;
      if (kind === 'roamer' && now > nextCheck) {
        control = lookAhead();
        nextCheck = now + 200;
      }
      if (!stepFlight(path, stage, dt * rate(), cursor, control)) return false;
      exited = true;
      if (repeat) setArrival('waiting');
      latest.current.onExit?.();
      return true;
    }

    // The router can replace the main scroller while the overlay stays mounted.
    function scroll(event: Event) {
      if (!(event.target instanceof HTMLElement) || event.target.id !== 'app-content') return;
      if (event.target !== content) {
        content = event.target;
        lastScroll = 0;
      }
      const delta = lastScroll - content.scrollTop;
      lastScroll = content.scrollTop;
      if (drag || keyboard) return;
      const panel = content.getBoundingClientRect();
      const x = bounds.left + path.x;
      const y = bounds.top + path.y + path.scroll;
      if (x >= panel.left && x <= panel.right && y >= panel.top && y <= panel.bottom) {
        const limit = Math.min(320, stage.height * 0.45);
        path.scroll = clamp(path.scroll + delta * 0.7, -limit, limit);
      }
    }

    function track(event: PointerEvent) {
      cursor = event.pointerType === 'mouse' && !event.buttons
        ? { x: event.clientX - bounds.left, y: event.clientY - bounds.top } : undefined;
    }
    function leave() { cursor = undefined; }

    function down(event: PointerEvent) {
      if (drag || event.button !== 0) return;
      event.preventDefault();
      measure();
      const rect = button.getBoundingClientRect();
      const start = { x: rect.left + rect.width / 2 - bounds.left, y: rect.top + rect.height / 2 - bounds.top };
      drag = { id: event.pointerId, origin: sample(event), start, samples: [sample(event)], moved: false };
      keyboard = false;
      suppressClick.current = false;
      button.setPointerCapture(event.pointerId);
      // Pointer capture handles the drag. Release any earlier keyboard focus.
      button.blur();
      button.dataset.dragging = 'true';
      delete button.dataset.dizzy;
    }

    function move(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.origin.x;
      const dy = event.clientY - drag.origin.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      drag.moved = true;
      const samples = drag.samples;
      const seconds = (event.timeStamp - samples[samples.length - 1].time) / 1000;
      samples.push(sample(event));
      while (samples.length > 2 && samples[0].time < event.timeStamp - 90) samples.shift();
      position({ x: drag.start.x + dx, y: drag.start.y + dy }, seconds);
    }

    function end(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.id) return;
      const { moved, samples } = drag;
      drag = undefined;
      button.dataset.dragging = 'false';
      suppressClick.current = moved;
      if (!moved) return;
      if (!moving) return save();
      const first = samples[0];
      const last = samples[samples.length - 1];
      const fresh = event.type === 'pointerup' && event.timeStamp - last.time < 90;
      const dt = Math.max(16, event.timeStamp - first.time) / 1000;
      release(path, fresh
        ? { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt }
        : { x: 0, y: 0 });
    }

    function focus() {
      if (!drag && button.matches(':focus-visible')) {
        keyboard = true;
        position({ x: path.x, y: path.y + path.scroll });
      }
    }
    function blur() { keyboard = false; }
    function keyDown(event: KeyboardEvent) {
      if (drag) return;
      if (event.key === 'Home') {
        event.preventDefault();
        if (storageKey) remember(storageKey);
        placed = undefined;
        button.dataset.placed = 'false';
        path = flightPath(stage, kind, repeat ? origin : undefined, reverse, lane);
        keyboard = false;
        paint();
        return;
      }
      const direction = nudges[event.key];
      if (!direction) return;
      event.preventDefault();
      const rect = button.getBoundingClientRect();
      keyboard = true;
      position({
        x: rect.left + rect.width / 2 - bounds.left + direction.x,
        y: rect.top + rect.height / 2 - bounds.top + direction.y
      });
      save();
    }

    button.dataset.placed = String(Boolean(placed));
    button.dataset.dragging = 'false';
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(scene);
    observer.observe(button);
    button.addEventListener('pointerdown', down);
    button.addEventListener('pointermove', move);
    button.addEventListener('pointerup', end);
    button.addEventListener('pointercancel', end);
    button.addEventListener('lostpointercapture', end);
    button.addEventListener('focus', focus);
    button.addEventListener('blur', blur);
    button.addEventListener('keydown', keyDown);
    if (moving) {
      loop = joinFlights(button.closest('.puppynet') ?? scene, {
        arm,
        get path() { return path; },
        get stage() { return stage; },
        get radius() { return radius; },
        get offsetX() { return offsetX; },
        get held() { return Boolean(drag || keyboard); },
        get rate() { return rate(); },
        advance, paint
      });
      document.addEventListener('scroll', scroll, true);
      if (kind === 'roamer') {
        document.addEventListener('pointermove', track);
        document.addEventListener('pointerleave', leave);
      }
    }
    return () => {
      pathRef.current = exited ? null : path;
      loop?.leave();
      observer.disconnect();
      document.removeEventListener('scroll', scroll, true);
      document.removeEventListener('pointermove', track);
      document.removeEventListener('pointerleave', leave);
      button.removeEventListener('pointerdown', down);
      button.removeEventListener('pointermove', move);
      button.removeEventListener('pointerup', end);
      button.removeEventListener('pointercancel', end);
      button.removeEventListener('lostpointercapture', end);
      button.removeEventListener('focus', focus);
      button.removeEventListener('blur', blur);
      button.removeEventListener('keydown', keyDown);
    };
  }, [kind, moving, repeat, reverse, lane, storageKey, trail, arrival]);

  if (arrival === 'waiting') return null;
  return {
    ref: actor,
    onClick(event: MouseEvent) {
      event.stopPropagation();
      if (event.detail && suppressClick.current) return;
      options.onPet?.();
    }
  };
}
