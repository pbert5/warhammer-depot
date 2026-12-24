import { useEffect, useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from '@/unit-art/photo-dialog';

export type AosPhoto = {
  source: string;
  original: string;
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
const manifests = import.meta.glob<Manifest>('../unit-art/aos/catalogue.json', {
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
  const key = kind === 'faction' ? faction : kind === 'unit' ? `${faction}/${name ?? ''}` : `${faction}/${field}/${name ?? ''}`;
  const mapping = records[key] ?? (kind === 'option' ? records[`*/${field}/${name ?? ''}`] : undefined);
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
  className = 'size-12'
}: {
  asset?: ReturnType<typeof aosPhotoFor>;
  name: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => setFailed(false), [asset?.thumbnail]);
  if (!asset) return null;
  const { photo, thumbnail } = asset;
  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={`focus-ring-primary group/aos-photo relative block shrink-0 cursor-zoom-in overflow-hidden rounded-md border border-border-subtle bg-surface-muted ${className}`}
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
            className={photo.width > 2.5 * photo.height ? 'size-full object-cover' : 'size-full object-contain'}
            onError={() => setFailed(true)}
          />
        )}
        {failed && <span className="grid size-full place-items-center p-1 text-center text-[10px] text-muted" role="status">Photo unavailable.</span>}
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

export function AosThumbnail({ asset, name, className = 'size-12' }: {
  asset?: ReturnType<typeof aosPhotoFor>;
  name: string;
  className?: string;
}) {
  if (!asset) return null;
  return (
    <span className={`block shrink-0 overflow-hidden rounded-md border border-border-subtle bg-surface-muted ${className}`}>
      <img src={asset.thumbnail} alt={asset.photo.label || name} width={asset.photo.width} height={asset.photo.height} loading="lazy" decoding="async" className={asset.photo.width > 2.5 * asset.photo.height ? 'size-full object-cover' : 'size-full object-contain'} />
    </span>
  );
}

function AosFullImage({ asset }: { asset: NonNullable<ReturnType<typeof aosPhotoFor>> }) {
  const { photo, thumbnail, full, representative } = asset;
  const [status, setStatus] = useState<'loading' | 'loaded' | 'failed'>('loading');
  return (
    <figure className="grid gap-2 p-2">
      <div className="grid min-w-0 items-center">
        {status !== 'loaded' && (
          <img src={thumbnail} alt={photo.label} width={photo.width} height={photo.height} className="col-start-1 row-start-1 max-h-[70dvh] w-full object-contain" />
        )}
        {status !== 'failed' && (
          <img
            src={full}
            alt={photo.label}
            width={photo.width}
            height={photo.height}
            className={`col-start-1 row-start-1 max-h-[70dvh] w-full object-contain ${status === 'loading' ? 'invisible' : ''}`}
            onLoad={() => setStatus('loaded')}
            onError={() => setStatus('failed')}
          />
        )}
        {status === 'failed' && <p className="p-4 text-sm text-muted" role="status">Photo unavailable.</p>}
      </div>
      <figcaption className="flex flex-wrap items-baseline gap-x-2 gap-y-1 px-2 pb-1 text-xs text-muted">
        {representative && <span className="font-semibold">Representative photo</span>}
        <span>{photo.label}</span>
        <a className="focus-ring-primary font-semibold text-accent underline" href={photo.source} target="_blank" rel="noopener noreferrer">Source</a>
      </figcaption>
    </figure>
  );
}
