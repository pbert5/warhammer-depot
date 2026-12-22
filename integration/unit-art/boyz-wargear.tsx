import { Fragment, useState } from 'react';
import { CollapsibleSection } from '@/components/ui';
import { WeaponIcon } from '@/weapon-icons/weapon-icon';
import { PortraitPhoto, type PortraitCrop } from './portrait-photo';

const sources = import.meta.glob<string>('./large/orks/boyz-wargear-*.{jpg,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
});

type Photo = { file: string; crop: PortraitCrop; clipPath?: string; detail?: string };
type Loadout = { gear: string; photos: Photo[] };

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

function WargearPortrait({ photo, name }: { photo: Photo; name: string }) {
  const [failed, setFailed] = useState(false);
  const src = sourceFor(photo);
  if (!src || failed) return <span className="text-xs text-muted">Photo unavailable</span>;

  return (
    <PortraitPhoto
      src={src}
      imageWidth={1000}
      crop={photo.crop}
      clipPath={photo.clipPath}
      name={photo.detail ? `${name} — ${photo.detail} reference` : name}
      interactive
      onError={() => setFailed(true)}
    />
  );
}

export function BoyzWargear({ sheet }: { sheet: { factionSlug: string; slug: string } }) {
  if (sheet.factionSlug !== 'orks' || sheet.slug !== 'boyz' || !Object.keys(sources).length) {
    return null;
  }

  return (
    <CollapsibleSection title="Wargear portraits" dataTestId="wargear-portraits">
      <div className="flex flex-col gap-3">
        {groups.map(({ role, loadouts }) => (
          <div key={role}>
            <h4 className="mb-2 text-sm font-semibold">{role}</h4>
            <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 xl:grid-cols-5">
              {loadouts.map(({ gear, photos }) => (
                <li key={gear} className="min-w-0 rounded-md border border-border-subtle p-1.5">
                  <div className={photos.length === 1 ? 'aspect-square' : 'grid aspect-square grid-cols-2 items-center gap-1'}>
                    {photos.map((photo) => (
                      <div key={photo.detail ?? photo.file} className="aspect-square min-w-0">
                        <WargearPortrait photo={photo} name={`${role} with ${gear}`} />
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
                  {photos.length > 1 && <div className="text-xs text-muted">Two reference photos</div>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </CollapsibleSection>
  );
}
