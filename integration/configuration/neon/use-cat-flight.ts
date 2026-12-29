import { isTap, type SpriteTap } from '../sprite-tap';
import { createContext, useContext, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import { flightCircle, flightMass, flightShape, orientCenter, orientShape, type FlightShape } from './flight-shape';
import { joinFlights } from './flight-loop';
import { FlightSound } from './use-flight-sound';
import { wheelInterval, type Gesture } from './flight-sound';
import { spriteVoice } from './sprite-voices';
import { clamp, flightPath, openBorders, release, scrollFlight, splitAtWall, stepFlight, trailAngle, type FlightKind, type FlightPath, type Point, type WallContact } from './flight-motion';

export const FlightSettings = createContext({
  scrollScale: 0.5, damping: 1, response: 1, limitBoost: false, ...openBorders
});

export type FragmentFlight = {
  path: FlightPath;
  action?: object;
  src: string;
  assetId?: string;
  artKind: 'cat' | 'prop' | 'balloon';
  trail?: 'horizontal' | 'vertical';
  sourceWidth: number;
  sourceHeight: number;
  width: number;
  height: number;
  scale: number;
};

export const SplitFlight = createContext<{
  available: () => boolean;
  spawn: (fragment: FragmentFlight) => boolean;
}>({ available: () => false, spawn: () => false });

type FlightOptions = {
  fragment?: FragmentFlight;
  kind: FlightKind;
  assetId?: string;
  moving: boolean;
  repeat?: boolean;
  queueReturn?: (enter: () => void) => (() => void) | undefined;
  trail?: 'horizontal' | 'vertical';
  reverse?: boolean;
  lane?: number;
  speed?: number;
  storageKey?: string;
  onExit?: () => void;
  onPet?: SpriteTap;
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
type Grab = { id: number; origin: Sample; start: Point; samples: Sample[]; moved: boolean; merged?: boolean };

function sample(event: PointerEvent): Sample {
  return { x: event.clientX, y: event.clientY, time: event.timeStamp };
}

export function useCatFlight(options: FlightOptions) {
  const actor = useRef<HTMLButtonElement>(null);
  const splits = useContext(SplitFlight);
  const settings = useContext(FlightSettings);
  const sound = useContext(FlightSound);
  const petSound = useRef<(() => void) | null>(null);
  const latest = useRef({ ...options, settings });
  const suppressClick = useRef(false);
  const { fragment, kind, moving, repeat, queueReturn, reverse, lane, storageKey, trail, assetId } = options;
  const [arrival, setArrival] = useState<'initial' | 'waiting' | 'edge'>('initial');
  const pathRef = useRef<ReturnType<typeof flightPath> | null>(null);
  const actionRef = useRef<object | null>(null);
  useLayoutEffect(() => { latest.current = { ...options, settings }; });

  useLayoutEffect(() => {
    if (arrival === 'waiting') {
      if (queueReturn) return moving ? queueReturn(() => setArrival('edge')) : undefined;
      // Decorative props rotate independently of cat launches.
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
    let stage = { offsetX: 0, offsetY: 0, radius: 0, width: 0, height: 0, halfWidth: 0, halfHeight: 0 };
    let halfWidth = 0;
    let halfHeight = 0;
    let exited = false;
    let loop: ReturnType<typeof joinFlights> | undefined;
    const image = button.querySelector('img');
    const artKind = fragment?.artKind ?? (button.classList.contains('neon-scene__balloon') ? 'balloon'
      : kind === 'prop' ? 'prop' : 'cat');
    let mass = 1;
    let shape: FlightShape | undefined;
    let artWidth = 0;
    let artHeight = 0;
    let local = { x: 0, y: 0, radius: 1 };
    let bannerOffset = 0;
    let offsetX = 0;
    let offsetY = 0;
    let angle = 0;
    let advanced = false;
    let drag: Grab | undefined;
    let keyboard = false;
    let cursor: Point | undefined;
    let control: Point | undefined;
    let nextCheck = 0;
    let lastScroll = content?.scrollTop ?? 0;
    let placed = !moving && storageKey ? readPlacement(storageKey) : undefined;

    function measure() {
      bounds = scene.getBoundingClientRect();
      const rect = button.getBoundingClientRect();
      const scale = Number.parseFloat(getComputedStyle(button).scale) || 1;
      halfWidth = (button.offsetWidth || rect.width) * scale / 2;
      halfHeight = (button.offsetHeight || rect.height) * scale / 2;
      // The caption is draggable but only the art makes physical contact.
      const banner = sprite && sprite !== button ? sprite : null;
      bannerOffset = banner ? (banner.offsetLeft + (banner.offsetWidth - button.offsetWidth) / 2) * scale : 0;
      const width = banner?.offsetWidth ? banner.offsetWidth * scale : halfWidth * 2;
      const height = banner?.offsetHeight ? banner.offsetHeight * scale : halfHeight * 2;
      artWidth = width;
      artHeight = height;
      local = flightCircle(artKind, assetId ?? '', Number(image?.getAttribute('width')),
        Number(image?.getAttribute('height')), width, height);
      shape = flightShape(image, artKind, assetId ?? '', width, height);
      orientShape(shape, angle, button.dataset.facing === 'left');
      mass = flightMass(image, width, height, local.radius);
      origin = { x: button.offsetLeft + button.offsetWidth / 2, y: button.offsetTop + button.offsetHeight / 2 };
      stage = {
        offsetX, offsetY, radius: local.radius,
        width: bounds.width, height: bounds.height,
        halfWidth: rect.width / 2, halfHeight: rect.height / 2
      };
    }
    if (fragment && !pathRef.current) button.style.scale = String(fragment.scale);
    measure();
    function launch() {
      const start = repeat && arrival === 'initial' ? origin : undefined;
      const flight = flightPath(stage, kind, start, reverse, lane, latest.current.settings.response);
      // Edge arrivals rotate before their first paint. A tall or long trail
      // can otherwise appear halfway inside the viewport on that frame.
      if (!start && trail && kind !== 'banner') {
        const edge = trail === 'horizontal' ? halfWidth : halfHeight;
        if (flight.vertical) flight.y = flight.sign > 0 ? -edge : stage.height + edge;
        else flight.x = flight.sign > 0 ? -edge : stage.width + edge;
      }
      return flight;
    }
    let path = pathRef.current ?? fragment?.path ?? launch();
    // Preserve a live flight through route/rerender cleanup, while every new
    // arrival gets a fresh identity. Split fragments explicitly inherit theirs.
    let action = (pathRef.current ? actionRef.current : null) ?? fragment?.action ?? {};
    actionRef.current = action;
    function startAction() {
      action = {};
      actionRef.current = action;
    }
    // Fragment seeds use body coordinates until the first paint orients the art.
    advanced = Boolean(fragment && !pathRef.current);

    const pan = () => clamp(2 * (path.x + offsetX) / Math.max(1, stage.width) - 1, -1, 1);
    function gesture(kind: Gesture) {
      // A cue can arrive from a click or key event before ResizeObserver has
      // delivered its update. Read the current painted size at the event.
      if (kind === 'pet' && sound) measure();
      sound?.({
        kind, radius: local.radius, pan: pan(), heat: path.heat,
        speed: Math.hypot(path.vx, path.vy), vx: path.vx, assetId, action
      });
    }
    petSound.current = () => {
      startAction();
      gesture('pet');
    };

    function wall(contact: WallContact) {
      sound?.({ kind: 'wall', ...contact, radius: local.radius, pan: pan(), assetId, action });
    }

    function rebound(axis: 'x' | 'y', split: boolean) {
      // A successful split already has two planned headings. Don't aim the
      // unsplit center at a third path between them.
      const parts = split && image && splitAtWall(path, stage, axis);
      if (!parts || !image) return loop?.rebound();
      const scale = Number.parseFloat(getComputedStyle(button).scale) || 1;
      if (!splits.spawn({
        path: parts.twin, action, src: image.currentSrc || image.src, assetId, artKind, trail,
        sourceWidth: Number(image.getAttribute('width')) || image.naturalWidth,
        sourceHeight: Number(image.getAttribute('height')) || image.naturalHeight,
        width: artWidth / scale, height: artHeight / scale, scale: scale * Math.SQRT1_2
      })) return loop?.rebound();
      Object.assign(path, parts.first);
      button.style.scale = String(scale * Math.SQRT1_2);
      measure();
      gesture('split');
    }

    function paint() {
      const hot = Boolean(moving && path.hotFrom);
      if (hot !== button.hasAttribute('data-hot')) button.toggleAttribute('data-hot', hot);
      const heat = hot ? String(Math.round(path.heat * 100)) : undefined;
      if (button.dataset.heat !== heat) {
        if (heat) button.dataset.heat = heat;
        else delete button.dataset.heat;
        button.style.setProperty('--cat-heat', String(path.heat));
      }
      const dizzy = moving && !drag && !keyboard && path.dizzy > 0;
      if (dizzy !== (button.dataset.dizzy === 'true')) {
        if (dizzy) button.dataset.dizzy = 'true';
        else delete button.dataset.dizzy;
      }
      const vx = path.vx - path.assistX;
      const vy = path.vy - path.assistY;
      // Keep the last facing through near-vertical turns and while held.
      if (moving && !drag && !path.impact && Math.abs(vx) > 4) {
        const facing = vx < 0 ? 'left' : 'right';
        if (button.dataset.facing !== facing) button.dataset.facing = facing;
      }
      if (trail && sprite && moving && !drag && !path.impact && Math.hypot(vx, vy) > 4) {
        const radians = trailAngle(vx, vy, button.dataset.facing === 'left', trail === 'vertical');
        sprite.style.rotate = `${radians}rad`;
        angle = radians;
        if (sprite === button) {
          // Project the rotated rectangle without forcing a layout read every frame.
          const c = Math.abs(Math.cos(radians));
          const s = Math.abs(Math.sin(radians));
          stage.halfWidth = halfWidth * c + halfHeight * s;
          stage.halfHeight = halfHeight * c + halfWidth * s;
        }
      }
      orientShape(shape, angle, button.dataset.facing === 'left');
      const center = orientCenter(local, angle, button.dataset.facing === 'left');
      // Turn about the body, so a long tail swinging around after a bounce
      // cannot teleport the cat into another one.
      if (advanced && path.entered && !drag && !keyboard) {
        path.x += offsetX - (center.x + bannerOffset);
        path.y += offsetY - center.y;
      }
      advanced = false;
      offsetX = center.x + bannerOffset;
      offsetY = center.y;
      stage.offsetX = offsetX;
      stage.offsetY = offsetY;
      button.style.translate = `${path.x - origin.x}px ${path.y - origin.y}px`;
      const hit = path.impact;
      if (sprite && moving && !drag && !keyboard && hit) {
        // Squash along the impact normal, independent of the sprite's pitch.
        const axis = hit.angle - angle;
        const amount = hit.squash * Math.sin(Math.PI * hit.elapsed / hit.duration);
        sprite.style.transform = `rotate(${axis}rad) scale(${1 - amount}, ${1 + amount * 0.6}) rotate(${-axis}rad)`;
      } else if (sprite?.style.transform) {
        sprite.style.removeProperty('transform');
      }
    }

    function position(center: Point, seconds?: number) {
      const mx = Math.min(stage.halfWidth, stage.width / 2);
      const my = Math.min(stage.halfHeight, stage.height / 2);
      const to = { x: clamp(center.x, mx, stage.width - mx), y: clamp(center.y, my, stage.height - my) };
      if (loop && seconds !== undefined) {
        syncSettings();
        loop.move(to, seconds);
      } else {
        path.x = to.x;
        path.y = to.y;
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
      const y = bounds.top + path.y + path.vy * 0.6;
      const hit = document.elementFromPoint?.(x, y)?.closest('button, a, input, select, textarea, [role=button]');
      if (!hit || hit.closest('.puppynet')) return;
      const rect = hit.getBoundingClientRect();
      return { x: rect.left + rect.width / 2 - bounds.left, y: rect.top + rect.height / 2 - bounds.top };
    }

    const rate = () => path.yeet || path.settle || path.immunity || path.dizzy ? 1 : latest.current.speed ?? 1;
    const bike = sound && assetId && spriteVoice(assetId) === 'biker';
    let nextClick = 0;

    function advance(now: number, dt: number) {
      if (!stage.width || !stage.height) return false;
      if (kind === 'roamer' && now > nextCheck) {
        control = lookAhead();
        nextCheck = now + 200;
      }
      syncSettings();
      advanced = true;
      const scale = rate();
      const leaving = stepFlight(path, stage, dt * scale, cursor, control, dt, rebound, sound && wall);
      if (bike && !leaving && path.entered && !path.impact && now >= nextClick) {
        const speed = Math.hypot(path.vx, path.vy) * scale;
        const interval = wheelInterval(speed);
        if (Number.isFinite(interval)) {
          sound({ kind: 'wheel', speed, assetId, action, heat: path.heat, radius: local.radius, pan: pan() });
          nextClick = now + interval;
        }
      }
      return leaving;
    }

    function exit() {
      exited = true;
      if (repeat) setArrival('waiting');
      latest.current.onExit?.();
    }

    function merge(scaleBy: number) {
      if (drag) {
        // A fresh flick starts at the collision. Don't count the approach twice.
        drag.merged = true;
        drag.samples = drag.samples.slice(-1);
      }
      const scale = Number.parseFloat(getComputedStyle(button).scale) || 1;
      button.style.scale = String(scale * scaleBy);
      // Re-anchor the larger sprite and update its mass and outline before
      // the next collision in this frame, even if its facing changed.
      measure();
      advanced = true;
      paint();
      // The merge changes the painted size and blended heat. Use the same
      // gesture path as split so pitch, gain and pan follow the survivor.
      gesture('merge');
    }

    function syncSettings() {
      const rules = latest.current.settings;
      if (rules.borders !== path.rules.borders) {
        path.hotFrom = null;
        path.heat = 0;
        path.retainHeat = false;
        path.borderAge = null;
      }
      path.rules = rules;
      path.damping = rules.damping;
      path.response = rules.response;
      path.limitBoost = rules.limitBoost;
    }

    // The router can replace the main scroller while the overlay stays mounted.
    function scroll(event: Event) {
      if (!(event.target instanceof HTMLElement) || event.target.id !== 'app-content') return;
      if (event.target !== content) {
        content = event.target;
        // A restored offset belongs to the new route, not to this gesture.
        lastScroll = content.scrollTop;
        return;
      }
      const delta = lastScroll - content.scrollTop;
      lastScroll = content.scrollTop;
      if (drag || keyboard) return;
      const panel = content.getBoundingClientRect();
      const x = bounds.left + path.x + offsetX;
      const y = bounds.top + path.y + offsetY;
      if (x >= panel.left && x <= panel.right && y >= panel.top && y <= panel.bottom) {
        scrollFlight(path, delta, latest.current.settings.scrollScale);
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
      startAction();
      // A grab can precede the first frame after launch or Home. Held cats
      // skip advance(), so apply the border rules before an incoming catch.
      syncSettings();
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
      sprite?.style.removeProperty('transform');
    }

    function move(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.origin.x;
      const dy = event.clientY - drag.origin.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      if (!drag.moved) gesture('grab');
      drag.moved = true;
      const samples = drag.samples;
      const seconds = (event.timeStamp - samples[samples.length - 1].time) / 1000;
      samples.push(sample(event));
      while (samples.length > 2 && samples[0].time < event.timeStamp - 90) samples.shift();
      position({ x: drag.start.x + dx, y: drag.start.y + dy }, seconds);
    }

    function end(event: PointerEvent) {
      if (!drag || event.pointerId !== drag.id) return;
      const { moved, merged, samples, origin } = drag;
      drag = undefined;
      button.dataset.dragging = 'false';
      suppressClick.current = merged || !isTap(event, origin, moved);
      if (!moved) return;
      if (!moving) {
        if (event.type === 'pointerup') gesture('drop');
        return save();
      }
      const first = samples[0];
      const last = samples[samples.length - 1];
      const fresh = event.type === 'pointerup' && event.timeStamp - last.time < 90;
      // Releasing at contact lets the combined momentum carry the cat.
      if (merged && fresh && samples.length === 1) return;
      const dt = Math.max(16, event.timeStamp - first.time) / 1000;
      syncSettings();
      release(path, fresh
        ? { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt }
        : { x: 0, y: 0 }, merged);
      if (event.type === 'pointerup') gesture(path.yeet ? 'throw' : 'drop');
    }

    function focus() {
      if (!drag && button.matches(':focus-visible')) {
        keyboard = true;
        position({ x: path.x, y: path.y });
      }
    }
    function blur() { keyboard = false; }
    function keyDown(event: KeyboardEvent) {
      if (drag) return;
      if (event.key === 'Home') {
        event.preventDefault();
        startAction();
        if (storageKey) remember(storageKey);
        placed = undefined;
        button.dataset.placed = 'false';
        path = flightPath(stage, kind, repeat ? origin : undefined, reverse, lane, latest.current.settings.response);
        keyboard = false;
        paint();
        return;
      }
      const direction = nudges[event.key];
      if (!direction) return;
      event.preventDefault();
      if (!event.repeat) {
        startAction();
        gesture('grab');
      }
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
    image?.addEventListener('load', measure);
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
        get catSprite() { return keyboard || artKind === 'prop' ? undefined : assetId; },
        assetId,
        get action() { return action; },
        onContact: sound && (contact => sound({ kind: 'bump', ...contact })),
        get path() { return path; },
        get stage() { return stage; },
        get shape() { return shape; },
        get mass() { return mass; },
        get radius() { return local.radius; },
        get offsetY() { return offsetY; },
        get offsetX() { return offsetX; },
        get held() { return Boolean(drag || keyboard); },
        get canSplit() { return Boolean(image) && splits.available(); },
        get rate() { return rate(); },
        advance, exit, merge, paint
      });
      document.addEventListener('scroll', scroll, true);
      if (kind === 'roamer') {
        document.addEventListener('pointermove', track);
        document.addEventListener('pointerleave', leave);
      }
    }
    return () => {
      petSound.current = null;
      pathRef.current = exited ? null : path;
      loop?.leave();
      observer.disconnect();
      image?.removeEventListener('load', measure);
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
  }, [splits, sound, fragment, kind, moving, repeat, queueReturn, reverse, lane, storageKey, trail, assetId, arrival]);

  if (arrival === 'waiting') return null;
  return {
    ref: actor,
    onClick(event: MouseEvent<HTMLButtonElement>) {
      event.stopPropagation();
      if (event.detail && suppressClick.current) return;
      petSound.current?.();
      options.onPet?.(event.currentTarget, assetId);
    }
  };
}
