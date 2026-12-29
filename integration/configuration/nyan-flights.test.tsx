import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import banners from './messages/banners.json';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { findNyanVariant, PuppyParade, type NyanFlightPlan } from './PuppyParade';

const plan: NyanFlightPlan = {
  variants: ['nyan-cat', 'lime', 'moon'].map(findNyanVariant),
  every: 1,
  chance: 100,
  jitter: 0,
  batch: 2,
  limit: 3,
  bannerChance: 100,
  mean: 118,
  sd: 0
};

let motion: EventTarget & { matches: boolean };

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.75);

  motion = Object.assign(new EventTarget(), { matches: false });
  vi.stubGlobal('matchMedia', () => motion);
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return this.classList.contains('puppy-parade') ? new DOMRect(0, 42, 1000, 760) : new DOMRect(0, 42, 118, 54);
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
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
  const { rerender } = render(parade(plan, crossing, pet));
  advance(449);
  expect(cats()).toHaveLength(0);
  advance(1);
  expect(cats()).toHaveLength(2);
  expect(new Set(cats().map((cat) => cat.getAttribute('data-nyan-variant'))).size).toBe(2);
  advance(1000);
  expect(cats()).toHaveLength(3);
  expect(new Set(cats().map((cat) => cat.dataset.lane)).size).toBe(3);
  advance(1000);
  expect(cats()).toHaveLength(3);
  expect(crossing.mock.calls).toEqual([[true]]);

  fireEvent.click(cats()[0]);
  expect(pet).toHaveBeenCalledOnce();
  expect(cats()[0]).toHaveAttribute('data-speed', '1.85');
  expect(cats()[1]).toHaveAttribute('data-speed', '1');
  expect(cats().map((cat) => cat.dataset.flight)).toEqual(['banner', 'banner', 'roamer']);
  expect(cats()[2].querySelector('span')).toBeNull();
  expect(cats()[2].style.getPropertyValue('--cat-width')).toContain('118px');
  const first = cats()[0];
  advance(3200);
  expect(first).not.toBeInTheDocument();
  expect(crossing.mock.calls).toEqual([[true]]);
  rerender(parade({ ...plan, every: 0 }, crossing, pet));
  expect(cats()).toHaveLength(0);
  expect(crossing.mock.calls).toEqual([[true], [false]]);
});

it('gives each launched banner its own message and restores it after cycling speeds', () => {
  const { rerender } = render(parade());
  advance(450);
  const [first, second] = cats();
  const caption = first.querySelector('span')!.textContent;
  expect(banners).toContain(caption);
  expect(banners).toContain(second.textContent);
  expect(second.textContent).not.toBe(caption);
  rerender(parade());
  expect(first).toHaveTextContent(caption!);
  fireEvent.click(first);
  expect(first).toHaveTextContent('ZOOMIES! ×1.85');
  fireEvent.click(first);
  expect(first).toHaveTextContent('eepy mode ×0.55');
  fireEvent.click(first);
  expect(first).toHaveTextContent(caption!);
});

it('rolls probability and shifts the interval by the configured jitter', () => {
  const { rerender } = render(parade({ ...plan, chance: 25 }));
  advance(450);
  expect(cats()).toHaveLength(0);

  rerender(parade({ ...plan, chance: 100, jitter: 50, batch: 1 }));
  advance(450);
  expect(cats()).toHaveLength(1);
  const firstLane = cats()[0].dataset.lane;
  advance(1249);
  expect(cats()).toHaveLength(1);
  advance(1);
  expect(cats()).toHaveLength(2);
  expect(cats()[1].dataset.lane).not.toBe(firstLane);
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

it('starts vertical pixel flights fully beyond the edge after rotating their trails', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.1);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(118);
  vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(54);
  render(parade({ ...plan, bannerChance: 0, batch: 1 }));
  advance(450);
  const cat = cats()[0];
  const [, dy] = cat.style.translate.split(' ');
  expect(parseFloat(dy) + 27).toBeCloseTo(760 + 59);
});
