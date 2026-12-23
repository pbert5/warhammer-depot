import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, Maximize2 } from 'lucide-react';
import { PhotoDialog } from './photo-dialog';

type PublishedPhoto = {
  file: string;
  thumbnail: string;
  role?: string;
  wargear?: string;
};

const publishedMaps = import.meta.glob<Record<string, string>>('./published-model-photos.json', {
  eager: true,
  import: 'default'
});
const publishedMap = Object.values(publishedMaps)[0] ?? {};

function publicAssetUrl(path: string) {
  if (!path.startsWith('/')) return path;
  return `${import.meta.env.BASE_URL}${path.slice(1)}`;
}

function isPublishedPhoto(value: unknown): value is PublishedPhoto {
  if (!value || typeof value !== 'object') return false;
  const photo = value as Partial<PublishedPhoto>;
  return typeof photo.file === 'string' && typeof photo.thumbnail === 'string';
}

function ModelPortraitImage({ photo, alt }: { photo: PublishedPhoto; alt: string }) {
  const [src, setSrc] = useState(publicAssetUrl(photo.thumbnail));
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const thumbnail = publicAssetUrl(photo.thumbnail);
    const file = publicAssetUrl(photo.file);
    setSrc(thumbnail);
    setFailed(false);
    const fullSize = new Image();
    fullSize.onload = () => {
      if (active) {
        setFailed(false);
        setSrc(file);
      }
    };
    fullSize.src = file;
    return () => {
      active = false;
      fullSize.onload = null;
      fullSize.onerror = null;
    };
  }, [photo.file, photo.thumbnail]);

  if (failed) return <span className="grid size-full place-items-center p-2 text-center text-xs text-muted">Photo unavailable</span>;

  return (
    <img
      src={src}
      alt={alt}
      className="size-full object-contain"
      loading="lazy"
      decoding="async"
      onError={() => {
        if (src !== publicAssetUrl(photo.thumbnail)) setSrc(publicAssetUrl(photo.thumbnail));
        else setFailed(true);
      }}
    />
  );
}

function PortraitCard({ gallery, index }: {
  gallery: readonly { photo: PublishedPhoto; name: string }[];
  index: number;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { photo, name } = gallery[index];
  const details = [photo.role, photo.wargear].filter(Boolean).join(' · ');

  return (
    <li className="min-w-0 rounded-md border border-border-subtle bg-surface-muted p-1.5">
      <button
        ref={trigger}
        type="button"
        className="group/portrait relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-md focus-ring-primary"
        aria-label={`Enlarge ${name} portrait`}
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <img
          src={publicAssetUrl(photo.thumbnail)}
          alt=""
          className="size-full object-contain"
          loading="lazy"
          decoding="async"
        />
        <span className="absolute bottom-1 right-1 rounded-sm bg-black/60 p-1 text-white group-hover/portrait:bg-black/85">
          <Maximize2 size={14} aria-hidden />
        </span>
      </button>
      {details && <div className="mt-1 break-words text-xs text-muted">{details}</div>}
      {open && (
        <PhotoDialog
          photos={gallery.map(({ photo, name }) => ({
            name,
            image: (
              <div key={photo.file} className="unit-photo-frame aspect-square max-h-[70dvh] w-full">
                <ModelPortraitImage photo={photo} alt={name} />
              </div>
            )
          }))}
          initialIndex={index}
          testId="model-portrait-dialog"
          closeLabel="Close portrait"
          dismiss={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </li>
  );
}

function usePublishedPhotos(manifestUrl: string) {
  const [photos, setPhotos] = useState<PublishedPhoto[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(publicAssetUrl(manifestUrl), { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error(`Model photo manifest failed (${response.status})`);
        return response.json() as Promise<unknown>;
      })
      .then(value => {
        if (!Array.isArray(value)) throw new Error('Model photo manifest is not an array');
        setPhotos(value.filter(isPublishedPhoto));
      })
      .catch(() => {
        if (!controller.signal.aborted) setPhotos([]);
      });

    return () => controller.abort();
  }, [manifestUrl]);

  return photos;
}

type PhotoReference = { weapon: string } | { role: string; weapons: string[] };

function PublishedThumbnail({ manifestUrl, reference, fallback }: {
  manifestUrl: string;
  reference: PhotoReference;
  fallback?: ReactNode;
}) {
  const photos = usePublishedPhotos(manifestUrl);
  const [failed, setFailed] = useState(false);
  if (!photos || failed) return fallback;

  const label = (value?: string) => value?.trim().toLowerCase();
  const candidates = 'role' in reference
    ? photos.filter(({ role }) => label(role) === label(reference.role))
    : photos;
  const weapons = ('weapon' in reference ? [reference.weapon] : reference.weapons).map(label);
  const equipped = candidates.find(({ wargear }) => wargear && weapons.includes(label(wargear)));
  const photo = equipped ?? ('role' in reference
    ? candidates.find(({ wargear }) => !wargear) ?? candidates[0]
    : undefined);
  if (!photo) return fallback;

  const alt = 'weapon' in reference
    ? `${reference.weapon} on a miniature`
    : equipped ? `${reference.role} with ${photo.wargear}` : reference.role;
  return (
    <span className="unit-photo-frame block size-full overflow-hidden rounded-md">
      <img
        src={publicAssetUrl(photo.thumbnail)}
        alt={alt}
        className="size-full object-contain"
        onError={() => setFailed(true)}
      />
    </span>
  );
}

export function PublishedReferencePortrait({ sheet, reference, fallback = null }: {
  sheet: { factionSlug: string; slug: string };
  reference: PhotoReference;
  fallback?: ReactNode;
}) {
  const manifestUrl = publishedMap[`${sheet.factionSlug}/${sheet.slug}`];
  return manifestUrl ? (
    <PublishedThumbnail key={manifestUrl} manifestUrl={manifestUrl} reference={reference} fallback={fallback} />
  ) : fallback;
}

function GalleryContents({ manifestUrl, name }: { manifestUrl: string; name: string }) {
  const photos = usePublishedPhotos(manifestUrl);

  if (!photos) return <p role="status" className="text-sm text-muted">Loading model portraits…</p>;
  if (!photos.length) return <p role="status" className="text-sm text-muted">Model portraits are unavailable.</p>;

  const gallery = photos.map((photo, index) => ({
    photo,
    name: `${name} ${index + 1}${photo.role ? ` · ${photo.role}` : ''}`
  }));
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
      {photos.map((photo, index) => (
        <PortraitCard
          key={photo.file}
          gallery={gallery}
          index={index}
        />
      ))}
    </ul>
  );
}

function GalleryDisclosure({ manifestUrl, name }: { manifestUrl: string; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <details
      data-testid="published-model-portraits"
      className="group/gallery rounded-sm border border-border-subtle"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between p-4 transition-colors hover:bg-surface-soft [&::-webkit-details-marker]:hidden">
        <h3 className="text-lg font-semibold text-foreground">Model portraits</h3>
        <ChevronDown size={20} className="text-subtle group-open/gallery:rotate-180" aria-hidden />
      </summary>
      {open && (
        <div className="border-t border-border-subtle p-4">
          <GalleryContents manifestUrl={manifestUrl} name={name} />
        </div>
      )}
    </details>
  );
}

export function ModelPhotoGallery({ sheet }: {
  sheet: { factionSlug: string; slug: string; name: string };
}) {
  const manifestUrl = publishedMap[`${sheet.factionSlug}/${sheet.slug}`];
  return manifestUrl ? <GalleryDisclosure key={manifestUrl} manifestUrl={manifestUrl} name={sheet.name} /> : null;
}
