import { symbolColor } from '@/weapon-icons/symbol-color';
import { useState, type ReactNode } from 'react';
import { slugify } from '@depot/core/utils/slug';
import { defaultSymbol, useAssignments, type SymbolAssignment } from '@/weapon-icons/assignments';
import { getOrkGlyph, orkGlyphMask } from '@/weapon-icons/ork-glyph';
import {
  canUseDrukhariSymbol,
  defaultDrukhariSymbol,
  getDrukhariSymbol
} from '@/weapon-icons/drukhari-defaults';
import { aeldariModelSymbol } from '@/weapon-icons/aeldari-defaults';
import { SymbolTriangle } from '@/weapon-icons/symbol-triangle';
import catalogue from '@/weapon-icons/catalogue.json';
import { PortraitPhoto, type CroppedPortrait } from './portrait-photo';
import { factionGlyphs } from './faction-glyphs';
import { orkIconFor, orkMarks } from './ork-glyph';
import { orkGlyphPaths } from './ork-glyph-paths';
import { orkModelAssignment } from './ork-model-names';
import { useConfiguration } from '@/configuration/Provider';
import { assetsById, assetsForRole } from './unit-assets';
import groups from '@/configuration/groups.json';

type GlyphProps = {
  faction: string;
  role: string;
  unitName?: string;
  roles?: string[];
  size?: number | string;
};

const catalogueUnits = new Map<string, string[]>(Object.entries(groups));

function configuredValue(
  values: Record<string, string>,
  key: string
): SymbolAssignment | undefined {
  const raw = values[key];
  if (!raw) return undefined;
  const parts = raw.split('|').filter(Boolean);
  return parts.length === 2 ? [parts[0], parts[1]] : parts[0];
}

export function configuredAssignment(
  values: Record<string, string>,
  role: string
): SymbolAssignment | undefined {
  return configuredValue(values, `model:${slugify(role)}`);
}

const leader =
  /\b(sergeant|champion|captain|leader|commander|superior|exarch|sybarite|alpha|shas[’']ui)\b/i;
const generic = 'M16 2a8 8 0 1 1 0 16 8 8 0 1 1 0-16M2 30Q2 20 16 20T30 30Z';
const multiModelUnits = new Set(catalogue.multiModelUnits);
export const defaultsToGroupSymbol = (id: string) => multiModelUnits.has(id);
const unitLeaders: Record<string, string | undefined> = catalogue.unitLeaders;
const aeldariUnitRoles: Record<string, string | undefined> = catalogue.aeldariUnitRoles;
const battlefieldRolePaths: Record<string, string | undefined> = {
  'Dedicated Transport': 'M3 9h18l8 7v10H3Zm4 4v9h10v-9Zm14 2v7h4v-4ZM6 28h5v3H6Zm15 0h5v3h-5Z',
  Character: 'M16 2l5 8 8 6-8 6-5 8-5-8-8-6 8-6Zm0 9-5 5 5 5 5-5Z',
  Battleline: 'M2 16l7-7v5h14V9l7 7-7 7v-5H9v5Z',
  Monster: 'M2 21 7 6l4-3-1 12 4 3 2-14 4-3 1 16 3-2 1-8 5-4v18l-7 8H10Z',
  Vehicle: 'M4 15h24l3 6-3 6H4l-3-6Zm2 4v4h20v-4ZM10 9h16v3H10Zm6-5h14v3H16Z',
  Mounted: 'M8 19h8l-3 7H6Zm8-9h9l-3 7H10Zm8-8h7l-3 6H18Z',
  Infantry: 'M16 3a6 6 0 1 0 0 12 6 6 0 1 0 0-12Zm0 15c-6 0-10 4-10 11h20c0-7-4-11-10-11Z'
};

export function ModelGlyph(props: GlyphProps) {
  const { data } = useAssignments();
  const { values } = useConfiguration();
  const configuredSize = Number(values[props.faction === 'orks' ? 'orkSize' : 'modelSize']);
  const size = props.size ?? (configuredSize || (props.faction === 'orks' ? 26 : 24));
  if (props.faction === 'drukhari') {
    const key = slugify(props.unitName ?? props.role);
    const symbol = data.drukhariModels?.[key];
    if (symbol) return <DefaultModelGlyph {...props} size={size} drukhariSymbol={symbol} />;
  }
  const value =
    props.faction === 'orks' &&
    (configuredValue(values, `model:${slugify(props.role)}`) ??
      orkModelAssignment(data.models, slugify(props.role)));
  const factionValue = configuredValue(values, `faction:${props.faction}`);
  if (!value && factionValue)
    return (
      <AssignedSymbols
        value={factionValue}
        size={size}
        renderDefault={(fallback) => <DefaultModelGlyph {...props} size={fallback} />}
      />
    );
  if (!value) return <DefaultModelGlyph {...props} size={size} />;
  return (
    <AssignedSymbols
      value={value}
      size={size}
      renderDefault={(size) => <DefaultModelGlyph {...props} size={size} />}
    />
  );
}

export function GroupModelGlyph({
  size = 22,
  leaderRole,
  ...props
}: GlyphProps & { leaderRole?: string }) {
  const symbol = <ModelGlyph {...props} size="100%" />;
  const topSymbol = leaderRole ? (
    <ModelGlyph {...props} role={leaderRole} unitName={props.unitName ?? props.role} size="100%" />
  ) : undefined;
  return (
    <SymbolTriangle size={size} symbol={symbol} topSymbol={topSymbol} leaderRole={leaderRole} />
  );
}

type AssignedSymbolProps = { value: string; size?: number | string; weapon?: boolean };

export function AssignedSymbols({
  value,
  size,
  weapon,
  renderDefault
}: Omit<AssignedSymbolProps, 'value'> & {
  value?: SymbolAssignment;
  renderDefault?: (size: number | string | undefined) => ReactNode;
}) {
  if (!value) return renderDefault ? renderDefault(size) : null;
  if (typeof value === 'string')
    return <AssignedSymbol value={value} size={size} weapon={weapon} />;
  const constrained = typeof size === 'string' && size.endsWith('%');
  const glyphSize = constrained ? '100%' : size;
  return (
    <span
      aria-hidden="true"
      data-symbol-pair=""
      className={
        weapon
          ? 'weapon-glyph-pair'
          : constrained
            ? 'inline-grid shrink-0 grid-cols-2 items-center align-middle'
            : 'inline-flex shrink-0 items-center gap-0.5 align-middle'
      }
      style={constrained ? { width: size, height: size } : undefined}
    >
      {value[0] === defaultSymbol ? (
        renderDefault ? (
          renderDefault(glyphSize)
        ) : null
      ) : (
        <AssignedSymbol value={value[0]} size={glyphSize} weapon={weapon} />
      )}
      <AssignedSymbol value={value[1]} size={glyphSize} weapon={weapon} />
    </span>
  );
}

export function AssignedSymbol({ value, size = 20, weapon = false }: AssignedSymbolProps) {
  const [type, id, variant] = value.split(':');
  if (type === 'model') {
    const model = <DefaultModelGlyph faction="orks" role={id} size={size} />;
    return weapon ? (
      <span className="mr-1" data-weapon-glyph={value} aria-hidden="true">
        {model}
      </span>
    ) : (
      model
    );
  }
  const glyph = getOrkGlyph(id);
  if (!glyph) return null;
  return (
    <span
      aria-hidden="true"
      className={
        weapon ? 'weapon-glyph' : 'model-glyph inline-block shrink-0 bg-current align-middle'
      }
      data-glyph={weapon ? undefined : value}
      data-symbol-color={symbolColor(id)}
      data-weapon-glyph={weapon ? id : undefined}
      style={{ ...orkGlyphMask(glyph, Number(variant)), width: size, height: size }}
    />
  );
}

export function DefaultModelGlyph({
  faction,
  role,
  unitName = role,
  roles = [],
  size,
  drukhariSymbol
}: GlyphProps & {
  drukhariSymbol?: string;
}) {
  const { values } = useConfiguration();
  const configuredSize = Number(values[faction === 'orks' ? 'orkSize' : 'modelSize']);
  const iconSize = size ?? (configuredSize || (faction === 'orks' ? 26 : 24));
  const ork = faction === 'orks' ? orkIconFor(role) : null;
  const drukhariOverride =
    drukhariSymbol && canUseDrukhariSymbol(unitName, drukhariSymbol) ? drukhariSymbol : undefined;
  const drukhariId =
    faction === 'drukhari' ? (drukhariOverride ?? defaultDrukhariSymbol(unitName)) : undefined;
  const drukhari = drukhariId && getDrukhariSymbol(drukhariId);
  const aeldari = faction === 'aeldari' ? aeldariModelSymbol(role, unitName) : undefined;
  const glyphId = aeldari
    ? `aeldari:${aeldari.id}`
    : drukhari
      ? `drukhari:${drukhariId}`
      : ork
        ? 'ork-' + ork.glyph.replace(/[A-Z]/g, (letter) => '-' + letter.toLowerCase())
        : faction;
  const path = aeldari
    ? aeldari.path
    : drukhari
      ? drukhari.path
      : ork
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
      data-symbol-color={ork ? symbolColor(glyphId.slice(4)) : symbolColor(glyphId, 'steel')}
      width={iconSize}
      height={iconSize}
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d={path} fillRule="evenodd" transform={transform} />
      {mark && (
        <path
          d={orkMarks[mark]}
          data-glyph-mark={mark}
          data-symbol-color={mark === 'boss' ? 'gold' : mark === 'warp' ? 'violet' : 'blue'}
          fill="currentColor"
        />
      )}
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

// Portrait windows in the verified squad photos. Only use known
// sheet/role pairs. The optional local photo cache is absent in clean builds.
const photos = import.meta.glob<string>('./large/orks/{boyz,beast-snagga-boyz,nobz,gretchin-classic}.jpg', {
  eager: true,
  query: '?url',
  import: 'default'
});
type Frame = [left: number, top: number, width: number, height?: number];
const photoWidths: Record<string, number> = {
  boyz: 1840,
  'beast-snagga-boyz': 920
};
const frames: Record<string, Frame[]> = {
  'boyz/Nob': [[747, 1028, 535, 637]],
  'boyz/Boy': [
    [216, 233, 331, 428],
    [873, 218, 301, 369],
    [1287, 215, 302, 448],
    [585, 413, 299, 395],
    [935, 577, 354, 409],
    [155, 680, 365, 402],
    [1324, 680, 331, 430],
    [158, 1155, 492, 433],
    [1307, 1126, 383, 478]
  ],
  'beast-snagga-boyz/Nob': [[506, 335, 171, 310]],
  'beast-snagga-boyz/Beast Snagga Boy': [
    [650, 17, 201, 233],
    [481, 106, 192, 220],
    [246, 135, 229, 221],
    [24, 230, 217, 321],
    [241, 401, 241, 211],
    [689, 248, 187, 303],
    [62, 604, 270, 243],
    [367, 649, 188, 225],
    [646, 598, 252, 253]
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
  fallback,
  interactive = false,
  alt
}: {
  sheet: { factionSlug: string; slug: string; name?: string };
  modelKey: string;
  role: string;
  roles?: string[];
  hideFallback?: boolean;
  fallback?: ReactNode;
  interactive?: boolean;
  alt?: string;
}) {
  const { values } = useConfiguration();
  const [failed, setFailed] = useState<string>();
  // The classic kit photo supplies the legacy Gretchin crops.
  const photoSlug = sheet.slug === 'gretchin' ? 'gretchin-classic' : sheet.slug;
  const src = sheet.factionSlug === 'orks' && photos['./large/orks/' + photoSlug + '.jpg'];
  const choices = frames[sheet.slug + '/' + role];
  const configuredId = values[`image:${sheet.factionSlug}/${sheet.slug}/${role}`];
  const preferred = configuredId ? assetsById.get(configuredId) : undefined;
  const assetSeries = preferred?.file
    ? [
        {
          src: preferred.file,
          thumbnail: preferred.thumbnail,
          imageWidth: 1,
          crop: [0, 0, 1, 1] as CroppedPortrait['crop'],
          name: role
        }
      ]
    : [];
  if (preferred?.file && failed !== preferred.file) {
    return (
      <PortraitPhoto
        portrait={assetSeries[0]}
        series={assetSeries}
        alt={alt}
        interactive={interactive}
        onError={() => setFailed(preferred.file)}
      />
    );
  }
  if (!src || failed === src || !choices) {
    const gallery = assetsForRole(sheet.factionSlug, sheet.slug, role).filter(
      (asset) => asset.file && asset.thumbnail
    );
    if (gallery.length > 0 && !failed) {
      const series = gallery.map((asset) => ({
        src: asset.file!,
        thumbnail: asset.thumbnail,
        imageWidth: 1,
        crop: [0, 0, 1, 1] as CroppedPortrait['crop'],
        name: `${role} ${asset.ordinal}`
      }));
      const number = Number(modelKey.match(/ (\d+)$/)?.[1]) || 1;
      return (
        <PortraitPhoto
          portrait={series[(number - 1) % series.length]}
          series={series}
          alt={alt}
          interactive={interactive}
          onError={() => setFailed(series[0].src)}
        />
      );
    }
    if (hideFallback) return null;
    if (fallback !== undefined) return fallback;
    return (
      <ModelGlyph
        faction={sheet.factionSlug}
        role={role}
        unitName={sheet.name}
        roles={roles}
        size="80%"
      />
    );
  }
  const number = Number(modelKey.match(/ (\d+)$/)?.[1]) || 1;
  const series = choices.map(([left, top, width, height = width], index): CroppedPortrait => ({
    src,
    imageWidth: photoWidths[sheet.slug] ?? 900,
    crop: [left, top, width, height],
    name: `${role} ${index + 1}`
  }));
  const portrait = series[(number - 1) % series.length];
  return (
    <PortraitPhoto
      portrait={portrait}
      series={series}
      alt={alt}
      interactive={interactive}
      onError={() => setFailed(src)}
    />
  );
}

// Catalogue summaries omit unit composition and model profiles. The build
// indexes composition by ID and the portrait index identifies available roles.
type ArtSheet = { factionSlug: string; slug: string; name: string };

export function UnitGlyph({
  sheet,
  grouped
}: {
  sheet: Pick<ArtSheet, 'factionSlug' | 'name'> & { id: string };
  grouped?: boolean;
}) {
  const { data } = useAssignments();
  const { values } = useConfiguration();
  const size = Number(values.catalogueSize) || 22;
  const showGroup =
    grouped ??
    data.unitGroups?.[sheet.id] ??
    (values.groupUnitSymbols !== 'false' && defaultsToGroupSymbol(sheet.id));

  const symbol = showGroup ? (
    <GroupModelGlyph
      size={size}
      faction={sheet.factionSlug}
      role={sheet.name}
      leaderRole={unitLeaders[sheet.id]}
    />
  ) : (
    <ModelGlyph faction={sheet.factionSlug} role={sheet.name} size={size} />
  );
  const role = sheet.factionSlug === 'aeldari' && aeldariUnitRoles[sheet.id];
  const path = role && battlefieldRolePaths[role];
  if (!path) return symbol;

  return (
    <span className="inline-flex shrink-0 items-center gap-0.5 align-middle" aria-hidden="true">
      <svg
        data-symbol-color="steel"
        data-unit-role={role}
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="currentColor"
      >
        <path d={path} fillRule="evenodd" />
      </svg>
      {(showGroup || aeldariModelSymbol(sheet.name)) && symbol}
    </span>
  );
}

export function CatalogueModels({ sheet }: { sheet: ArtSheet & { id: string } }) {
  const { values } = useConfiguration();
  const { data } = useAssignments();
  const override = data.unitGroups?.[sheet.id];
  const key = sheet.factionSlug + '/' + sheet.slug;
  const layout = values[`layout:${key}`] ?? 'auto';
  const grouped =
    layout === 'grouped' ||
    (layout === 'auto' &&
      (override ?? (values.groupUnitSymbols !== 'false' && defaultsToGroupSymbol(sheet.id))));
  const unitGlyph = grouped || override === false;
  const prefix = sheet.slug + '/';
  const curated =
    sheet.factionSlug === 'orks'
      ? Object.keys(frames)
          .filter((k) => k.startsWith(prefix))
          .map((k) => k.slice(prefix.length))
      : [];
  const roles = values[`roles:${key}`]?.split('|').filter(Boolean) ?? [
    ...new Set([...curated, ...(catalogueUnits.get(key) ?? [])])
  ];
  const visibleRoles =
    values[`headings:${key}`] === 'hide' || layout === 'single'
      ? []
      : roles.filter(
          (role) =>
            curated.includes(role) ||
            values[`image:${key}/${role}`] ||
            assetsForRole(sheet.factionSlug, sheet.slug, role).some((asset) => asset.thumbnail)
        );
  const catalogueSize = Number(values.catalogueSize) || 22;
  const symbol = <UnitGlyph sheet={sheet} grouped={grouped} />;
  if (!visibleRoles.length) return symbol;
  return (
    <span className="inline-flex flex-wrap items-center gap-2 align-middle">
      {unitGlyph && symbol}
      {visibleRoles.map((role) => (
        <span
          key={role}
          title={role}
          className="rules-portraits inline-flex items-center gap-1 empty:hidden"
        >
          {!unitGlyph && (
            <ModelGlyph
              faction={sheet.factionSlug}
              role={role}
              roles={visibleRoles}
              size={catalogueSize}
            />
          )}
          <ModelPortrait sheet={sheet} role={role} modelKey={role} hideFallback />
        </span>
      ))}
    </span>
  );
}

export function RulesModelTitle({
  sheet,
  model,
  publishedPortraits
}: {
  sheet: ArtSheet & { models: { name: string }[] };
  model: { name: string; baseSize?: string };
  publishedPortraits?: ReactNode;
}) {
  const { values } = useConfiguration();
  const role = model.name;
  const key = sheet.factionSlug + '/' + sheet.slug;
  const visible =
    values[`headings:${key}`] !== 'hide' &&
    values[`layout:${key}`] !== 'single' &&
    (!values[`roles:${key}`] || values[`roles:${key}`].split('|').includes(role));
  const portraits = visible && sheet.factionSlug === 'orks' && frames[sheet.slug + '/' + role];
  return (
    <span className="flex min-w-0 flex-wrap items-center gap-2" data-testid="rules-model">
      <span className="flex min-w-0 items-center gap-2 [overflow-wrap:anywhere]">
        <ModelGlyph
          faction={sheet.factionSlug}
          role={role}
          unitName={sheet.name}
          roles={sheet.models.map((m) => m.name)}
        />
        {values[`label:${key}/${role}`] ?? role}
        {model.baseSize && (
          <span className="text-xs text-subtle capitalize">[{model.baseSize}]</span>
        )}
      </span>
      {visible &&
        (assetsById.get(values[`image:${key}/${role}`])?.file ? (
          <span className="rules-portraits flex flex-wrap gap-1 empty:hidden">
            <ModelPortrait sheet={sheet} role={role} modelKey={role} hideFallback interactive />
          </span>
        ) : (
          (publishedPortraits ??
          (portraits && (
            <span className="rules-portraits flex flex-wrap gap-1 empty:hidden">
              {portraits.map((_, index) => (
                <ModelPortrait
                  key={index}
                  sheet={sheet}
                  role={role}
                  modelKey={role + ' ' + (index + 1)}
                  hideFallback
                  interactive
                />
              ))}
            </span>
          )))
        ))}
    </span>
  );
}
