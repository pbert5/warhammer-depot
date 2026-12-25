import { useRef, useState, type ReactNode } from 'react';
import { Layers, Maximize2 } from 'lucide-react';
import { PhotoDialog } from '@/unit-art/photo-dialog';
import { UnitArtFallback } from '@/unit-art/art-fallback';
import catalogue from './catalogue.json';

type EpicPhoto = {
  label: string;
  kind: 'photo' | 'proxy' | 'representative';
  views: number;
};

type Manifest = {
  photos: Record<string, EpicPhoto>;
  profiles: Record<string, string>;
  detachments: Record<string, string>;
  choices: Record<string, string>;
};

const manifests = import.meta.glob<Manifest>('../unit-art/epic/*/portraits.json', {
  eager: true,
  import: 'default'
});
const slug = (faction: string) => faction.toLowerCase();
const manifestFor = (faction: string) =>
  manifests[`../unit-art/epic/${slug(faction)}/portraits.json`];

export function epicPhotoFor(
  faction: string,
  kind: 'profile' | 'detachment' | 'choice',
  key: string
) {
  const manifest = manifestFor(faction);
  const records =
    manifest?.[kind === 'profile' ? 'profiles' : kind === 'detachment' ? 'detachments' : 'choices'];
  const choiceKey = kind === 'choice' ? key.replace('/Support<sup>1</sup>/', '/Support/') : key;
  const id = records?.[choiceKey];
  const photo = id && manifest?.photos[id];
  if (!id || !photo) return undefined;
  const base = `/epic-art/${slug(faction)}`;
  const views = Array.from({ length: photo.views }, (_, index) => ({
    thumbnail: `${base}/thumbs/${id}.${index + 1}.webp`,
    full: `${base}/large/${id}.${index + 1}.webp`
  }));
  return { photo, views, faction };
}

export const epicFactionForTemplate = (template: string) =>
  catalogue.detachments.find((detachment) => detachment.id === template)?.faction;

export function epicFactionPhoto(faction: string) {
  const template = catalogue.detachments.find((detachment) => detachment.faction === faction);
  return template && epicPhotoFor(faction, 'detachment', template.id);
}

export function EpicPortrait({
  asset,
  name,
  className,
  fallback
}: {
  asset?: ReturnType<typeof epicPhotoFor>;
  name: string;
  className: string;
  fallback?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [failedThumbnail, setFailedThumbnail] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  const fallbackArt = fallback === undefined ? (
    <UnitArtFallback faction={asset?.faction ?? 'epic'} name={name} className={`grid ${className} shrink-0 place-items-center rounded-md border border-border-subtle bg-surface-muted`} />
  ) : fallback;
  if (!asset) return fallbackArt;
  const { photo, views } = asset;
  const { thumbnail } = views[0];
  const kindLabel = { proxy: 'Proxy miniature', representative: 'Representative photo' };
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`focus-ring-primary group/epic-photo relative block shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-border-subtle bg-surface-muted ${className}`}
        aria-label={`Enlarge photo of ${name}`}
        aria-haspopup="dialog"
        title={
          views.length > 1 ? `View ${views.length} photos of ${name}` : `Enlarge photo of ${name}`
        }
        onClick={() => setOpen(true)}
      >
        {failedThumbnail !== thumbnail && (
          <img
            src={thumbnail}
            alt={photo.label}
            width={224}
            height={224}
            loading="lazy"
            decoding="async"
            className="size-full object-contain"
            onError={() => setFailedThumbnail(thumbnail)}
          />
        )}
        {failedThumbnail === thumbnail && fallbackArt}
        <span className="absolute bottom-0.5 right-0.5 rounded-xs bg-black/70 p-0.5 text-white opacity-80 group-hover/epic-photo:opacity-100 group-focus-visible/epic-photo:opacity-100">
          {views.length > 1 ? (
            <Layers size={12} aria-hidden />
          ) : (
            <Maximize2 size={12} aria-hidden />
          )}
        </span>
      </button>
      {open && (
        <PhotoDialog
          testId="epic-photo-dialog"
          closeLabel="Close photo"
          dismiss={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
          photos={views.map((view) => ({
            name,
            image: (
              <figure className="grid gap-2 p-2">
                <EpicFullImage key={view.full} {...view} label={photo.label} />
                <figcaption className="flex flex-wrap items-baseline gap-x-2 gap-y-1 px-2 pb-1 text-xs text-muted">
                  {photo.kind !== 'photo' && (
                    <span className="font-semibold">{kindLabel[photo.kind]}</span>
                  )}
                  <span>{photo.label}</span>
                </figcaption>
              </figure>
            )
          }))}
        />
      )}
    </>
  );
}

function EpicFullImage({
  thumbnail,
  full,
  label
}: {
  thumbnail: string;
  full: string;
  label: string;
}) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const [thumbFailed, setThumbFailed] = useState(false);
  const imageClass =
    'col-start-1 row-start-1 aspect-square max-h-[max(8rem,calc(94dvh-14rem))] w-full object-contain';
  return (
    <div className="grid min-w-0 items-center">
      {status !== 'loaded' && !thumbFailed && (
        <img
          src={thumbnail}
          alt={label}
          width={320}
          height={320}
          className={imageClass}
          onError={() => setThumbFailed(true)}
        />
      )}
      {status !== 'failed' && (
        <img
          src={full}
          alt={label}
          width={320}
          height={320}
          className={status === 'loading' ? imageClass + ' invisible' : imageClass}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('failed')}
        />
      )}
      {status === 'failed' && thumbFailed && (
        <p className="p-4 text-sm text-muted" role="status">
          Photo unavailable.
        </p>
      )}
    </div>
  );
}
