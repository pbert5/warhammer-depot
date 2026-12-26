import { useEffect, useLayoutEffect, useRef } from 'react';

function scrollParent(element: HTMLElement) {
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(parent).overflowY) && parent.scrollHeight > parent.clientHeight) {
      return parent;
    }
  }
  return document.scrollingElement as HTMLElement;
}

// A touch is still a normal tap or scroll until the hold completes. React's passive
// touchmove listener can't suppress scrolling once the token has been lifted.
export function useHoldDrag(handlers: {
  start: (source: HTMLElement) => void;
  over: (target: HTMLElement | null, x: number) => void;
  end: (target: HTMLElement | null, x: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const latest = useRef(handlers);
  useLayoutEffect(() => { latest.current = handlers; });

  useEffect(() => {
    const host = root.current!;
    let timer: number | undefined;
    let frame = 0;
    let source: HTMLButtonElement | null = null;
    let ghost: HTMLElement | undefined;
    let x = 0;
    let y = 0;
    let moved = false;

    function hit() {
      const target = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-drop]');
      return target && host.contains(target) ? target : null;
    }

    function clear() {
      window.clearTimeout(timer);
      cancelAnimationFrame(frame);
      ghost?.remove();
      ghost = undefined;
      if (source) source.draggable = !source.disabled;
      source = null;
    }

    function cancel() {
      if (ghost) latest.current.end(null, x);
      clear();
    }

    function start(event: TouchEvent) {
      if (event.touches.length !== 1) return cancel();
      const button = (event.target as Element).closest<HTMLButtonElement>('button[data-token]');
      if (!button || button.disabled) return;
      // Keep horizontal moves out of the app's swipe-back handler.
      event.stopPropagation();
      source = button;
      button.draggable = false;
      const finger = event.touches[0];
      x = finger.clientX;
      y = finger.clientY;
      moved = false;
      timer = window.setTimeout(() => {
        if (!button.isConnected || button.disabled) return clear();
        ghost = button.cloneNode(true) as HTMLElement;
        ghost.removeAttribute('id');
        ghost.removeAttribute('data-testid');
        ghost.setAttribute('aria-hidden', 'true');
        ghost.inert = true;
        ghost.classList.add('quick-ghost');
        ghost.style.width = Math.min(132, button.offsetWidth) + 'px';
        document.body.appendChild(ghost);
        latest.current.start(button);
        const scroll = scrollParent(host);
        function follow() {
          if (!ghost) return;
          ghost.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%, -85%)`;
          if (moved) {
            const bounds = scroll.getBoundingClientRect();
            const top = Math.max(0, bounds.top);
            const bottom = Math.min(innerHeight, bounds.bottom);
            const target = hit();
            if (!target?.closest('.quick-toolbar')) {
              if (y < top + 42) scroll.scrollTop -= 7;
              if (y > bottom - 42) scroll.scrollTop += 7;
            }
            latest.current.over(target, x);
          }
          frame = requestAnimationFrame(follow);
        }
        follow();
      }, 350);
    }

    function move(event: TouchEvent) {
      if (!source) return;
      if (event.touches.length !== 1) return cancel();
      const finger = event.touches[0];
      if (!ghost) {
        if (Math.hypot(finger.clientX - x, finger.clientY - y) > 8) clear();
        return;
      }
      event.preventDefault();
      moved = true;
      x = finger.clientX;
      y = finger.clientY;
    }

    function end(event: TouchEvent) {
      if (!source) return;
      if (ghost) {
        event.preventDefault();
        event.stopPropagation();
        x = event.changedTouches[0].clientX;
        y = event.changedTouches[0].clientY;
        latest.current.end(moved ? hit() : null, x);
      }
      clear();
    }

    host.addEventListener('touchstart', start);
    host.addEventListener('touchmove', move, { passive: false });
    host.addEventListener('touchend', end, { passive: false });
    host.addEventListener('touchcancel', cancel);
    window.addEventListener('blur', cancel);
    return () => {
      clear();
      host.removeEventListener('touchstart', start);
      host.removeEventListener('touchmove', move);
      host.removeEventListener('touchend', end);
      host.removeEventListener('touchcancel', cancel);
      window.removeEventListener('blur', cancel);
    };
  }, []);
  return root;
}
