import { useState, type ReactNode } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from '@/unit-art/photo-dialog';
import { UnitArtFallback } from '@/unit-art/art-fallback';
import catalogue from './catalogue.json';
import pictures from './pictures.json';
import { goliathPhotos, type Plate } from './goliath-art';

const files = import.meta.glob<string>('../unit-art/necromunda/photos/*.{jpg,png,webp}', {
  eager: true,
  query: '?no-inline',
  import: 'default'
});
const entries = new Map(Object.entries(pictures));
const equipmentPhotos = new Map(
  Object.entries(pictures)
    .filter(([name]) => !name.includes('/'))
    .map(([name, photo]) => [name.toLowerCase(), photo])
);

type PictureEntry = { caption: string; file: string; representative?: boolean };

function pictureFor(name: string, house?: string): PictureEntry | undefined {
  if (!house) return entries.get(name) ?? equipmentPhotos.get(name.toLowerCase());
  // This image is a weapon reference, never a portrait of the hired gun.
  if (name === 'Arbelesta Raen Catallus') return undefined;
  const exact = entries.get(house + '/' + name);
  if (exact) return exact;
  const preset =
    catalogue.fighters.find((f: { name: string; house: string }) => f.name === name && f.house === house);
  // The N26 catalogue is merged at runtime in the parent app. Keep unknown
  // house fighter names representative rather than borrowing another fighter's
  // exact image; equipment still resolves through its own unqualified path.
  if (!preset && equipmentPhotos.has(name.toLowerCase())) return;
  if (!preset && house === 'Hired Guns') return;
  const representative = entries.get(house);
  return representative && { ...representative, representative: true };
}

export function pictureSeries(name: string, house?: string) {
  const plates = goliathPhotos(name, house);
  if (plates) return plates;
  const photo = pictureFor(name, house);
  return photo ? [photo] : [];
}

function asset(plate: Plate) {
  return files['../unit-art/necromunda/photos/' + plate.file];
}

const sizes = {
  reference: 'h-20 w-24 sm:h-28 sm:w-36',
  portrait: 'size-16 sm:size-20',
  item: 'size-10',
  cover: 'aspect-[4/3] w-full',
  gang: 'h-20 w-24 sm:w-32',
  preview: 'h-32 w-full',
  fighter: 'h-32 w-28 sm:h-36 sm:w-32',
  diagram: 'h-24 w-full',
  scene: 'aspect-[16/9] w-full',
  banner: 'absolute inset-0 size-full'
};

export function Picture({
  name,
  house,
  size = 'reference',
  interactive = true,
  customPhoto,
  fallback
}: {
  name: string;
  house?: string;
  size?: keyof typeof sizes;
  interactive?: boolean;
  customPhoto?: string;
  fallback?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState('');
  const photos: { caption: string; src: string; representative: boolean }[] = customPhoto
    ? [{ caption: name, src: customPhoto, representative: false }]
    : pictureSeries(name, house)
        .map((p) => ({
          caption: p.caption,
          src: asset(p),
          representative: 'representative' in p && Boolean(p.representative)
        }))
        .filter((p) => p.src);
  const photo = photos[0];
  const fallbackArt = fallback === undefined ? (
    <UnitArtFallback faction="necromunda" name={name} className={`grid ${sizes[size]} shrink-0 place-items-center rounded-sm border border-border-subtle bg-surface-muted`} />
  ) : fallback;
  if (!photo || failed === photo.src) return <>{fallbackArt}</>;
  const art = size === 'scene' || size === 'banner';
  const frame =
    (art ? 'bg-stone-950 ' : 'unit-photo-frame ') +
    (size === 'banner' ? '' : 'relative ') +
    'block shrink-0 overflow-hidden rounded-sm ' +
    sizes[size];
  const thumb = (
    <img
      src={photo.src}
      alt={interactive ? photo.caption : ''}
      className={art ? 'size-full object-cover object-[50%_71%]' : 'size-full object-contain'}
      loading={size === 'banner' ? 'eager' : 'lazy'}
      onError={() => setFailed(photo.src)}
    />
  );
  if (!interactive) return <span className={frame}>{thumb}</span>;
  return (
    <>
      <button
        type="button"
        className={frame + ' focus-ring-primary cursor-zoom-in'}
        aria-label={'Enlarge photo for ' + name}
        onClick={() => setOpen(true)}
      >
        {thumb}
        {photo.representative && size !== 'item' && (
          <span className="absolute left-0 top-0 rounded-br-sm bg-black/75 px-1 text-[10px] font-semibold text-white">
            House photo
          </span>
        )}
        {size !== 'item' && (
          <span className="absolute right-1 bottom-1 flex items-center gap-1 rounded-xs bg-black/75 px-1 py-1 text-xs font-bold text-white">
            {photos.length > 1 && photos.length}
            <Maximize2 aria-hidden="true" size={13} />
          </span>
        )}
      </button>
      {open && (
        <PhotoDialog
          testId="necromunda-photo-dialog"
          closeLabel="Close photo"
          dismiss={() => setOpen(false)}
          photos={photos.map(({ caption, src }) => ({
            name: caption,
            image: (
              <figure className={art ? 'bg-stone-950' : 'unit-photo-frame'}>
                <img src={src} alt={caption} className="max-h-[70dvh] w-full object-contain" />
                {photos.find((photo) => photo.src === src)?.representative && (
                  <figcaption className="p-2 text-xs font-semibold text-muted">Representative photo · {caption}</figcaption>
                )}
              </figure>
            )
          }))}
        />
      )}
    </>
  );
}
