import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { PuppyNet } from './PuppyNet';
import pats from './messages/pats.json';
import { CatArt, findNyanVariant } from './PuppyParade';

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
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} });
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

async function tapPet(target: Element, detail = 1) {
  await act(async () => {
    fireEvent.click(target, { detail });
    await vi.dynamicImportSettled();
  });
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms);
  });
}

it('counts every pat and gives only the chosen control its message', async () => {
  render(<PuppyNet />);
  expect(counter()).toHaveTextContent('0000');
  await tapPet(buddy());
  expect(counter()).toHaveTextContent('0001');
  const first = speech();
  expect(first).toBeTruthy();
  expect(popup()).toBeNull();

  fireEvent.click(counter());
  expect(counter()).toHaveTextContent('0002');
  const second = popup()?.textContent;
  expect(pats).toContain(second);
  expect(second).not.toBe(first);
  expect(speech()).toBeFalsy();

  await tapPet(buddy());
  expect(counter()).toHaveTextContent('0003');
  expect(popup()).toBeNull();
  expect(speech()).toBeTruthy();
  expect([first, second]).not.toContain(speech());
  advance(5000);
  expect(speech()).toBeFalsy();

  fireEvent.click(counter());
  expect(popup()).toHaveTextContent(/\S/);
  advance(5000);
  expect(popup()).toBeNull();
});

it('shows a still Nyan Cat in the effects picker', () => {
  const { container, rerender } = render(<CatArt style="pixel" nyan={findNyanVariant('unknown')} />);
  expect(container.querySelector('img')).toHaveAttribute('src', expect.stringContaining('nyan-cat.png'));
  rerender(<CatArt style="pixel" nyan={findNyanVariant('lime')} />);
  expect(container.querySelector('img')).toHaveAttribute('src', expect.stringContaining('lime.png'));
});

it('flies the selected Nyan Cat variant', () => {
  personal.values.puppyNyanVariant = 'lime';
  personal.values.puppyInterval = '15';
  const { container } = render(<PuppyNet />);
  advance(1000);
  const runner = container.querySelector('.puppy-runner')!;
  expect(runner).toHaveAccessibleName('Pet Neon Cat. Speed 1×');
  expect(runner.querySelector('img')).toHaveAttribute('src', expect.stringContaining('lime.gif'));
});

it.each(['classic', 'pixel', 'poly'])('cycles %s cat speeds and replies without using the heart or buddy bubble', async style => {
  personal.values.puppyStyle = style;
  personal.values.puppyInterval = '15';
  const { container } = render(<PuppyNet />);
  advance(1000);
  const runner = container.querySelector('.puppy-runner')!;
  expect(runner).toHaveAttribute('data-speed', '1');
  const cat = style === 'pixel' ? 'Nyan Cat' : 'the trans cat';
  const art = runner.querySelector('img');
  if (style === 'pixel') {
    expect(art).toHaveAttribute('src', expect.stringContaining('nyan-cat.gif'));
  } else {
    expect(art).toBeNull();
  }
  fireEvent.click(counter());
  expect(popup()).toHaveTextContent(/\S/);
  const seen = new Set([popup()?.textContent]);
  for (const [rate, reaction] of [[1.85, 'surprise'], [0.55, 'love'], [1, 'wink']] as const) {
    await tapPet(runner);
    expect(runner).toHaveAttribute('data-reaction', reaction);
    expect(runner).toHaveAccessibleName(`Pet ${cat}. Speed ${rate}×`);
    expect(runner).toHaveAttribute('data-speed', String(rate));
    expect(popup()).toBeNull();
    expect(speech()).toBeFalsy();
    expect(container.querySelector('.puppynet-cat-reply')).toBeNull();
    expect(runner).toHaveAttribute('data-reply', 'true');
    const reply = container.querySelector('.sprite-banner')?.textContent;
    expect(reply).toBeTruthy();
    expect(seen.has(reply)).toBe(false);
    seen.add(reply);
    advance(200);
  }
  expect(counter()).toHaveTextContent('0004');
  advance(1000);
  expect(runner).not.toHaveAttribute('data-reaction');
  expect(runner.querySelector('.cat-reaction')).toBeNull();
  advance(2000);
  expect(container.querySelector('.sprite-banner')).toBeNull();
  expect(runner).not.toHaveAttribute('data-reply');
});

it('interrupts travel for pixel reactions, then picks up the outing again', async () => {
  const { container } = render(<PuppyNet />);
  const pet = container.querySelector<HTMLElement>('.puppy-companion')!;
  advance(2400);
  expect(pet.dataset.action).toBe('trot');
  const start = pet.style.transform;
  for (const pose of ['love', 'peek', 'wiggle', 'kiss']) {
    await tapPet(buddy());
    expect(pet.dataset.action).toBe(pose);
    expect(speech()).toBeTruthy();
    expect(popup()).toBeNull();
    advance(800);
    expect(pet.style.transform).toBe(start);
  }
  advance(3000);
  expect(speech()).toBeFalsy();
  advance(900);
  expect(pet.dataset.action).toBe('squint');
});

it('ignores the click after a drag but still accepts keyboard activation', async () => {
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

  const held = (type: string, time: number) => {
    const event = new PointerEvent(type, { pointerId: 2, button: 0, clientX: 100, clientY: 40 });
    Object.defineProperty(event, 'timeStamp', { value: time });
    fireEvent(hit, event);
  };
  held('pointerdown', 0);
  held('pointerup', 600);
  fireEvent.click(hit, { detail: 1 });
  expect(counter()).toHaveTextContent('0000');

  // jsdom does not synthesize the native button click for Enter or Space.
  act(() => hit.focus());
  await tapPet(hit, 0);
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

it('keeps an explicitly selected 8-bit buddy still with reduced motion', async () => {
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
  await tapPet(buddy());
  expect(speech()).toBeTruthy();
  expect(popup()).toBeNull();
});

it('mixes short replies into click confetti without popping them on the pets or while paused', () => {
  personal.values.puppyBursts = 'true';
  const { unmount } = render(<PuppyNet />);
  const tap = (target: HTMLElement) => {
    advance(150);
    fireEvent.pointerUp(target, { clientX: 2, clientY: 200 });
  };
  const words = () => [...document.querySelectorAll('.puppy-burst--word')].map((node) => node.textContent);
  tap(buddy());
  expect(words()).toHaveLength(0);
  tap(document.body);
  tap(document.body);
  tap(document.body);
  expect(words()).toHaveLength(2);
  expect(words()[0]).not.toBe(words()[1]);
  for (const word of words()) {
    expect(pats).toContain(word);
    expect(word!.length).toBeLessThanOrEqual(13);
  }
  fireEvent.click(button(/Pause puppy animations/));
  tap(document.body);
  expect(document.querySelector('.puppy-burst')).toBeNull();
  unmount();
  tap(document.body);
  expect(document.querySelector('.puppy-burst')).toBeNull();
});

it('keeps the current news during pats and pause and removes it when switched off', () => {
  const { container, rerender } = render(<PuppyNet />);
  const news = container.querySelector('.puppynet-news')!;
  const first = news.firstElementChild;
  expect(first).not.toBeNull();
  fireEvent.click(counter());
  fireEvent.click(button(/Pause puppy animations/));
  expect(news.firstElementChild).toBe(first);
  expect(document.documentElement).toHaveAttribute('data-puppy-paused');
  fireEvent.click(button(/Resume puppy animations/));
  expect(news.firstElementChild).toBe(first);
  personal.values.puppyNews = 'false';
  rerender(<PuppyNet />);
  expect(news).toBeEmptyDOMElement();
});
