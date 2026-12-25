import { useEffect, useRef } from 'react';
import { useNavigate } from '@/lib/navigation';

const MIN_SWIPE_DISTANCE = 64;

function handlesOwnGestures(target: Element) {
  if (
    target.closest(
      'input, textarea, select, [contenteditable], [role="slider"], dialog, [role="dialog"], [aria-modal="true"]'
    )
  ) {
    return true;
  }

  // Leave wide tables and carousels alone, even at the end of their scroll range.
  for (let el: Element | null = target; el; el = el.parentElement) {
    if (el.scrollWidth <= el.clientWidth) continue;
    const { overflowX } = getComputedStyle(el);
    if (overflowX === 'auto' || overflowX === 'scroll') return true;
  }
  return false;
}

export default function useSwipeBack(to?: string) {
  const rootRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || !to) return;

    let start: Touch | undefined;
    const reset = () => {
      start = undefined;
    };
    const onStart = ({ touches, target }: TouchEvent) => {
      start =
        touches.length === 1 && target instanceof Element && !handlesOwnGestures(target)
          ? touches[0]
          : undefined;
    };
    const onEnd = ({ touches, changedTouches }: TouchEvent) => {
      const first = start;
      reset();
      const last = changedTouches[0];
      if (!first || touches.length || first.identifier !== last?.identifier) return;

      const left = first.clientX - last.clientX;
      const vertical = Math.abs(first.clientY - last.clientY);
      if (left >= MIN_SWIPE_DISTANCE && left >= vertical * 1.5) navigate(to);
    };

    root.addEventListener('touchstart', onStart, { passive: true });
    root.addEventListener('touchend', onEnd, { passive: true });
    root.addEventListener('touchcancel', reset, { passive: true });
    return () => {
      root.removeEventListener('touchstart', onStart);
      root.removeEventListener('touchend', onEnd);
      root.removeEventListener('touchcancel', reset);
    };
  }, [navigate, to]);

  return rootRef;
}
