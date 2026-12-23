import { symbolColor } from './symbol-color';
import { getOrkGlyph, orkGlyphMask } from './ork-glyph';
import { weaponGlyphs, type WeaponKind } from './weapon-glyph';
import './weapon-icon.css';
import { AssignedSymbols } from '@/unit-art/model-glyph';
import { useAssignments } from './assignments';
import { aeldariWeaponSymbol } from './aeldari-defaults';
import { weaponClass } from './weapon-class';
import { SymbolTriangle } from './symbol-triangle';
import catalogue from './catalogue.json';

type WeaponIconProps = {
  name: string;
  kind?: WeaponKind;
  faction?: string;
  weaponName?: string;
  keywords?: readonly string[];
};
const aeldariWeapons = new Map(
  Object.entries(catalogue.aeldariWeapons).map(([name, profile]) => [name.toLowerCase(), profile])
);

export function WeaponIcon({ grouped = false, ...props }: WeaponIconProps & { grouped?: boolean }) {
  const { data } = useAssignments();
  const key = props.name.trim().toLowerCase();
  const value = Object.hasOwn(data.weapons, key) ? data.weapons[key] : undefined;
  const symbol = (
    <AssignedSymbols
      value={value}
      size="1.25em"
      weapon
      renderDefault={() => <DefaultWeaponIcon {...props} />}
    />
  );
  return grouped ? <SymbolTriangle symbol={symbol} size="1.5em" weapon /> : symbol;
}

function WeaponVector({
  id,
  path,
  secondary = false
}: {
  id: string;
  path: string;
  secondary?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      className={'weapon-glyph weapon-glyph-vector' + (secondary ? ' weapon-glyph-badge' : '')}
      data-weapon-glyph={id}
      data-symbol-color={symbolColor(id)}
      viewBox="0 0 32 32"
      fill="currentColor"
    >
      <path d={path} fillRule="evenodd" />
    </svg>
  );
}

export function DefaultWeaponIcon({
  name,
  kind,
  faction,
  weaponName = name,
  keywords
}: WeaponIconProps) {
  if (faction === 'aeldari') {
    const profile =
      aeldariWeapons.get(name.trim().toLowerCase()) ??
      aeldariWeapons.get(weaponName.trim().toLowerCase());
    const fallbackKind = profile?.kind === 'melee' ? 'melee' : undefined;
    const primary = weaponClass(name, kind ?? fallbackKind, keywords ?? profile?.keywords ?? []);
    const badge = aeldariWeaponSymbol(weaponName);
    return badge ? (
      <span className="weapon-glyph-pair" aria-hidden="true">
        <WeaponVector {...primary} />
        <WeaponVector id={`aeldari:${badge.id}`} path={badge.path} secondary />
      </span>
    ) : (
      <WeaponVector {...primary} />
    );
  }
  const icons = weaponGlyphs(name, kind).map(({ id, variant }) => {
    const glyph = getOrkGlyph(id);
    if (!glyph) return null;

    return (
      <span
        key={id}
        aria-hidden="true"
        className="weapon-glyph"
        data-weapon-glyph={id}
        data-symbol-color={symbolColor(id)}
        style={orkGlyphMask(glyph, variant)}
      />
    );
  });

  return icons.length === 1 ? icons[0] : <span className="weapon-glyph-pair">{icons}</span>;
}
