import { useEffect, useState } from 'react';
import { Skull } from 'lucide-react';
import './ork-krump.css';

const impacts = ['KRUMP!', 'DAKKA!', 'ZOG!', 'KRAK!', 'BOOM!', 'WAAAGH!'];

export function OrkKrump({
  score,
  bursts,
  onKrump
}: {
  score: number;
  bursts: boolean;
  onKrump: () => void;
}) {
  // Sidekick taps also earn teef, but only this button builds a streak.
  const [combo, setCombo] = useState(0);
  useEffect(() => {
    if (!combo) return;
    const timer = window.setTimeout(() => setCombo(0), 2000);
    return () => window.clearTimeout(timer);
  }, [combo]);

  const rank =
    combo >= 20 ? 'WAAAGH!' : combo >= 10 ? 'UNSTOPPABLE' : combo >= 5 ? 'RAMPAGE' : 'COMBO';
  const hits = Math.min(combo, 3);
  return (
    <button
      className="ork-krump"
      type="button"
      aria-label={`Krump da button. ${score} teef` + (combo > 1 ? `, ${combo} hit combo` : '')}
      title="Krump da button!"
      onClick={() => {
        setCombo((count) => count + 1);
        onKrump();
      }}
    >
      <Skull size={17} />
      {String(score).padStart(3, '0')}
      {combo > 0 && (
        <span className="ork-streak" data-rank={rank} aria-hidden="true">
          {bursts &&
            Array.from({ length: hits }, (_, i) => {
              const hit = combo - hits + i;
              return (
                <span key={hit} className="ork-impact" data-alternate={hit % 2 === 1}>
                  {impacts[hit % impacts.length]}
                </span>
              );
            })}
          {combo > 1 && (
            <span key={rank + combo} className="ork-combo">
              <b>×{combo}</b> {rank}
            </span>
          )}
        </span>
      )}
    </button>
  );
}
