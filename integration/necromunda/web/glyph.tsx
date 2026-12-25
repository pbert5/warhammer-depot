import { slugify } from '@depot/core/utils/slug';
import { AssignedSymbols } from '@/unit-art/model-glyph';
import { orkModelAssignment } from '@/unit-art/ork-model-names';
import { useAssignments } from '@/weapon-icons/assignments';
import { getOrkGlyph, orkGlyphMask } from '@/weapon-icons/ork-glyph';
import { symbolColor } from '@/weapon-icons/symbol-color';
import { WeaponIcon } from '@/weapon-icons/weapon-icon';
import { orkMark, weaponType, type GlyphSubject } from './glyphs';
import './glyph.css';

export type { GlyphKind } from './glyphs';

// Chunky silhouettes with cut-outs that inherit the active Depot colour.
const marks = {
  all: 'M2 3h9v8H2zM13 3h9v8h-9zM2 13h9v8H2zM13 13h9v8h-9z',
  cawdor: 'M12 1l4 10 4-5 2 10-5 6H7l-5-7 4-8 3 6zM12 12l-4 6 4 2 4-2z',
  delaque: 'M1 12l6-7h10l6 7-6 7H7zM6 12l4 4h4l4-4-4-4h-4zM11 9h2v6h-2z',
  escher: 'M1 4l9 6L12 1l2 9 9-6-5 11-6 8-6-8zM6 11l3 5h2l-1-3zM18 11l-3 5h-2l1-3z',
  goliath: 'M2 7h4V3h4v5h1V2h4v6h1V4h4v6h2v6l-5 6H7l-5-8zM6 11v3h7v4h3v-7z',
  orlock: 'M1 4l7 2 4-4 4 4 7-2-3 10-8 8-8-8zM6 9l2 5 4 4 4-4 2-5-6 3z'
};
const houses = new Map<string, readonly [keyof typeof marks, string]>([
  ['House Cawdor', ['cawdor', 'orange']],
  ['House Delaque', ['delaque', 'violet']],
  ['House Escher', ['escher', 'teal']],
  ['House Goliath', ['goliath', 'red']],
  ['House Orlock', ['orlock', 'blue']]
] as const);

const warpaintInk = new Map(
  Object.entries({
    Blue: 'blue',
    Red: 'red',
    Yellow: 'gold',
    White: 'bone',
    Purple: 'violet',
    Black: 'steel'
  })
);
const ink = new Map(
  Object.entries({
    teef: 'gold',
    flash: 'gold',
    speshul: 'gold',
    unki: 'orange',
    mega: 'orange',
    urty: 'red',
    krew: 'blue',
    kop: 'blue',
    fink: 'violet',
    grub: 'violet',
    weirdboy: 'violet',
    duruk: 'teal',
    dur: 'steel',
    roolz: 'bone',
    skul: 'bone',
    zag: 'teal',
    yoof: 'teal',
    villun: 'orange',
    'grot-rebels': 'red',
    trukka: 'red',
    kart: 'orange',
    trak: 'steel',
    wagon: 'gold',
    vrum: 'red',
    lokk: 'orange',
    runtherd: 'orange',
    tuf: 'steel',
    fung: 'bone',
    ooman: 'blue'
  })
);

export function Glyph({
  className = 'size-[18px]',
  ...subject
}: GlyphSubject & { className?: string }) {
  const { data } = useAssignments();
  const { name, kind } = subject;
  const classes = 'inline-block shrink-0 align-middle ' + className;
  const house = kind === 'gang' ? houses.get(name) : undefined;
  if (kind === 'all' || house) {
    const [id, color] = house ?? (['all', 'steel'] as const);
    return (
      <svg
        aria-hidden="true"
        data-munda-glyph={kind}
        data-glyph={id}
        data-symbol-color={color}
        className={classes}
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path fillRule="evenodd" d={marks[id]} />
      </svg>
    );
  }

  const type = weaponType(subject);
  if (type)
    return (
      <span aria-hidden="true" data-munda-glyph={kind} className={'munda-weapon ' + classes}>
        <WeaponIcon name={name} kind={type === 'unknown' ? undefined : type} />
      </span>
    );

  const id = orkMark(subject);
  const glyph = getOrkGlyph(id) ?? getOrkGlyph('bitz')!;
  const fallback = id === 'splatta' ? warpaintInk.get(name.split(' ')[0]) : ink.get(id);
  const icon = (
    <span
      aria-hidden="true"
      data-munda-glyph={kind}
      data-glyph={id}
      className={classes + ' bg-current'}
      data-symbol-color={symbolColor(id, fallback)}
      style={orkGlyphMask(glyph)}
    />
  );
  if (kind !== 'fighter' && kind !== 'vehicle') return icon;
  const key = slugify(name);
  const value = key in Object.prototype ? undefined : orkModelAssignment(data.models, key);
  if (!value) return icon;
  return (
    <span aria-hidden="true" data-munda-glyph={kind} className={classes}>
      <AssignedSymbols value={value} size="100%" renderDefault={() => icon} />
    </span>
  );
}
