import { useEffect, useState, type CSSProperties } from 'react';
import { useLocation } from 'react-router-dom';
import './puppy-transition.css';

const confetti = ['♡', '✦', '🐾', '☆', '૮₍ ˶ᵔ ᵕ ᵔ˶ ₎ა', '✧'];

/** A brief decorative route hand-off for Extreme Puppygirl mode. */
export function PuppyTransition() {
  const { pathname } = useLocation();
  const [show, setShow] = useState(true);

  useEffect(() => {
    setShow(true);
    const timer = window.setTimeout(() => setShow(false), 680);
    return () => window.clearTimeout(timer);
  }, [pathname]);

  if (!show) return null;
  return (
    <div className="puppy-transition" aria-hidden="true">
      <div className="puppy-transition__streak" />
      <div className="puppy-transition__flag" />
      <div className="puppy-transition__confetti">
        {confetti.map((mark, index) => (
          <span
            key={`${pathname}-${index}`}
            style={{ '--i': index, '--row': index % 3 } as CSSProperties}
          >
            {mark}
          </span>
        ))}
      </div>
      <span className="puppy-transition__caption">sniffing the next page…</span>
    </div>
  );
}
