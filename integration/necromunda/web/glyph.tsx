// Chunky silhouettes with cut-outs that inherit the active Depot colour.
const marks = {
  all: 'M2 3h9v8H2zM13 3h9v8h-9zM2 13h9v8H2zM13 13h9v8h-9z',
  cawdor: 'M12 1l4 10 4-5 2 10-5 6H7l-5-7 4-8 3 6zM12 12l-4 6 4 2 4-2z',
  delaque: 'M1 12l6-7h10l6 7-6 7H7zM6 12l4 4h4l4-4-4-4h-4zM11 9h2v6h-2z',
  escher: 'M1 4l9 6L12 1l2 9 9-6-5 11-6 8-6-8zM6 11l3 5h2l-1-3zM18 11l-3 5h-2l1-3z',
  goliath: 'M2 7h4V3h4v5h1V2h4v6h1V4h4v6h2v6l-5 6H7l-5-8zM6 11v3h7v4h3v-7z',
  orlock: 'M1 4l7 2 4-4 4 4 7-2-3 10-8 8-8-8zM6 9l2 5 4 4 4-4 2-5-6 3z',
  fighter: 'M3 5l9-4 9 4v10l-4 2v5h-3v-4h-1v4h-2v-4h-1v4H7v-5l-4-2zM5 8l2 5h4v-2zM19 8l-2 5h-4v-2z',
  vehicle:
    'M1 9h5l2-5h9l2 5h4v9h-2v3h-5v-3H8v3H3v-3H1zM9 7L8 10h9l-2-3zM4 12v3h4v-3zM16 12v3h4v-3z',
  knife: 'M2 19l6-6-3-3 2-2 3 3L22 1l-2 9-7 5 3 3-2 2-4-4-5 6z',
  gun: 'M1 6h4V4h2v2h10V4h3v3h3v5h-8l2 6-4 1-2-6H8l-2 8-5-1 3-8H1zM8 8v2h7V8z',
  armour: 'M1 5l7-3 4 4 4-4 7 3-3 7-2-1v7l-6 5-6-5v-7l-2 1zM8 9v3l4 4 4-4V9l-4 3z',
  skill: 'M11 1h10l-7 8h7L5 23l5-11H3z',
  rule: 'M3 2h13l5 5v15H3zM7 8v2h9V8zM7 13v2h10v-2zM7 17v2h6v-2z',
  stat: 'M2 12h5v9H2zM10 7h5v14h-5zM18 2h4v19h-4z',
  equipment: 'M2 7h5V3h10v4h5v14H2zM10 5v2h4V5zM5 11v2h5v3h4v-3h5v-2z',
  sight: 'M10 1h4v3h5v5h4v5h-4v5h-5v4h-4v-4H5v-5H1V9h4V4h5zM8 7v9h8V7zM11 10h2v3h-2z',
  beast: 'M1 2l9 7 2-4 2 4 9-7-3 11-5 2-3 8-3-8-5-2z'
};

export type GlyphKind =
  'gang' | 'all' | 'fighter' | 'vehicle' | 'equipment' | 'skill' | 'trait' | 'rule' | 'stat';

function markFor(name: string, kind: GlyphKind) {
  if (kind === 'gang') {
    switch (name) {
      case 'House Cawdor':
        return marks.cawdor;
      case 'House Delaque':
        return marks.delaque;
      case 'House Escher':
        return marks.escher;
      case 'House Goliath':
        return marks.goliath;
      case 'House Orlock':
        return marks.orlock;
      default:
        return marks.fighter;
    }
  }
  if (kind === 'trait') return marks.rule;
  if (kind !== 'equipment') return marks[kind];
  if (/knife|sword|axe|blade/i.test(name)) return marks.knife;
  if (/gun|pistol|rifle/i.test(name)) return marks.gun;
  if (/armour/i.test(name)) return marks.armour;
  if (/goggles|sight/i.test(name)) return marks.sight;
  if (/beast/i.test(name)) return marks.beast;
  return marks.equipment;
}

export function Glyph({
  name,
  kind,
  className
}: {
  name: string;
  kind: GlyphKind;
  className?: string;
}) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="currentColor">
      <path fillRule="evenodd" d={markFor(name, kind)} />
    </svg>
  );
}
