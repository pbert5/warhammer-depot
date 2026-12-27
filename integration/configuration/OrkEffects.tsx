import { useEffect, useState, type CSSProperties } from 'react';
import { useLocation } from 'react-router-dom';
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
  const { pathname } = useLocation();
  const [show, setShow] = useState(transitions);

  useEffect(() => {
    if (!transitions) {
      setShow(false);
      return;
    }
    setShow(true);
    const timer = window.setTimeout(() => setShow(false), 760);
    return () => window.clearTimeout(timer);
  }, [pathname, transitions, rust]);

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

  if (!show) return null;
  return (
    <div
      className={rust ? 'ork-transition ork-transition--rust' : 'ork-transition'}
      aria-hidden="true"
    >
      {rust && (
        <>
          <div className="ork-iron-shutter" />
          <div className="ork-iron-plate">
            <span>WAAAGH!</span>
          </div>
        </>
      )}
      <div className="ork-transition__checker" />
      <div className="ork-transition__streak ork-transition__streak--one" />
      <div className="ork-transition__streak ork-transition__streak--two" />
      <div className="ork-transition__scrap">
        {scrap.map((mark, index) => (
          <span
            key={`${pathname}-${index}`}
            style={{ '--i': index, '--row': index % 3 } as CSSProperties}
          >
            {mark}
          </span>
        ))}
      </div>
      <strong className="ork-transition__caption">
        {warcry[Math.floor(Math.random() * warcry.length)]}
      </strong>
      <span className="ork-transition__sub">THE NEXT PAGE IS GETTIN' KRUMPED</span>
    </div>
  );
}
