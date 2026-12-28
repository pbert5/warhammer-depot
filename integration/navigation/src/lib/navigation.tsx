import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode
} from 'react';
import { flushSync } from 'react-dom';
import { Routes, useLocation } from 'react-router-dom';
import { routeMotion } from './route-motion';
import './navigation.css';

// One transition per committed path, including browser history, swipe-back and plain router links.
export { Link, NavLink, useNavigate } from 'react-router-dom';

// Keep the Rules query only for the round trip through a faction, including the
// in-app Back link, which creates a new history entry.
const Catalogue = createContext<{ query: string } | null>(null);

export function useFactionSearch() {
  const saved = useContext(Catalogue);
  const [query, setQuery] = useState(saved?.query ?? '');
  return [
    query,
    (value: string) => {
      if (saved) saved.query = value;
      setQuery(value);
    }
  ] as const;
}

// Don't photograph a placeholder when the local data or lazy module is just about to arrive.
// On a slow connection let the loading UI take over promptly.
function waitForContent(signal: AbortSignal) {
  const loading = () => document.querySelector('[data-route-loading]');
  if (!loading()) return;

  return new Promise<void>((resolve) => {
    const observer = new MutationObserver(() => {
      if (!loading()) finish();
    });
    const timer = window.setTimeout(finish, 140);
    function finish() {
      observer.disconnect();
      window.clearTimeout(timer);
      signal.removeEventListener('abort', finish);
      resolve();
    }
    signal.addEventListener('abort', finish);
    observer.observe(document.body, { childList: true, subtree: true });
  });
}

export function MotionRoutes({ children }: { children: ReactNode }) {
  const next = useLocation();
  const [displayed, setDisplayed] = useState(next);
  const destination = useRef(next);
  const catalogue = useRef({ query: '', scroll: 0, origin: '50% 50%', slug: '' });

  // Filters and hash links update the current screen without cancelling an in-flight reveal.
  useLayoutEffect(() => {
    destination.current = next;
    if (displayed.pathname === next.pathname) setDisplayed(next);
  }, [next]);

  useLayoutEffect(() => {
    const from = displayed;
    const motion = routeMotion(from.pathname, next.pathname);
    const main = document.getElementById('app-content');
    const root = document.documentElement;
    if (
      motion &&
      next.pathname === '/factions' &&
      (motion !== 'collapse' || catalogue.current.slug !== from.pathname.split('/')[2])
    ) {
      catalogue.current = { query: '', scroll: 0, origin: '50% 50%', slug: '' };
    }
    if (motion === 'expand' && main) {
      const slug = next.pathname.split('/')[2];
      const card = document.getElementById('faction-' + slug)?.getBoundingClientRect();
      const bounds = main.getBoundingClientRect();
      const x = card ? (card.left + card.width / 2 - bounds.left) / bounds.width : 0.5;
      const y = card ? (card.top + card.height / 2 - bounds.top) / bounds.height : 0.5;
      catalogue.current = {
        query: catalogue.current.query,
        slug,
        scroll: main.scrollTop,
        origin: x >= 0 && x <= 1 && y >= 0 && y <= 1 ? `${x * 100}% ${y * 100}%` : '50% 50%'
      };
    }

    const commit = () => setDisplayed(destination.current);
    if (
      !motion ||
      !document.startViewTransition ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      root.matches('[data-puppy-paused], [data-ork-paused]')
    ) {
      commit();
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    root.dataset.routeMotion = motion;
    root.style.setProperty('--route-origin', catalogue.current.origin);
    const transition = document.startViewTransition(async () => {
      if (signal.aborted) return;
      flushSync(commit);
      await waitForContent(signal);
    });
    // Quick navigation may skip capture before the first frame.
    void transition.ready.then(
      () => {
        if (!signal.aborted) root.dataset.routePlaying = '';
      },
      () => {}
    );
    const clear = () => {
      delete root.dataset.routePlaying;
      delete root.dataset.routeMotion;
      root.style.removeProperty('--route-origin');
    };
    void transition.finished.then(() => {
      if (!signal.aborted) clear();
    });
    return () => {
      controller.abort();
      transition.skipTransition();
      clear();
    };
  }, [next.pathname]);

  useLayoutEffect(() => {
    if (displayed.pathname === '/factions' && !displayed.hash) {
      const main = document.getElementById('app-content');
      const { slug, scroll } = catalogue.current;
      if (main && slug) {
        main.scrollTop = scroll;
        document.getElementById('faction-' + slug)?.focus({ preventScroll: true });
      }
    }
  }, [displayed.pathname]);

  return (
    <Catalogue.Provider value={catalogue.current}>
      <Routes location={next.pathname === displayed.pathname ? next : displayed}>{children}</Routes>
    </Catalogue.Provider>
  );
}
