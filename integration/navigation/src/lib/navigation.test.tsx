import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Link, MotionRoutes, useNavigate } from './navigation';
import { routeMotion } from './route-motion';

describe('route motion', () => {
  it.each([
    ['/factions', '/faction/orks', 'expand', 'collapse'],
    ['/faction/orks', '/faction/orks/detachments', 'tab-next', 'tab-prev'],
    ['/faction/orks/detachments', '/faction/orks/symbols', 'tab-next', 'tab-prev'],
    ['/faction/orks', '/faction/orks/datasheet/boyz', 'open', 'close'],
    ['/faction/orks/detachments', '/faction/orks/detachment/war-horde', 'open', 'close'],
    ['/armies', '/rosters', 'open', 'close'],
    ['/rosters/1', '/rosters/1/edit', 'open', 'close'],
    ['/factions', '/settings', 'next', 'prev'],
    ['/necromunda', '/necromunda/reference', 'next', 'prev'],
    ['/age-of-sigmar/collections', '/age-of-sigmar/settings', 'next', 'prev'],
    ['/epic-40k/reference', '/epic-40k/reference/orks', 'open', 'close']
  ])('pairs %s with %s', (from, to, forward, back) => {
    expect(routeMotion(from, to)).toBe(forward);
    expect(routeMotion(to, from)).toBe(back);
  });
});

function TestPage() {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  return (
    <main id="app-content">
      <output>{pathname + search + hash}</output>
      <Link to="?view=grid#results">Filter</Link>
      <Link to="/faction/orks" id="faction-orks">
        Orks
      </Link>
      <Link to="/armies">Armies</Link>
      <button onClick={() => navigate(-1)}>Back</button>
    </main>
  );
}

function setup() {
  render(
    <MemoryRouter initialEntries={['/factions']}>
      <MotionRoutes>
        <Route path="*" element={<TestPage />} />
      </MotionRoutes>
    </MemoryRouter>
  );
}

function mockCapture() {
  const renderFrame = vi.fn<() => Promise<void>>();
  const skipTransition = vi.fn();
  const capture = vi.fn((update: () => Promise<void>) => {
    renderFrame.mockImplementation(update);
    return { ready: Promise.resolve(), finished: new Promise(() => {}), skipTransition };
  });
  Object.defineProperty(document, 'startViewTransition', { value: capture, configurable: true });
  return { capture, renderFrame, skipTransition };
}

afterEach(() => {
  Reflect.deleteProperty(document, 'startViewTransition');
  vi.restoreAllMocks();
});

describe('MotionRoutes', () => {
  it('leaves the first page and filter/hash changes in place', async () => {
    const { capture } = mockCapture();
    setup();
    fireEvent.click(screen.getByText('Filter'));
    await screen.findByText('/factions?view=grid#results');
    expect(capture).not.toHaveBeenCalled();
  });

  it('commits inside capture and restores the catalogue on history back', async () => {
    const { capture, renderFrame } = mockCapture();
    setup();
    screen.getByRole('main').scrollTop = 254;
    fireEvent.click(screen.getByText('Orks'));
    await waitFor(() => expect(capture).toHaveBeenCalledTimes(1));
    expect(screen.getByText('/factions')).toBeVisible();
    await act(renderFrame);
    expect(screen.getByText('/faction/orks')).toBeVisible();
    screen.getByRole('main').scrollTop = 0;
    fireEvent.click(screen.getByText('Back'));
    await waitFor(() => expect(capture).toHaveBeenCalledTimes(2));
    await act(renderFrame);
    expect(screen.getByRole('main')).toHaveProperty('scrollTop', 254);
    expect(document.documentElement.dataset.routeMotion).toBe('collapse');
  });

  it('keeps the current animation playing when the new page updates its search parameters', async () => {
    const { capture, renderFrame, skipTransition } = mockCapture();
    setup();
    fireEvent.click(screen.getByText('Orks'));
    await waitFor(() => expect(capture).toHaveBeenCalledOnce());
    await act(renderFrame);
    fireEvent.click(screen.getByText('Filter'));
    await screen.findByText('/faction/orks?view=grid#results');
    expect(capture).toHaveBeenCalledOnce();
    expect(skipTransition).not.toHaveBeenCalled();
  });

  it('ignores a stale capture callback after a second navigation', async () => {
    const { capture, renderFrame, skipTransition } = mockCapture();
    setup();
    fireEvent.click(screen.getByText('Orks'));
    await waitFor(() => expect(capture).toHaveBeenCalledOnce());
    const stale = capture.mock.calls[0][0];
    fireEvent.click(screen.getByText('Armies'));
    await waitFor(() => expect(skipTransition).toHaveBeenCalledOnce());
    await act(renderFrame);
    await act(stale);
    expect(screen.getByText('/armies')).toBeVisible();
  });

  it('respects reduced motion and the theme pause control', async () => {
    const { capture } = mockCapture();
    const media = vi
      .spyOn(window, 'matchMedia')
      .mockReturnValue({ matches: true } as MediaQueryList);
    setup();
    fireEvent.click(screen.getByText('Orks'));
    await screen.findByText('/faction/orks');
    media.mockRestore();
    document.documentElement.dataset.puppyPaused = '';
    try {
      fireEvent.click(screen.getByText('Armies'));
      await screen.findByText('/armies');
      expect(capture).not.toHaveBeenCalled();
    } finally {
      delete document.documentElement.dataset.puppyPaused;
    }
  });

  it('still navigates without view transitions', async () => {
    setup();
    fireEvent.click(screen.getByText('Orks'));
    expect(await screen.findByText('/faction/orks')).toBeVisible();
  });
});
