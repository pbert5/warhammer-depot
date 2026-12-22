import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Maximize2, X } from 'lucide-react';
import { factionGlyphs } from './faction-glyphs';

// Cut-out eyes and jaws keep the faces readable in a single text colour.
const orks = {
  boy: 'M4 9 10 3 22 3 28 9 31 7 29 15 24 18 23 21 9 21 8 18 3 15 1 7Z M7 10 14 13 12 16 8 15Z M25 10 18 13 20 16 24 15Z M16 15 13 19H19Z M3 17 11 25 13 22 16 26 19 22 21 25 29 17 26 27 22 30H10L6 27Z',
  nob: 'M1 1 9 9 7 16 2 12Z M31 1 23 9 25 16 30 12Z M8 16 11 5 21 5 24 16 21 20H11Z M11 11 15 13 14 16 10 15Z M21 11 17 13 18 16 22 15Z M3 16 10 23 12 21 16 25 20 21 22 23 29 16 28 28 24 31H8L4 28Z M8 26H11V29H8Z M21 26H24V29H21Z',
  grot: 'M1 5 10 10 16 5 22 10 31 5 27 16 23 17 21 24 16 29 11 24 9 17 5 16Z M8 12 15 15 11 18Z M24 12 17 15 21 18Z M16 15 13 22 17 24Z',
  mek: 'M2 8 6 8 6 4 11 4 11 7 14 7 14 2 20 2 20 7 23 7 23 4 28 4 28 10 31 10 31 17 26 20 23 27 19 27 19 22 13 22 13 27 9 27 6 20 2 18Z M5 11H14L12 17H7Z M18 14a5 5 0 1 0 10 0 5 5 0 1 0-10 0 M21 14a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  squig:
    'M1 16Q3 2 17 3Q30 4 31 19L28 28 23 31H9L3 27Z M6 11 14 12 10 15Z M26 11 18 12 22 15Z M4 17 9 24 12 17 16 23 20 17 23 24 28 17 25 28 20 25 16 29 12 25 7 28Z'
};

function orkFace(role: string) {
  if (/nob|boss|kaptin|runtherd|ghazghkull/i.test(role)) return 'nob';
  if (/grot|gretchin/i.test(role)) return 'grot';
  if (/mek|spanner/i.test(role)) return 'mek';
  if (/squig/i.test(role)) return 'squig';
  return 'boy';
}

type GlyphProps = {
  faction: string;
  role: string;
  roles?: string[];
  size?: number | string;
};

const leader =
  /\b(sergeant|champion|captain|leader|commander|superior|exarch|sybarite|alpha|shas[’']ui)\b/i;
const generic = 'M16 2a8 8 0 1 1 0 16 8 8 0 1 1 0-16M2 30Q2 20 16 20T30 30Z';

export function ModelGlyph({ faction, role, roles = [], size = 20 }: GlyphProps) {
  const face = faction === 'orks' ? orkFace(role) : null;
  const path = face
    ? orks[face]
    : Object.hasOwn(factionGlyphs, faction)
      ? factionGlyphs[faction]
      : generic;
  // Derive distinctions from the whole unit, including casualties. Leaders
  // wear a chevron. Mark additional roles sharing the same face.
  const commander = !face && (roles.length ? roles : [role]).find((name) => leader.test(name));
  const command = role === commander;
  const index = roles
    .filter((name) => (face ? orkFace(name) === face : name !== commander))
    .indexOf(role);
  const marked = command || index > 0;
  return (
    <svg
      className="model-glyph inline-block shrink-0 align-middle"
      data-glyph={face ? 'ork-' + face : faction}
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        d={path}
        fillRule="evenodd"
        transform={marked ? 'translate(3 7) scale(.8)' : undefined}
      />
      {command ? (
        <path d="M3 5 16 0 29 5V10L16 5 3 10Z" />
      ) : (
        index > 0 && (
          <g transform="translate(16 4)">
            {index <= 3 ? (
              Array.from({ length: index }, (_, i) => (
                <circle key={i} cx={(i - (index - 1) / 2) * 8} r="3" />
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
const photos = import.meta.glob<string>('./large/orks/{boyz,beast-snagga-boyz,nobz,gretchin}.jpg', {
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

function PortraitPhoto({
  src,
  frame,
  name,
  interactive,
  onError
}: {
  src: string;
  frame: Frame;
  name: string;
  interactive: boolean;
  onError?: () => void;
}) {
  const [left, top, side] = frame;
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const percent = (pixels: number) => (100 * pixels) / side + '%';
  const crop = (large = false) => (
    <span className="unit-photo-frame relative block size-full overflow-hidden">
      <img
        alt={large ? `${name} portrait` : ''}
        src={src}
        className="absolute max-w-none"
        style={{
          width: percent(900),
          left: percent(-left),
          top: percent(-top)
        }}
        onError={onError}
      />
    </span>
  );

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
  }, [open]);

  const thumbnail = interactive ? (
    <button
      ref={trigger}
      type="button"
      className="group/portrait relative block size-full cursor-zoom-in rounded-md focus-ring-primary"
      aria-label={`Enlarge ${name} portrait`}
      aria-haspopup="dialog"
      onClick={(event) => {
        event.stopPropagation();
        setOpen(true);
      }}
    >
      {crop()}
      <span className="absolute bottom-0 right-0 rounded-sm bg-black/60 p-1 text-white opacity-0 group-hover/portrait:opacity-100 group-focus/portrait:opacity-100">
        <Maximize2 size={14} aria-hidden />
      </span>
    </button>
  ) : crop();

  return (
    <>
      {thumbnail}
      {open && createPortal(
        <dialog
          ref={dialog}
          data-testid="model-portrait-dialog"
          aria-label={`${name} portrait`}
          className="fixed inset-0 m-auto size-[min(92vw,80dvh,48rem)] max-w-none overflow-hidden rounded-lg border border-border-subtle bg-surface-elevated p-0 text-foreground shadow-xl backdrop:bg-black/75"
          onClose={(event) => {
            event.stopPropagation();
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
          onClick={(event) => {
            event.stopPropagation();
            if (event.target === event.currentTarget) dialog.current?.close();
          }}
        >
          <div className="flex items-center justify-between gap-3 py-1 pl-4 pr-1">
            <h2 className="min-w-0 text-base font-semibold leading-tight">{name}</h2>
            <button
              type="button"
              aria-label="Close portrait"
              className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-surface-muted focus-ring-primary"
              onClick={() => dialog.current?.close()}
            >
              <X size={22} aria-hidden />
            </button>
          </div>
          <div className="unit-photo-frame aspect-square max-h-[70dvh] w-full">{crop(true)}</div>
        </dialog>,
        document.body
      )}
    </>
  );
}

export function ModelPortrait({
  sheet,
  modelKey,
  role,
  roles,
  hideFallback = false,
  interactive = false,
  name
}: {
  sheet: { factionSlug: string; slug: string };
  modelKey: string;
  role: string;
  roles?: string[];
  hideFallback?: boolean;
  interactive?: boolean;
  name?: string;
}) {
  const [failed, setFailed] = useState<string>();
  const src = sheet.factionSlug === 'orks' && photos['./large/orks/' + sheet.slug + '.jpg'];
  const choices = frames[sheet.slug + '/' + role];
  if (!src || failed === src || !choices) {
    if (hideFallback) return null;
    return <ModelGlyph faction={sheet.factionSlug} role={role} roles={roles} size="80%" />;
  }
  const number = Number(modelKey.match(/ (\d+)$/)?.[1]) || 1;
  const [left, top, side] = choices[(number - 1) % choices.length];
  return (
    <PortraitPhoto
      src={src}
      frame={[left, top, side]}
      name={name ?? `${sheet.slug} ${role}`}
      interactive={interactive}
      onError={() => setFailed(src)}
    />
  );
}

// Catalogue summaries omit model profiles. Only show separate roles when
// the portrait index identifies them for this exact datasheet.
type ArtSheet = { factionSlug: string; slug: string; name: string };

export function CatalogueModels({ sheet }: { sheet: ArtSheet }) {
  const prefix = sheet.slug + '/';
  const roles =
    sheet.factionSlug === 'orks'
      ? Object.keys(frames)
          .filter((key) => key.startsWith(prefix))
          .map((key) => key.slice(prefix.length))
      : [];
  if (!roles.length) return <ModelGlyph faction={sheet.factionSlug} role={sheet.name} size={18} />;
  return (
    <span className="inline-flex flex-wrap items-center gap-2 align-middle">
      {roles.map((role) => (
        <span key={role} title={role} className="rules-portraits inline-flex items-center gap-1">
          <ModelGlyph faction={sheet.factionSlug} role={role} roles={roles} size={18} />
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
  const role = model.name;
  const portraits = sheet.factionSlug === 'orks' && frames[sheet.slug + '/' + role];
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
            />
          ))}
        </span>
      )}
    </span>
  );
}
