import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DraggableNeonActor } from './DraggableNeonActor';

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
});

afterEach(() => vi.unstubAllGlobals());

function renderWinky(profileId: string) {
  const result = render(
    <div>
      <DraggableNeonActor
        profileId={profileId}
        assetId="winky--x2"
        label="Winky"
        className="neon-scene__winky"
      >
        <img src="/winky.png" alt="" />
      </DraggableNeonActor>
    </div>
  );
  const actor = screen.getByRole('button', { name: 'Move Winky' });
  actor.getBoundingClientRect = () => new DOMRect(40, 40, 40, 40);
  actor.parentElement!.getBoundingClientRect = () => new DOMRect(0, 40, 400, 300);
  return { ...result, actor };
}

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
  expect(restored.style.getPropertyValue('--neon-point-x')).toBe('100%');
  expect(restored.style.getPropertyValue('--neon-point-y')).toBe('0%');
});

it('nudges by keyboard and returns to the authored route on Home', () => {
  const { actor } = renderWinky('keyboard');
  fireEvent.keyDown(actor, { key: 'ArrowRight' });
  expect(actor).toHaveAttribute('data-placed', 'true');
  expect(actor.style.getPropertyValue('--neon-point-x')).toBe('21%');
  fireEvent.keyDown(actor, { key: 'Home' });
  expect(actor).toHaveAttribute('data-anchored', 'false');
});
