import type { ReactNode } from 'react';
import { ModelGlyph } from './model-glyph';

/** A compact, decorative identity mark for a subject whose photo is unavailable. */
export function UnitArtFallback({
  faction,
  name,
  role = name,
  className = 'grid size-full place-items-center text-muted',
  children
}: {
  faction: string;
  name: string;
  role?: string;
  className?: string;
  children?: ReactNode;
}) {
  // Keep the explicit faction/type identity while recognizing the common
  // singular and plural labels used by the Epic and 40K catalogues.
  const ork = /\borks?\b/i.test(faction);
  return (
    <span className={className} aria-hidden="true">
      <ModelGlyph faction={ork ? 'orks' : faction} role={role} unitName={name} size="70%" />
      {children}
    </span>
  );
}
