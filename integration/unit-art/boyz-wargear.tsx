import { Fragment, useState } from 'react';
import { CollapsibleSection } from '@/components/ui';
import { WeaponIcon } from '@/weapon-icons/weapon-icon';
import { ModelPortrait } from './model-glyph';
import { PublishedReferencePortrait } from './model-photo-gallery';
import { PortraitPhoto, type CroppedPortrait, type PortraitCrop } from './portrait-photo';

const sources = import.meta.glob<string>('./large/orks/boyz-wargear-*.{jpg,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
});

type Photo = { file: string; crop: PortraitCrop; clipPath?: string; detail?: string };
type Loadout = { gear: string; photos: Photo[] };
type ArtSheet = { factionSlug: string; slug: string };

const nob = 'nob.jpg';
const specials = 'specials.jpg';
const kombiRokkit = 'kombi-rokkit.webp';
const kustomShoota = 'kustom-shoota.webp';

const powerKlaw: Photo = { file: nob, crop: [367, 429, 257, 242], detail: 'Power Klaw' };

const groups: { role: string; loadouts: Loadout[] }[] = [
  {
    role: 'Boy',
    loadouts: [
      { gear: 'Shoota', photos: [{ file: 'shoota.webp', crop: [364, 67, 275, 415] }] },
      {
        gear: 'Big Shoota',
        photos: [{
          file: specials,
          crop: [352, 253, 365, 443],
          clipPath: 'polygon(0 0, 77% 0, 77% 43%, 100% 43%, 100% 100%, 0 100%)'
        }]
      },
      { gear: 'Rokkit Launcha', photos: [{ file: specials, crop: [12, 113, 335, 423] }] },
      { gear: 'Burna', photos: [{ file: specials, crop: [633, 9, 336, 430] }] }
    ]
  },
  {
    role: 'Nob',
    loadouts: [
      {
        gear: 'Kustom Choppa + Kombi-skorcha',
        photos: [
          { file: nob, crop: [654, 470, 325, 409], detail: 'Kustom Choppa' },
          { file: nob, crop: [63, 542, 187, 272], detail: 'Kombi-skorcha' }
        ]
      },
      {
        gear: 'Kustom Choppa + Kombi-rokkit',
        photos: [{
          file: kombiRokkit,
          crop: [202, 12, 494, 494],
          clipPath: 'polygon(0 0, 100% 0, 100% 70%, 95% 70%, 95% 100%, 16% 100%, 16% 70%, 0 70%)'
        }]
      },
      {
        gear: 'Kustom Choppa + Kustom Shoota',
        photos: [{
          file: kustomShoota,
          crop: [218, 1, 499, 538],
          clipPath: 'polygon(0 0, 100% 0, 100% 75%, 82% 75%, 74% 95%, 74% 100%, 19% 100%, 19% 56%, 0 56%)'
        }]
      },
      {
        gear: 'Power Klaw + Kombi-skorcha',
        photos: [{
          file: nob,
          crop: [39, 99, 585, 813],
          clipPath: 'polygon(0 0, 84% 0, 84% 44%, 100% 44%, 100% 100%, 0 100%)'
        }]
      },
      {
        gear: 'Power Klaw + Kombi-rokkit',
        photos: [powerKlaw, { file: kombiRokkit, crop: [206, 36, 190, 245], detail: 'Kombi-rokkit' }]
      },
      {
        gear: 'Power Klaw + Kustom Shoota',
        photos: [powerKlaw, { file: kustomShoota, crop: [212, 113, 203, 189], detail: 'Kustom Shoota' }]
      },
      { gear: 'Big Choppa', photos: [{ file: nob, crop: [538, 22, 441, 428] }] }
    ]
  }
];

function sourceFor({ file }: Photo) {
  return sources[`./large/orks/boyz-wargear-${file}`];
}

function wargearPortrait(photo: Photo, label: string): CroppedPortrait | undefined {
  const src = sourceFor(photo);
  if (!src) return undefined;
  return { src, imageWidth: 1000, crop: photo.crop, clipPath: photo.clipPath, name: label };
}

const galleryGroups = groups.map(({ role, loadouts }) => ({
  role,
  loadouts: loadouts.map(({ gear, photos }) => ({
    gear,
    portraits: photos.map((photo) => {
      const name = `${role} with ${gear}`;
      return wargearPortrait(photo, photo.detail ? `${name} — ${photo.detail} reference` : name);
    })
  }))
}));
const gallerySeries = galleryGroups
  .flatMap(({ loadouts }) => loadouts.flatMap(({ portraits }) => portraits))
  .filter((portrait) => portrait !== undefined);

function isBoyz(sheet: ArtSheet) {
  return sheet.factionSlug === 'orks' && sheet.slug === 'boyz';
}

const weaponDetails: Record<string, Photo> = {
  'Big Shoota': { file: specials, crop: [368, 439, 301, 185] },
  'Rokkit Launcha': { file: specials, crop: [16, 300, 324, 155] },
  Burna: { file: specials, crop: [640, 224, 312, 163] },
  'Power Klaw': powerKlaw,
  'Kustom Choppa': { file: nob, crop: [654, 470, 325, 409] },
  'Kombi-skorcha': { file: nob, crop: [63, 542, 187, 272] },
  'Kombi-rokkit': { file: kombiRokkit, crop: [206, 36, 190, 245] },
  'Kustom Shoota': { file: kustomShoota, crop: [212, 113, 203, 189] }
};

function ReferencePhoto({ photo, label, fallback = null }: {
  photo: Photo;
  label: string;
  fallback?: React.ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  const portrait = wargearPortrait(photo, label);
  if (!portrait || failed) return fallback;

  return (
    <PortraitPhoto
      portrait={portrait}
      alt={label}
      onError={() => setFailed(true)}
    />
  );
}

export function WeaponReferencePortrait({ sheet, weapon }: { sheet: ArtSheet; weapon: string }) {
  const fallback = <PublishedReferencePortrait sheet={sheet} reference={{ weapon }} />;
  if (!isBoyz(sheet)) return fallback;
  const detail = Object.hasOwn(weaponDetails, weapon) ? weaponDetails[weapon] : undefined;
  const photo = detail ?? groups.flatMap((group) => group.loadouts)
    .find(({ gear }) => gear === weapon)?.photos[0];
  return photo ? <ReferencePhoto key={weapon} photo={photo} label={weapon} fallback={fallback} /> : fallback;
}

export function ModelReferencePortrait({ sheet, role, modelKey = role, weapons = [] }: {
  sheet: ArtSheet;
  role: string;
  modelKey?: string;
  weapons?: string[];
}) {
  const fallback = (
    <PublishedReferencePortrait
      sheet={sheet}
      reference={{ role, weapons }}
      fallback={<ModelPortrait sheet={sheet} role={role} modelKey={modelKey} alt={role} hideFallback />}
    />
  );
  const loadouts = isBoyz(sheet) ? groups.find((group) => group.role === role)?.loadouts : undefined;
  const matches = loadouts?.filter(({ gear }) => {
    const pieces = gear.split(' + ');
    return (role === 'Boy' || weapons.length === pieces.length) &&
      pieces.every((piece) => weapons.includes(piece));
  });
  const loadout = matches?.length === 1 ? matches[0] : undefined;
  // Some combinations only have separate closeups. Use the role portrait for those.
  if (!loadout || loadout.photos.length !== 1) return fallback;

  return (
    <ReferencePhoto
      key={loadout.gear}
      photo={loadout.photos[0]}
      label={`${role} with ${loadout.gear}`}
      fallback={fallback}
    />
  );
}

function WargearPortrait({ portrait }: { portrait?: CroppedPortrait }) {
  const [failed, setFailed] = useState(false);
  if (!portrait || failed) return <span className="text-xs text-muted">Photo unavailable</span>;

  return (
    <PortraitPhoto
      portrait={portrait}
      series={gallerySeries}
      interactive
      onError={() => setFailed(true)}
    />
  );
}

export function BoyzWargear({ sheet }: { sheet: ArtSheet }) {
  if (!isBoyz(sheet) || !Object.keys(sources).length) {
    return null;
  }

  return (
    <CollapsibleSection title="Wargear portraits" dataTestId="wargear-portraits">
      <div className="flex flex-col gap-3">
        {galleryGroups.map(({ role, loadouts }) => (
          <div key={role}>
            <h4 className="mb-2 text-sm font-semibold">{role}</h4>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-5">
              {loadouts.map(({ gear, portraits }) => (
                <li key={gear} className="min-w-0 rounded-md border border-border-subtle p-1.5">
                  <div className={portraits.length === 1 ? 'aspect-square' : 'grid aspect-square grid-cols-2 items-center gap-1'}>
                    {portraits.map((portrait, index) => (
                      <div key={index} className="aspect-square min-w-0">
                        <WargearPortrait portrait={portrait} />
                      </div>
                    ))}
                  </div>
                  <div className="mt-1 break-words text-xs font-medium">
                    {gear.split(' + ').map((weapon, index) => (
                      <Fragment key={weapon}>
                        {index > 0 && ' + '}
                        <WeaponIcon name={weapon} />
                        {weapon}
                      </Fragment>
                    ))}
                  </div>
                  {portraits.length > 1 && <div className="text-xs text-muted">Two reference photos</div>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </CollapsibleSection>
  );
}
