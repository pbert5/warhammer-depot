import type { SpriteTap } from '../SpriteBanner';
import type { CSSProperties, ReactNode } from 'react';
import { useCatFlight } from './use-cat-flight';
import './neon-actor.css';

type ActorProps = {
  profileId: string;
  assetId: string;
  label: string;
  className: string;
  children: ReactNode;
  moving?: boolean;
  slot?: number;
  trail?: 'vertical';
  onPet?: SpriteTap;
  onExit?: () => void;
};

export function DraggableNeonActor({
  profileId, assetId, label, className, children, slot = 0, moving = false, trail, onPet, onExit
}: ActorProps) {
  const flight = useCatFlight({
    kind: 'prop', moving, repeat: true, trail, onPet, onExit, assetId,
    storageKey: `depot:nyan-actor:${profileId}:${className}:${assetId}`
  });

  if (!flight) return null;
  return (
    <button
      {...flight}
      type="button"
      style={{ '--neon-prop-slot': slot % 4 } as CSSProperties}
      className={`neon-scene__actor ${className}`}
      aria-label={`Move ${label}`}
      aria-description="Tap for a banner. Drag to move, flick to throw, or use the arrow keys. Press Home to reset."
    >
      <span className="neon-scene__actor-visual" aria-hidden="true">{children}</span>
    </button>
  );
}
