import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DraggableNeonActor } from './DraggableNeonActor';
import { FlightSound } from './use-flight-sound';

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
    return this.tagName === 'BUTTON' ? new DOMRect(40, 40, 40, 40) : new DOMRect(0, 40, 400, 300);
  });
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function renderWinky(profileId: string, moving = false, onPet = vi.fn()) {
  const result = render(
    <div>
      <DraggableNeonActor
        profileId={profileId}
        moving={moving}
        onPet={onPet}
        assetId="winky--x2"
        label="Winky"
        className="neon-scene__winky"
      >
        <img src="/winky.png" alt="" />
      </DraggableNeonActor>
    </div>
  );
  const actor = screen.getByRole('button', { name: 'Move Winky' });
  return { ...result, actor };
}

it('distinguishes a pet, a grab, a flick and a gentle drop without sounding cancelled throws', () => {
  const sound = vi.fn();
  render(
    <FlightSound.Provider value={sound}>
      <div>
        <DraggableNeonActor profileId="sound" assetId="cat" moving label="Cat" className="cat">
          <img src="/cat.png" alt="" />
        </DraggableNeonActor>
      </div>
    </FlightSound.Provider>
  );
  const actor = screen.getByRole('button', { name: 'Move Cat' });
  Object.assign(actor, { setPointerCapture: vi.fn() });
  function pointer(type: string, x: number, time: number) {
    const event = new PointerEvent(type, { pointerId: 1, button: 0, clientX: x, clientY: 60 });
    Object.defineProperty(event, 'timeStamp', { value: time });
    fireEvent(actor, event);
  }
  pointer('pointerdown', 60, 0);
  pointer('pointermove', 62, 12);
  pointer('pointerup', 62, 20);
  fireEvent.click(actor, { detail: 1 });
  pointer('pointerdown', 60, 150);
  pointer('pointermove', 120, 165);
  pointer('pointermove', 170, 180);
  pointer('pointerup', 170, 190);
  fireEvent.click(actor, { detail: 1 });
  pointer('pointerdown', 60, 250);
  pointer('pointermove', 90, 260);
  pointer('pointerup', 90, 500);
  pointer('pointerdown', 60, 550);
  pointer('pointermove', 90, 560);
  pointer('pointercancel', 90, 565);
  fireEvent.click(actor, { detail: 0 });
  expect(sound.mock.calls.map(([cue]) => cue.kind)).toEqual([
    'pet', 'grab', 'throw', 'grab', 'drop', 'grab', 'pet'
  ]);
  expect(sound.mock.calls[2][0].speed).toBeCloseTo(1500);
});

it('captures the pointer and keeps a dropped actor in bounds for its profile', () => {
  const first = renderWinky('first');
  const capture = vi.fn();
  Object.assign(first.actor, { setPointerCapture: capture });
  fireEvent.pointerDown(first.actor, { pointerId: 7, pointerType: 'touch', button: 0, clientX: 60, clientY: 60 });
  expect(capture).toHaveBeenCalledWith(7);
  expect(first.actor).toHaveAttribute('data-dragging', 'true');
  fireEvent.pointerMove(first.actor, { pointerId: 7, clientX: 900, clientY: -100 });
  fireEvent.pointerUp(first.actor, { pointerId: 7 });
  expect(first.actor).toHaveAttribute('data-dragging', 'false');
  first.unmount();

  const second = renderWinky('second');
  expect(second.actor).toHaveAttribute('data-placed', 'false');
  second.unmount();

  const restored = renderWinky('first').actor;
  expect(restored).toHaveAttribute('data-placed', 'true');
  expect(restored.style.translate).toBe('380px 20px');
});

it('nudges by keyboard and returns to the authored route on Home', () => {
  const { actor } = renderWinky('keyboard');
  fireEvent.keyDown(actor, { key: 'ArrowRight' });
  expect(actor).toHaveAttribute('data-placed', 'true');
  expect(actor.style.translate).toBe('84px 20px');
  fireEvent.keyDown(actor, { key: 'Home' });
  expect(actor).toHaveAttribute('data-placed', 'false');
});

it('resumes after a drag or a lost capture without petting or storing the drop', () => {
  vi.useFakeTimers();
  const pet = vi.fn();
  const { actor } = renderWinky('moving', true, pet);
  Object.assign(actor, { setPointerCapture: vi.fn() });
  const pointer = { pointerId: 4, button: 0, clientX: 60, clientY: 60 };
  fireEvent.pointerDown(actor, pointer);
  fireEvent.pointerMove(actor, { ...pointer, clientX: 150, clientY: 140 });
  const held = actor.style.translate;
  vi.advanceTimersByTime(300);
  expect(actor.style.translate).toBe(held);
  fireEvent.pointerUp(actor, pointer);
  fireEvent.click(actor, { detail: 1 });
  expect(pet).not.toHaveBeenCalled();
  expect(actor).toHaveAttribute('data-placed', 'false');
  expect(localStorage.length).toBe(0);
  vi.advanceTimersByTime(160);
  expect(actor.style.translate).not.toBe(held);

  fireEvent.pointerDown(actor, pointer);
  fireEvent.lostPointerCapture(actor, pointer);
  expect(actor).toHaveAttribute('data-dragging', 'false');
  fireEvent.click(actor, { detail: 1 });
  expect(pet).not.toHaveBeenCalled();
});

it('removes a departed prop and waits before a fresh instance enters', () => {
  vi.useFakeTimers();
  vi.spyOn(Math, 'random').mockReturnValue(0.75);
  const { actor, unmount } = renderWinky('returning', true);
  for (let frame = 0; actor.isConnected && frame < 100; frame++) {
    act(() => vi.advanceTimersByTime(100));
  }
  expect(actor).not.toBeInTheDocument();
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.queryByRole('button', { name: 'Move Winky' })).toBeNull();
  act(() => vi.advanceTimersByTime(1500));
  expect(screen.getByRole('button', { name: 'Move Winky' })).not.toBe(actor);
  unmount();
});

it('takes a fresh scroll baseline when the router replaces the content panel', () => {
  vi.useFakeTimers();
  const panel = render(<main id="app-content" />);
  const { actor } = renderWinky('scroll', true);
  Object.assign(actor, { setPointerCapture: vi.fn() });
  const pointer = { pointerId: 4, button: 0, clientX: 60, clientY: 60 };
  fireEvent.pointerDown(actor, pointer);
  fireEvent.pointerMove(actor, { ...pointer, clientX: 210, clientY: 200 });
  vi.advanceTimersByTime(150);
  fireEvent.pointerUp(actor, pointer);
  panel.rerender(<main key="new" id="app-content" />);
  const content = screen.getByRole('main');
  const y = () => parseFloat(actor.style.translate.split(' ')[1]);
  const start = y();
  content.scrollTop = 1000;
  fireEvent.scroll(content);
  act(() => vi.advanceTimersByTime(48));
  expect(Math.abs(y() - start)).toBeLessThan(3);
  content.scrollTop += 100;
  fireEvent.scroll(content);
  act(() => vi.advanceTimersByTime(80));
  expect(y()).toBeLessThan(start - 6);
});

it('only pets on a short tap or keyboard activation, never after a grab or cancellation', () => {
  const pet = vi.fn();
  const { actor } = renderWinky('tap', false, pet);
  Object.assign(actor, { setPointerCapture: vi.fn() });
  function pointer(type: string, x: number, time: number) {
    const event = new PointerEvent(type, { pointerId: 2, pointerType: 'touch', button: 0, clientX: x, clientY: 60 });
    Object.defineProperty(event, 'timeStamp', { value: time });
    fireEvent(actor, event);
  }
  function press(end: string, x: number, duration: number) {
    pointer('pointerdown', 60, 0);
    pointer('pointermove', x, 10);
    pointer(end, 60, duration);
    fireEvent.click(actor, { detail: 1 });
  }
  press('pointerup', 64, 50);
  press('pointerup', 60, 500);
  press('pointercancel', 60, 15);
  press('lostpointercapture', 60, 10);
  expect(pet).not.toHaveBeenCalled();
  fireEvent.click(actor, { detail: 0 });
  press('pointerup', 63, 100);
  expect(pet).toHaveBeenCalledTimes(2);
  expect(pet).toHaveBeenCalledWith(actor, 'winky--x2');
});
