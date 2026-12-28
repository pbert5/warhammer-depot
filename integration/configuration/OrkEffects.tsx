import { useEffect } from 'react';
import './ork-effects.css';

const warcry = ['WAAAGH!', 'KRUMP!', 'DAKKA!', 'GUBBINZ!', 'OI OI OI!', 'MOAR DAKKA!'];
const scrap = ['⚙', '✚', '✦', '◆', '☠', '▰', '🔩', '💥'];

/** A short, pointer-transparent route hand-off for Extreme WAAAGH! mode. */
export function OrkEffects({
  transitions,
  bursts,
  rust = false
}: {
  transitions: boolean;
  bursts: boolean;
  rust?: boolean;
}) {
  useEffect(() => {
    if (!bursts) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let last = 0;
    const onPointer = (event: PointerEvent) => {
      if (reduce.matches || document.documentElement.hasAttribute('data-ork-paused')) return;
      const target = event.target;
      if (
        !(target instanceof Element) ||
        target.closest('.ork-hud,[data-ork-original],dialog') !== null
      )
        return;
      const now = performance.now();
      if (now - last < 90) return;
      last = now;
      const sparks = rust ? 9 : 1;
      for (let i = 0; i < sparks; i++) {
        const burst = document.createElement(rust ? 'i' : 'span');
        const number = Math.floor(Math.random() * warcry.length);
        burst.className = rust ? 'ork-iron-burst' : `ork-burst ork-burst--${number % 3}`;
        if (!rust)
          burst.textContent =
            Math.random() > 0.45 ? warcry[number] : scrap[Math.floor(Math.random() * scrap.length)];
        burst.style.left = `${event.clientX + Math.random() * 32 - 16}px`;
        burst.style.top = `${event.clientY + Math.random() * 32 - 16}px`;
        burst.style.setProperty('--burst-angle', `${Math.round(Math.random() * 56 - 28)}deg`);
        burst.style.setProperty('--burst-hue', `${Math.round(Math.random() * 35 + 72)}`);
        burst.style.setProperty('--spark-angle', `${Math.round(Math.random() * 360)}deg`);
        burst.setAttribute('aria-hidden', 'true');
        document.body.append(burst);
        window.setTimeout(() => burst.remove(), 900);
      }
    };
    document.addEventListener('pointerup', onPointer, true);
    return () => {
      document.removeEventListener('pointerup', onPointer, true);
      document.querySelectorAll('.ork-burst,.ork-iron-burst').forEach((node) => node.remove());
    };
  }, [bursts, rust]);

  if (!transitions) return null;
  return (
    <div
      className={rust ? 'ork-transition ork-transition--rust' : 'ork-transition'}
      aria-hidden="true"
    />
  );
}
