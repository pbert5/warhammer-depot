import { getOrkGlyph, orkGlyphMask } from './ork-glyph';
import { weaponGlyphs, type WeaponKind } from './weapon-glyph';
import './weapon-icon.css';
import { AssignedSymbol } from '@/unit-art/model-glyph';
import { useAssignments } from './assignments';

export function WeaponIcon({ name, kind }: { name: string; kind?: WeaponKind }) {
  const { data } = useAssignments();
  const key = name.trim().toLowerCase();
  if (Object.hasOwn(data.weapons, key)) {
    return <AssignedSymbol value={data.weapons[key]} size="1.25em" weapon />;
  }
  return <DefaultWeaponIcon name={name} kind={kind} />;
}

export function DefaultWeaponIcon({ name, kind }: { name: string; kind?: WeaponKind }) {
  const icons = weaponGlyphs(name, kind).map(({ id, variant }) => {
    const glyph = getOrkGlyph(id);
    if (!glyph) return null;

    return (
      <span
        key={id}
        aria-hidden="true"
        className="weapon-glyph"
        data-weapon-glyph={id}
        style={orkGlyphMask(glyph, variant)}
      />
    );
  });

  return icons.length === 1 ? icons[0] : <span className="weapon-glyph-pair">{icons}</span>;
}
