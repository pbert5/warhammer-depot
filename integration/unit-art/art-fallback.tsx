import type { ReactNode } from 'react';
import { factionGlyphs } from './faction-glyphs';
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
  const slug = faction.toLowerCase().replace(/\s+/g, '-');
  const identity = slug === 'eldar' ? 'aeldari' : slug;
  const glyphs = Object.hasOwn(factionGlyphs, identity) ? identity : 'orks';
  return (
    <span className={className} aria-hidden="true">
      <ModelGlyph faction={glyphs} role={role} unitName={name} size="70%" />
      {children}
    </span>
  );
}
