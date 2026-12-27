import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { findNyanVariant, PuppyParade, type NyanFlightPlan } from './PuppyParade';

type Transit = {
  onfinish: (() => void) | null;
  cancel: ReturnType<typeof vi.fn>;
  updatePlaybackRate: ReturnType<typeof vi.fn>;
};

const plan: NyanFlightPlan = {
  variants: ['nyan-cat', 'lime', 'moon'].map(findNyanVariant),
  every: 1,
  chance: 100,
  jitter: 0,
  batch: 2,
  limit: 3
};

let transits: Transit[];
let motion: EventTarget & { matches: boolean };
const animateProperty = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'animate');

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.75);
  transits = [];
  motion = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => motion);
  Object.defineProperty(HTMLElement.prototype, 'animate', {
    configurable: true,
    value: () => {
      const transit = { onfinish: null, cancel: vi.fn(), updatePlaybackRate: vi.fn() };
      transits.push(transit);
      return transit;
    }
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  if (animateProperty) Object.defineProperty(HTMLElement.prototype, 'animate', animateProperty);
  else Reflect.deleteProperty(HTMLElement.prototype, 'animate');
});

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms));
}

const cats = () => screen.queryAllByRole('button', { name: /^Pet / });

function parade(flightPlan: NyanFlightPlan = plan, onNyanCrossing = vi.fn(), onPet = vi.fn()) {
  return (
    <StrictMode>
      <PuppyParade
        style="pixel"
        nyan={plan.variants[0]}
        interval={0}
        puppies={false}
        onPet={onPet}
        onNyanCrossing={onNyanCrossing}
        flightPlan={flightPlan}
      />
    </StrictMode>
  );
}

it('assigns distinct lanes, caps concurrent flights, and reports one aggregate crossing', () => {
  const crossing = vi.fn();
  const pet = vi.fn();
  render(parade(plan, crossing, pet));
  advance(449);
  expect(cats()).toHaveLength(0);
  advance(1);
  expect(cats()).toHaveLength(2);
  expect(new Set(cats().map((cat) => cat.getAttribute('data-nyan-variant'))).size).toBe(2);
  advance(1000);
  expect(cats()).toHaveLength(3);
  expect(new Set(cats().map((cat) => cat.style.top)).size).toBe(3);
  advance(1000);
  expect(cats()).toHaveLength(3);
  expect(crossing.mock.calls).toEqual([[true]]);

  fireEvent.click(cats()[0]);
  expect(pet).toHaveBeenCalledOnce();
  expect(cats()[0]).toHaveAttribute('data-speed', '1.85');
  expect(cats()[1]).toHaveAttribute('data-speed', '1');
  const playingTransits = transits.filter(({ onfinish }) => onfinish);
  act(() => playingTransits[0].onfinish?.());
  expect(cats()).toHaveLength(2);
  expect(crossing.mock.calls).toEqual([[true]]);
  act(() => playingTransits.slice(1).forEach(({ onfinish }) => onfinish?.()));
  expect(cats()).toHaveLength(0);
  expect(crossing.mock.calls).toEqual([[true], [false]]);
});

it('rolls probability and shifts the interval by the configured jitter', () => {
  const { rerender } = render(parade({ ...plan, chance: 25 }));
  advance(450);
  expect(cats()).toHaveLength(0);

  rerender(parade({ ...plan, chance: 100, jitter: 50, batch: 1 }));
  advance(450);
  expect(cats()).toHaveLength(1);
  const firstLane = cats()[0].style.top;
  act(() => transits.find(({ onfinish }) => onfinish)?.onfinish?.());
  advance(1249);
  expect(cats()).toHaveLength(0);
  advance(1);
  expect(cats()).toHaveLength(1);
  expect(cats()[0].style.top).not.toBe(firstLane);
});

it('blocks flights under a modal or reduced motion and stops crossing when disabled', () => {
  const dialog = document.createElement('dialog');
  dialog.open = true;
  document.body.append(dialog);
  const crossing = vi.fn();
  const { rerender } = render(parade(plan, crossing));
  advance(450);
  expect(cats()).toHaveLength(0);
  dialog.remove();
  advance(700);
  expect(cats()).toHaveLength(2);

  act(() => {
    motion.matches = true;
    motion.dispatchEvent(new Event('change'));
  });
  advance(2000);
  expect(cats()).toHaveLength(0);
  expect(crossing).toHaveBeenLastCalledWith(false);

  act(() => {
    motion.matches = false;
    motion.dispatchEvent(new Event('change'));
  });
  advance(450);
  expect(cats()).toHaveLength(2);
  rerender(parade({ ...plan, every: 0 }, crossing));
  expect(cats()).toHaveLength(0);
  expect(crossing).toHaveBeenLastCalledWith(false);
});
