import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PuppyNet } from './PuppyNet';

const personal = vi.hoisted(() => ({ values: {} as Record<string, string> }));
vi.mock('./Provider', () => ({
  useConfiguration: () => ({ personal, profileId: 'puppy-test' })
}));
vi.mock('./puppy-sound', () => ({
  puppyLevel: () => 0,
  puppySound: vi.fn(),
  stopPuppySound: vi.fn()
}));

beforeEach(() => {
  vi.useFakeTimers();
  personal.values = {
    puppyCompanion: 'pupgoblin',
    puppyInterval: '0',
    puppyCorners: 'false',
    puppyTransitions: 'false',
    puppyBursts: 'false',
    puppyTalk: 'false'
  };
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const button = (name: RegExp) => screen.getByRole('button', { name });
const counter = () => button(/^Pet the puppy\./);
const buddy = () => button(/^Pet Puppygirl goblin/);
const speech = () => document.querySelector('.puppy-companion__speech')?.textContent;
const popup = () => document.querySelector('.puppynet-pet');

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

it('counts every pat and gives only the chosen control its message', () => {
  render(<PuppyNet />);
  expect(counter()).toHaveTextContent('0000');
  fireEvent.click(buddy(), { detail: 1 });
  expect(counter()).toHaveTextContent('0001');
  expect(speech()).toBeTruthy();
  expect(popup()).toBeNull();

  fireEvent.click(counter());
  expect(counter()).toHaveTextContent('0002');
  expect(popup()).toHaveTextContent(/\S/);
  expect(speech()).toBeFalsy();

  fireEvent.click(buddy(), { detail: 1 });
  expect(counter()).toHaveTextContent('0003');
  expect(popup()).toBeNull();
  expect(speech()).toBeTruthy();
  advance(5000);
  expect(speech()).toBeFalsy();

  fireEvent.click(counter());
  expect(popup()).toHaveTextContent(/\S/);
  advance(5000);
  expect(popup()).toBeNull();
});

it('counts a passing cat without opening a puppy message', () => {
  personal.values.puppyInterval = '15';
  const { container } = render(<PuppyNet />);
  const runner = container.querySelector('.puppy-runner')!;
  Object.assign(runner, {
    animate: () => ({ cancel: vi.fn(), updatePlaybackRate: vi.fn() })
  });
  advance(1000);
  fireEvent.click(counter());
  expect(popup()).toHaveTextContent(/\S/);
  fireEvent.click(button(/^Pet the trans cat/));
  expect(counter()).toHaveTextContent('0002');
  expect(popup()).toBeNull();
  expect(speech()).toBeFalsy();
});

it('ignores the click after a drag but still accepts keyboard activation', () => {
  render(<PuppyNet />);
  const hit = buddy();
  Object.assign(hit, { setPointerCapture: vi.fn() });
  fireEvent.pointerDown(hit, { pointerId: 1, clientX: 200, clientY: 200 });
  fireEvent.pointerMove(hit, { pointerId: 1, clientX: 255, clientY: 225 });
  fireEvent.pointerUp(hit, { pointerId: 1, clientX: 255, clientY: 225 });
  fireEvent.click(hit, { detail: 1 });
  expect(counter()).toHaveTextContent('0000');
  expect(speech()).toBeFalsy();
  expect(popup()).toBeNull();

  // jsdom does not synthesize the native button click for Enter or Space.
  act(() => hit.focus());
  fireEvent.click(hit, { detail: 0 });
  expect(counter()).toHaveTextContent('0001');
  expect(speech()).toBeTruthy();
  expect(popup()).toBeNull();
});

function sampleMotion(companion: HTMLElement) {
  const actions = new Set<string>();
  const positions = new Set<string>();
  for (let i = 0; i < 120; i++) {
    actions.add(companion.dataset.action ?? '');
    positions.add(companion.style.translate || companion.style.transform);
    advance(500);
  }
  return { actions, positions };
}

it('lets the default 8-bit buddy change actions and travel, and honors pause and resume', () => {
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockReturnValue(750);
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(550);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(90);
  const { container } = render(<PuppyNet />);
  expect(buddy().querySelector('.puppy-companion__art--pixel')).toBeInTheDocument();
  const companion = container.querySelector<HTMLElement>('.puppy-companion')!;
  fireEvent.click(button(/Pause puppy animations/));
  const paused = sampleMotion(companion);
  expect(paused.actions.size).toBe(1);
  expect(paused.positions.size).toBe(1);

  fireEvent.click(button(/Resume puppy animations/));
  const moving = sampleMotion(companion);
  expect(moving.actions.size).toBeGreaterThan(9);
  expect(moving.positions.size).toBeGreaterThan(6);
});

it('keeps an explicitly selected 8-bit buddy still with reduced motion', () => {
  personal.values.puppyStyle = 'pixel';
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn()
  }));
  const { container } = render(<PuppyNet />);
  const companion = container.querySelector<HTMLElement>('.puppy-companion')!;
  expect(buddy().querySelector('.puppy-companion__art--pixel')).toBeInTheDocument();
  const still = sampleMotion(companion);
  expect(still.actions.size).toBe(1);
  expect(still.positions.size).toBe(1);
  fireEvent.click(buddy());
  expect(speech()).toBeTruthy();
  expect(popup()).toBeNull();
});
