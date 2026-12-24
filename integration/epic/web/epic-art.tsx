import { useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from '@/unit-art/photo-dialog';
import catalogue from './catalogue.json';

type EpicPhoto = {
  source: string;
  label: string;
  kind: 'photo' | 'proxy' | 'representative';
  width: number;
  height: number;
};

type Manifest = {
  photos: Record<string, EpicPhoto>;
  profiles: Record<string, string>;
  detachments: Record<string, string>;
  choices: Record<string, string>;
};

const manifests = import.meta.glob<Manifest>('../unit-art/epic/*/catalogue.json', {
  eager: true,
  import: 'default'
});
const slug = (faction: string) => faction.toLowerCase();
const manifestFor = (faction: string) => manifests[`../unit-art/epic/${slug(faction)}/catalogue.json`];

export function epicPhotoFor(
  faction: string,
  kind: 'profile' | 'detachment' | 'choice',
  key: string
) {
  const manifest = manifestFor(faction);
  const records = manifest?.[kind === 'profile' ? 'profiles' : kind === 'detachment' ? 'detachments' : 'choices'];
  const choiceKey = kind === 'choice' ? key.replace('/Support<sup>1</sup>/', '/Support/') : key;
  const id = records?.[choiceKey];
  const photo = id && manifest?.photos[id];
  if (!id || !photo) return undefined;
  const base = `/epic-art/${slug(faction)}`;
  return {
    photo,
    thumbnail: `${base}/thumbs/${id}.webp`,
    full: `${base}/large/${id}.webp`
  };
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
  className
}: {
  asset?: ReturnType<typeof epicPhotoFor>;
  name: string;
  className: string;
}) {
  const [open, setOpen] = useState(false);
  const [failedThumbnail, setFailedThumbnail] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  if (!asset) return null;
  const { photo, thumbnail } = asset;
  const kindLabel = { proxy: 'Proxy miniature', representative: 'Representative photo' };
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`focus-ring-primary group/epic-photo relative block shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-border-subtle bg-surface-muted ${className}`}
        aria-label={`Enlarge photo of ${name}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {failedThumbnail !== thumbnail && (
          <img
            src={thumbnail}
            alt={photo.label}
            width={photo.width}
            height={photo.height}
            loading="lazy"
            decoding="async"
            className={photo.width > 2.5 * photo.height
              ? 'size-full object-cover'
              : 'size-full object-contain'}
            onError={() => setFailedThumbnail(thumbnail)}
          />
        )}
        <span className="absolute bottom-0.5 right-0.5 rounded-xs bg-black/70 p-0.5 text-white opacity-80 group-hover/epic-photo:opacity-100 group-focus-visible/epic-photo:opacity-100">
          <Maximize2 size={12} aria-hidden />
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
          photos={[{
            name,
            image: (
              <figure className="grid gap-2 p-2">
                <EpicFullImage key={asset.full} asset={asset} />
                <figcaption className="flex flex-wrap items-baseline gap-x-2 gap-y-1 px-2 pb-1 text-xs text-muted">
                  {photo.kind !== 'photo' && (
                    <span className="font-semibold">{kindLabel[photo.kind]}</span>
                  )}
                  <span>{photo.label}</span>
                  <a
                    className="focus-ring-primary font-semibold text-accent underline"
                    href={photo.source}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Source
                  </a>
                </figcaption>
              </figure>
            )
          }]}
        />
      )}
    </>
  );
}

function EpicFullImage({ asset }: { asset: NonNullable<ReturnType<typeof epicPhotoFor>> }) {
  const { photo, thumbnail, full } = asset;
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const [thumbFailed, setThumbFailed] = useState(false);
  const imageClass = 'col-start-1 row-start-1 max-h-[70dvh] w-full object-contain';
  return (
    <div className="grid min-w-0 items-center">
      {status !== 'loaded' && !thumbFailed && (
        <img
          src={thumbnail}
          alt={photo.label}
          width={photo.width}
          height={photo.height}
          className={imageClass}
          onError={() => setThumbFailed(true)}
        />
      )}
      {status !== 'failed' && (
        <img
          src={full}
          alt={photo.label}
          width={photo.width}
          height={photo.height}
          className={status === 'loading' ? imageClass + ' invisible' : imageClass}
          onLoad={() => setStatus('loaded')}
          onError={() => setStatus('failed')}
        />
      )}
      {status === 'failed' && thumbFailed && (
        <p className="p-4 text-sm text-muted" role="status">Photo unavailable.</p>
      )}
    </div>
  );
}
