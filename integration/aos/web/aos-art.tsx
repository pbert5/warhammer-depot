import { useRef, useState, type ReactNode } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from '@/unit-art/photo-dialog';
import { UnitArtFallback } from '@/unit-art/art-fallback';

export type AosPhoto = {
  source: string;
  label: string;
  width: number;
  height: number;
};
type Mapping = { id: string; representative?: boolean };
type Manifest = {
  photos: Record<string, AosPhoto>;
  factions: Record<string, Mapping>;
  units: Record<string, Mapping>;
  options: Record<string, Mapping>;
};

// The private catalogue is deliberately optional: public/dev installs simply render
// the existing glyphs and cards when the private art package is not present.
const manifests = import.meta.glob<Manifest>('../unit-art/aos/runtime.json', {
  eager: true,
  import: 'default'
});
const manifest = Object.values(manifests)[0];

export function aosPhotoFor(
  kind: 'faction' | 'unit' | 'option',
  faction: string,
  name?: string,
  field?: string
) {
  if (!manifest) return undefined;
  const records = manifest[kind === 'faction' ? 'factions' : kind === 'unit' ? 'units' : 'options'];
  const key =
    kind === 'faction'
      ? faction
      : kind === 'unit'
        ? `${faction}/${name ?? ''}`
        : `${faction}/${field}/${name ?? ''}`;
  const mapping =
    records[key] ?? (kind === 'option' ? records[`*/${field}/${name ?? ''}`] : undefined);
  const photo = mapping && manifest.photos[mapping.id];
  if (!mapping || !photo) return undefined;
  return {
    photo,
    representative: Boolean(mapping.representative),
    thumbnail: `/aos-art/thumbs/${mapping.id}.webp`,
    full: `/aos-art/large/${mapping.id}.webp`
  };
}

export function AosPortrait({
  asset,
  name,
  className = 'size-12',
  fallback
}: {
  asset?: ReturnType<typeof aosPhotoFor>;
  name: string;
  className?: string;
  fallback?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [failedThumbnail, setFailedThumbnail] = useState<string>();
  const trigger = useRef<HTMLButtonElement>(null);
  const fallbackArt = fallback === undefined ? (
    <UnitArtFallback faction="aos" name={name} className={`grid ${className} shrink-0 place-items-center rounded-md border border-border-subtle bg-surface-muted`} />
  ) : fallback;
  if (!asset) return fallbackArt;
  const { photo, thumbnail } = asset;
  const failed = failedThumbnail === thumbnail;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`focus-ring-primary group/aos-photo relative block shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-border-subtle bg-stone-50 ${className}`}
        aria-label={`Enlarge photo of ${name}`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        {!failed && (
          <img
            src={thumbnail}
            alt={photo.label}
            width={photo.width}
            height={photo.height}
            loading="lazy"
            decoding="async"
            className="size-full object-contain"
            onError={() => setFailedThumbnail(thumbnail)}
          />
        )}
        {failed && (
          <>
            {fallbackArt}
            <span className="sr-only" role="status">No preview</span>
          </>
        )}
        <span className="absolute right-0.5 bottom-0.5 rounded-xs bg-black/70 p-0.5 text-white opacity-80 group-hover/aos-photo:opacity-100 group-focus-visible/aos-photo:opacity-100">
          <Maximize2 size={12} aria-hidden />
        </span>
      </button>
      {open && (
        <PhotoDialog
          testId="aos-photo-dialog"
          closeLabel="Close photo"
          dismiss={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
          photos={[{ name, image: <AosFullImage key={asset.full} asset={asset} /> }]}
        />
      )}
    </>
  );
}

function AosFullImage({ asset }: { asset: NonNullable<ReturnType<typeof aosPhotoFor>> }) {
  const { photo, thumbnail, full, representative } = asset;
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const [previewFailed, setPreviewFailed] = useState(false);
  const [zoom, setZoom] = useState(false);
  return (
    <figure className="grid min-w-0 gap-2 p-2">
      <div className="grid max-h-[70dvh] min-w-0 overflow-auto rounded-sm bg-stone-50">
        {status !== 'loaded' && !previewFailed && (
          <img
            src={thumbnail}
            alt={photo.label}
            width={photo.width}
            height={photo.height}
            onError={() => setPreviewFailed(true)}
            className="col-start-1 row-start-1 max-h-[70dvh] w-full object-contain"
          />
        )}
        {status !== 'failed' && (
          <button
            type="button"
            aria-label={zoom ? 'Fit photo to screen' : 'Zoom in on photo'}
            disabled={status !== 'loaded'}
            onClick={() => setZoom(!zoom)}
            className={`focus-ring-primary col-start-1 row-start-1 min-w-0 ${zoom ? 'cursor-zoom-out' : 'cursor-zoom-in'} ${status === 'loading' ? 'invisible' : ''}`}
          >
            <img
              src={full}
              alt={photo.label}
              width={photo.width}
              height={photo.height}
              className={zoom ? 'mx-auto max-w-none' : 'max-h-[70dvh] w-full object-contain'}
              onLoad={() => setStatus('loaded')}
              onError={() => setStatus('failed')}
            />
          </button>
        )}
      </div>
      {status === 'failed' && (
        <p className="px-2 text-sm text-muted" role="status">
          {previewFailed
            ? 'Photo unavailable.'
            : 'The large photo is unavailable. Showing the thumbnail.'}
        </p>
      )}
      <figcaption className="flex flex-wrap items-baseline gap-x-2 gap-y-1 px-2 pb-1 text-xs text-muted">
        {representative && <span className="font-semibold">Representative photo</span>}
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
  );
}
