import type { SpriteTap } from '../SpriteBanner';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { SplitFlight, useCatFlight, type FragmentFlight } from './use-cat-flight';

function Half({ fragment, paused, onPet, onExit }: {
  fragment: FragmentFlight;
  paused: boolean;
  onPet: SpriteTap;
  onExit: () => void;
}) {
  const flight = useCatFlight({
    fragment, moving: !paused, kind: fragment.path.kind === 'prop' ? 'prop' : 'roamer',
    assetId: fragment.assetId, trail: fragment.trail, onPet, onExit
  });
  return (
    <button {...flight} type="button" className="neon-scene__actor neon-scene__wanderer"
      aria-label="Pet split cat" data-split="" style={{
        left: 0, top: 0, width: fragment.width, height: fragment.height, minHeight: 0
      }}>
      <img src={fragment.src} width={fragment.sourceWidth} height={fragment.sourceHeight} alt="" draggable={false} style={{ height: '100%' }} />
    </button>
  );
}

// A split is part of the current throw. These extra bodies never enter the
// launch queue. Reserve synchronously so simultaneous rebounds respect the cap.
export function SplitCats({ children, paused, onPet }: {
  children: ReactNode;
  paused: boolean;
  onPet: SpriteTap;
}) {
  const next = useRef(0);
  const live = useRef(new Map<number, FragmentFlight>());
  const [parts, setParts] = useState<[number, FragmentFlight][]>([]);
  const splits = useMemo(() => {
    const available = () => live.current.size < 12;
    return {
      available,
      spawn(fragment: FragmentFlight) {
        if (!available()) return false;
        live.current.set(next.current++, fragment);
        setParts([...live.current]);
        return true;
      }
    };
  }, []);
  return (
    <SplitFlight.Provider value={splits}>
      {children}
      {parts.length > 0 && (
        <div className="neon-scene">
          {parts.map(([id, fragment]) => (
            <Half key={id} fragment={fragment} paused={paused} onPet={onPet} onExit={() => {
              live.current.delete(id);
              setParts([...live.current]);
            }} />
          ))}
        </div>
      )}
    </SplitFlight.Provider>
  );
}
