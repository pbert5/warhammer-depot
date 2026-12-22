import { getOrkGlyph, orkGlyphMask } from './ork-glyph';
import { weaponGlyphId, type WeaponKind } from './weapon-glyph';
import './weapon-icon.css';

export function WeaponIcon({ name, kind }: { name: string; kind?: WeaponKind }) {
  const glyph = getOrkGlyph(weaponGlyphId(name, kind));
  if (!glyph) return null;

  return (
    <span
      aria-hidden="true"
      className="weapon-glyph"
      data-weapon-glyph={glyph.id}
      style={orkGlyphMask(glyph)}
    />
  );
}
