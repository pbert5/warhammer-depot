import { useLayoutEffect, useRef } from 'react';

export type SpriteTap = (actor: HTMLButtonElement, assetId?: string) => void;

export function SpriteBanner({ actor, message }: { actor: HTMLButtonElement; message: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const banner = ref.current!;
    const sprite = actor.querySelector('.puppy-cat') ?? actor;
    // Keep the caption upright outside the rotating button. Changing the
    // button's dimensions here would also change its collisions and speed.
    actor.dataset.reply = 'true';
    let frame: number;
    function follow() {
      if (!sprite.isConnected || actor.dataset.dragging === 'true') {
        banner.hidden = true;
        delete actor.dataset.reply;
        return;
      }
      const rect = sprite.getBoundingClientRect();
      const width = banner.offsetWidth;
      const height = banner.offsetHeight;
      const gap = 8;
      const top = (actor.parentElement?.getBoundingClientRect().top ?? 0) + gap;
      const right = innerWidth - gap - width;
      const bottom = innerHeight - gap - height;
      let x = rect.right + gap;
      let y = (rect.top + rect.bottom - height) / 2;
      if (x > right) {
        x = rect.left - width - gap;
        if (x < gap) {
          x = (rect.left + rect.right - width) / 2;
          y = rect.top - gap - height;
          if (y < top) y = rect.bottom + gap;
        }
      }
      x = Math.max(gap, Math.min(x, right));
      y = Math.max(top, Math.min(y, bottom));
      banner.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
      frame = requestAnimationFrame(follow);
    }
    follow();
    return () => {
      cancelAnimationFrame(frame);
      delete actor.dataset.reply;
    };
  }, [actor]);

  return <div ref={ref} className="sprite-banner" role="status">{message}</div>;
}
