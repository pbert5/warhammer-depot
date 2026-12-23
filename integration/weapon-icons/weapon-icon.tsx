import { getOrkGlyph, orkGlyphMask } from './ork-glyph';
import { weaponGlyphs, type WeaponKind } from './weapon-glyph';
import './weapon-icon.css';
import { AssignedSymbol } from '@/unit-art/model-glyph';
import { assignmentValues, useAssignments } from './assignments';

export function WeaponIcon({ name, kind }: { name: string; kind?: WeaponKind }) {
  const { data } = useAssignments();
  const key = name.trim().toLowerCase();
  if (Object.hasOwn(data.weapons, key)) {
    const symbols = assignmentValues(data.weapons[key]);
    const rendered = symbols.map((symbol, index) => <AssignedSymbol key={`${symbol}-${index}`} value={symbol} size="var(--depot-weapon, 1.5em)" weapon />);
    return rendered.length === 1 ? rendered[0] : <span className="weapon-glyph-pair" data-weapon-glyph-pair={data.weapons[key]}>{rendered}</span>;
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
