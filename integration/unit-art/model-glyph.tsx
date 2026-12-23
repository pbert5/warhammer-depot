import { useState, type CSSProperties } from 'react';
import { slugify } from '@depot/core/utils/slug';
import { useAssignments } from '@/weapon-icons/assignments';
import { useConfiguration } from '@/configuration/Provider';
import { getOrkGlyph, orkGlyphMask } from '@/weapon-icons/ork-glyph';
import catalogue from '@/weapon-icons/catalogue.json';
import { PortraitPhoto, type CroppedPortrait } from './portrait-photo';
import { factionGlyphs } from './faction-glyphs';
import { orkIconFor, orkMarks } from './ork-glyph';
import { orkGlyphPaths } from './ork-glyph-paths';
import { assetsForRole, unitAssetIndex } from './unit-assets';

type GlyphProps = {
  faction: string;
  role: string;
  roles?: string[];
  size?: number | string;
};

const leader =
  /\b(sergeant|champion|captain|leader|commander|superior|exarch|sybarite|alpha|shas[’']ui)\b/i;
const generic = 'M16 2a8 8 0 1 1 0 16 8 8 0 1 1 0-16M2 30Q2 20 16 20T30 30Z';
const multiModelUnits = new Set((catalogue as { multiModelUnits?: string[] }).multiModelUnits ?? []);
type SymbolAssignment = string | [string, string];

export function configuredAssignment(values: Record<string, string>, role: string): SymbolAssignment | undefined {
  const raw = values[`model:${slugify(role)}`];
  if (!raw) return undefined;
  const parts = raw.split('|').filter(Boolean);
  return parts.length === 2 ? [parts[0], parts[1]] : parts[0];
}

export function ModelGlyph(props: GlyphProps) {
  const { data } = useAssignments();
  const { values } = useConfiguration();
  const value = props.faction === 'orks' && (configuredAssignment(values, props.role) ?? data.models[slugify(props.role)]);
  const configuredSize = Number(values[props.faction === 'orks' ? 'orkSize' : 'modelSize']);
  const size = props.size ?? (configuredSize || (props.faction === 'orks' ? 26 : 24));
  if (value) return <AssignedSymbols value={value} size={size} />;
  return <DefaultModelGlyph {...props} />;
}

export function GroupModelGlyph({ faction, role, size = 22 }: GlyphProps) {
  return (
    <span
      aria-hidden="true"
      data-unit-symbol="group"
      className="relative inline-block shrink-0 align-middle"
      style={{ width: size, height: size }}
    >
      {['left-1/4 top-0', 'bottom-0 left-0', 'bottom-0 right-0'].map((position) => (
        <span key={position} className={`absolute grid size-1/2 place-items-center ${position}`}>
          <ModelGlyph faction={faction} role={role} size="100%" />
        </span>
      ))}
    </span>
  );
}

type AssignedSymbolProps = { value: string; size?: number | string; weapon?: boolean };

export function AssignedSymbols({ value, size, weapon }: Omit<AssignedSymbolProps, 'value'> & { value: SymbolAssignment }) {
  if (typeof value === 'string') return <AssignedSymbol value={value} size={size} weapon={weapon} />;
  const constrained = typeof size === 'string' && size.endsWith('%');
  return (
    <span
      aria-hidden="true"
      data-symbol-pair=""
      className={weapon ? 'weapon-glyph-pair' :
        constrained ? 'inline-grid shrink-0 grid-cols-2 items-center align-middle' :
          'inline-flex shrink-0 items-center gap-0.5 align-middle'}
      style={constrained ? { width: size, height: size } : undefined}
    >
      {value.map((id) => <AssignedSymbol key={id} value={id} size={constrained ? '100%' : size} weapon={weapon} />)}
    </span>
  );
}

export function AssignedSymbol({ value, size = 20, weapon = false }: AssignedSymbolProps) {
  const [type, id, variant] = value.split(':');
  if (type === 'model') {
    const model = <DefaultModelGlyph faction="orks" role={id} size={size} />;
    return weapon ? <span className="mr-1" data-weapon-glyph={value} aria-hidden="true">{model}</span> : model;
  }
  const glyph = getOrkGlyph(id);
  if (!glyph) return null;
  return (
    <span
      aria-hidden="true"
      className={weapon ? 'weapon-glyph' : 'model-glyph inline-block shrink-0 bg-current align-middle'}
      data-glyph={weapon ? undefined : value}
      data-weapon-glyph={weapon ? id : undefined}
      style={{ ...orkGlyphMask(glyph, Number(variant)), width: size, height: size }}
    />
  );
}

export function DefaultModelGlyph({ faction, role, roles = [], size }: GlyphProps) {
  const { values } = useConfiguration();
  const configuredSize = Number(values[faction === 'orks' ? 'orkSize' : 'modelSize']);
  const iconSize = size ?? (configuredSize || (faction === 'orks' ? 26 : 24));
  const ork = faction === 'orks' ? orkIconFor(role) : null;
  const glyphId = ork ? 'ork-' + ork.glyph.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase()) : faction;
  const path = ork
    ? orkGlyphPaths[ork.glyph]
    : Object.hasOwn(factionGlyphs, faction)
      ? factionGlyphs[faction]
      : generic;
  // Derive distinctions from the whole unit, including casualties. Leaders
  // wear a chevron. Mark additional roles sharing the same glyph.
  const commander = !ork && (roles.length ? roles : [role]).find((name) => leader.test(name));
  const command = role === commander;
  const index = roles
    .filter((name) => {
      if (!ork) return name !== commander;
      const candidate = orkIconFor(name);
      return candidate.glyph === ork.glyph && candidate.mark === ork.mark;
    })
    .indexOf(role);
  const mark = ork?.mark;
  const transform = mark
    ? 'translate(0 8) scale(.75)'
    : command || index > 0
      ? 'translate(3 7) scale(.8)'
      : undefined;
  return (
    <svg
      className="model-glyph inline-block shrink-0 align-middle"
      data-glyph={glyphId}
      width={iconSize}
      height={iconSize}
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={path} fillRule="evenodd" transform={transform} />
      {mark && <path d={orkMarks[mark]} data-glyph-mark={mark} />}
      {command ? (
        <path d="M3 5 16 0 29 5V10L16 5 3 10Z" />
      ) : (
        index > 0 && (
          <g transform={mark ? 'translate(10 4)' : 'translate(16 4)'}>
            {index <= 3 ? (
              Array.from({ length: index }, (_, i) => (
                <circle key={i} cx={(i - (index - 1) / 2) * (mark ? 5 : 8)} r={mark ? 2 : 3} />
              ))
            ) : (
              <text y="5" textAnchor="middle" fontSize="12" fontWeight="bold">
                {index + 1}
              </text>
            )}
          </g>
        )
      )}
    </svg>
  );
}

// Square portrait windows in the verified 900px previews. Only use known
// sheet/role pairs. The optional local photo cache is absent in clean builds.
const photos = import.meta.glob<string>('./{large,model-sources}/orks/*.{jpg,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
});
type Frame = [left: number, top: number, side: number];
const frames: Record<string, Frame[]> = {
  'boyz/Nob': [[403, 538, 223]],
  'boyz/Boy': [
    [137, 90, 121],
    [294, 107, 108],
    [461, 157, 129],
    [611, 107, 131],
    [86, 322, 129],
    [256, 280, 124],
    [591, 353, 138],
    [92, 549, 158],
    [666, 588, 132]
  ],
  'beast-snagga-boyz/Nob': [[504, 389, 133]],
  'beast-snagga-boyz/Beast Snagga Boy': [
    [648, 47, 116],
    [481, 121, 126],
    [284, 151, 124],
    [93, 312, 134],
    [282, 383, 134],
    [680, 316, 122],
    [160, 565, 124],
    [387, 607, 122],
    [643, 562, 129]
  ],
  'nobz/Nob': [
    [243, 63, 215],
    [475, 122, 227],
    [145, 305, 184],
    [606, 357, 161],
    [391, 457, 168]
  ],
  'gretchin/Gretchin': [
    [142, 147, 118],
    [305, 154, 115],
    [533, 112, 127],
    [414, 236, 120],
    [626, 238, 123],
    [250, 303, 130],
    [107, 396, 132],
    [554, 365, 126],
    [659, 500, 141],
    [200, 550, 130]
  ]
};

export function ModelPortrait({
  sheet,
  modelKey,
  role,
  roles,
  hideFallback = false,
  interactive = false,
  alt,
  style
}: {
  sheet: { factionSlug: string; slug: string };
  modelKey: string;
  role: string;
  roles?: string[];
  hideFallback?: boolean;
  interactive?: boolean;
  alt?: string;
  style?: CSSProperties;
}) {
  const { values } = useConfiguration();
  const [failed, setFailed] = useState<string>();
  const configuredId = values[`image:${sheet.factionSlug}/${sheet.slug}/${role}`];
  const indexed = configuredId
    ? unitAssetIndex.assets.find(asset => asset.id === configuredId)
    : assetsForRole(sheet.factionSlug, sheet.slug, role)[0];
  const src = sheet.factionSlug === 'orks' && (
    (indexed?.photo && (photos[`./${indexed.photo}`] ?? photos[`./large/orks/${sheet.slug}.jpg`])) ||
    photos['./large/orks/' + sheet.slug + '.jpg']
  );
  const choices = frames[sheet.slug + '/' + role] ??
    (indexed?.box ? [indexed.box.slice(0, 3) as Frame] : undefined);
  if (!src || failed === src || !choices) {
    if (hideFallback) return null;
    return <span style={style}><ModelGlyph faction={sheet.factionSlug} role={role} roles={roles} size="80%" /></span>;
  }
  const number = Number(modelKey.match(/ (\d+)$/)?.[1]) || 1;
  const series = choices.map(([left, top, side], index): CroppedPortrait => ({
    src,
    imageWidth: 900,
    crop: [left, top, side, side],
    name: `${role} ${index + 1}`
  }));
  const portrait = series[(number - 1) % series.length];
  return (
    <span style={style} className="block">
      <PortraitPhoto
        portrait={portrait}
        series={series}
        alt={alt}
        interactive={interactive}
        onError={() => setFailed(src)}
      />
    </span>
  );
}

// Catalogue summaries omit unit composition and model profiles. The build
// indexes composition by ID and the portrait index identifies available roles.
type ArtSheet = { factionSlug: string; slug: string; name: string };

export function CatalogueModels({ sheet }: { sheet: ArtSheet & { id: string } }) {
  const { values } = useConfiguration();
  const grouped = values.groupUnitSymbols === 'true' && multiModelUnits.has(sheet.id);
  const catalogueSize = Number(values.catalogueSize) || 22;
  const prefix = sheet.slug + '/';
  const roles =
    sheet.factionSlug === 'orks'
      ? [...Object.keys(frames).filter(key => key.startsWith(prefix)).map(key => key.slice(prefix.length)),
        ...Object.keys(unitAssetIndex.roles)
          .filter(key => key.startsWith(`${sheet.factionSlug}/${sheet.slug}/`))
          .map(key => key.split('/').pop()!)]
          .filter((role, index, all) => all.indexOf(role) === index)
      : [];
  if (!roles.length && !grouped) {
    return <ModelGlyph faction={sheet.factionSlug} role={sheet.name} size={catalogueSize} />;
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2 align-middle">
      {grouped && <GroupModelGlyph faction={sheet.factionSlug} role={sheet.name} size={catalogueSize} />}
      {roles.map((role) => (
        <span key={role} title={role} className="rules-portraits inline-flex items-center gap-1 empty:hidden">
          {!grouped && <ModelGlyph faction={sheet.factionSlug} role={role} roles={roles} size={catalogueSize} />}
          <ModelPortrait sheet={sheet} role={role} modelKey={role} hideFallback />
        </span>
      ))}
    </span>
  );
}

export function RulesModelTitle({
  sheet,
  model
}: {
  sheet: ArtSheet & { models: { name: string }[] };
  model: { name: string; baseSize?: string };
}) {
  const { values } = useConfiguration();
  const role = model.name;
  const portraits = sheet.factionSlug === 'orks' &&
    (frames[sheet.slug + '/' + role] ?? assetsForRole(sheet.factionSlug, sheet.slug, role));
  const portraitSize = Number(values.portraitSize) || 56;
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2" data-testid="rules-model">
      <span className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]">
        <ModelGlyph
          faction={sheet.factionSlug}
          role={role}
          roles={sheet.models.map((m) => m.name)}
        />
        {role}
        {model.baseSize && (
          <span className="text-xs text-subtle capitalize">[{model.baseSize}]</span>
        )}
      </span>
      {portraits && (
        <span className="rules-portraits flex flex-wrap gap-1 empty:hidden">
          {portraits.map((_, index) => (
            <ModelPortrait
              key={index}
              sheet={sheet}
              role={role}
              modelKey={role + ' ' + (index + 1)}
              hideFallback
              interactive
              style={{ width: portraitSize, height: portraitSize }}
            />
          ))}
        </span>
      )}
    </span>
  );
}
