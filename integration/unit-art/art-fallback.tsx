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
  const ork = /^(?:ork|orks)$/i.test(faction);
  return (
    <span className={className} aria-hidden="true">
      <ModelGlyph faction={ork ? 'orks' : faction} role={role} unitName={name} size="70%" />
      {children}
    </span>
  );
}
