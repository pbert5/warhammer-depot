import { useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from '@/unit-art/photo-dialog';

export type EpicPhoto = {
  source: string;
  original: string;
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
  query: '?json',
  import: 'default'
});
const thumbnails = import.meta.glob<string>('../unit-art/epic/*/thumbs/*.{webp,jpg,png}', {
  eager: true,
  query: '?url',
  import: 'default'
});
const large = import.meta.glob<string>('../unit-art/epic/*/large/*.{webp,jpg,png}', {
  eager: true,
  query: '?url',
  import: 'default'
});

const slug = (faction: string) => faction.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-');
const manifestFor = (faction: string) =>
  manifests[`../unit-art/epic/${slug(faction)}/catalogue.json`];

export function epicPhotoFor(
  faction: string,
  kind: 'profile' | 'detachment' | 'choice',
  key: string
): { id: string; photo: EpicPhoto; thumbnail: string; full: string } | undefined {
  const manifest = manifestFor(faction);
  const id = manifest?.[kind === 'profile' ? 'profiles' : kind === 'detachment' ? 'detachments' : 'choices'][key];
  const photo = id && manifest?.photos[id];
  if (!id || !photo) return undefined;
  const base = `../unit-art/epic/${slug(faction)}`;
  const thumbnail = thumbnails[`${base}/thumbs/${id}.webp`] ?? thumbnails[`${base}/thumbs/${id}.jpg`] ?? thumbnails[`${base}/thumbs/${id}.png`];
  const full = large[`${base}/large/${id}.webp`] ?? large[`${base}/large/${id}.jpg`] ?? large[`${base}/large/${id}.png`];
  return thumbnail && full ? { id, photo, thumbnail, full } : undefined;
}

export function EpicPortrait({
  asset,
  name,
  className = 'size-20 sm:size-24',
  compact = false,
  interactive = true
}: {
  asset?: ReturnType<typeof epicPhotoFor>;
  name: string;
  className?: string;
  compact?: boolean;
  interactive?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (!asset || failed) return null;
  const { photo, thumbnail, full } = asset;
  const image = (
    <img
      src={thumbnail}
      alt={photo.label || name}
      width={photo.width}
      height={photo.height}
      loading="lazy"
      decoding="async"
      className="size-full object-contain"
      onError={() => setFailed(true)}
    />
  );
  return (
    <>
      {interactive ? <button
        ref={trigger}
        type="button"
        className={`group/epic-photo relative block shrink-0 overflow-hidden rounded-md border border-border-subtle bg-surface-muted focus-ring-primary ${className}`}
        aria-label={`Enlarge photo of ${name}`}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        {image}
        <span className="absolute bottom-1 right-1 rounded-sm bg-black/65 p-1 text-white opacity-0 transition-opacity group-hover/epic-photo:opacity-100 group-focus-visible/epic-photo:opacity-100">
          <Maximize2 size={14} aria-hidden />
        </span>
      </button> : <span className={`relative block shrink-0 overflow-hidden rounded-md border border-border-subtle bg-surface-muted ${className}`}>{image}</span>}
      {interactive && open && (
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
                <img
                  src={full}
                  alt={photo.label || name}
                  width={photo.width}
                  height={photo.height}
                  className="max-h-[70dvh] w-full object-contain"
                  onError={(event) => { event.currentTarget.src = thumbnail; }}
                />
                <figcaption className="px-2 pb-1 text-xs text-muted">
                  <span>{photo.label}</span>{' '}
                  <a
                    className="font-semibold text-accent underline"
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
      {compact && <span className="sr-only">{photo.label}</span>}
    </>
  );
}

