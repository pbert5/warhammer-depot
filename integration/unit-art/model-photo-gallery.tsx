import { useEffect, useRef, useState } from 'react';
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

function PortraitCard({ photo, name }: { photo: PublishedPhoto; name: string }) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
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
          name={name}
          testId="model-portrait-dialog"
          closeLabel="Close portrait"
          dismiss={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
        >
          <div className="unit-photo-frame aspect-square max-h-[70dvh] w-full">
            <ModelPortraitImage photo={photo} alt={name} />
          </div>
        </PhotoDialog>
      )}
    </li>
  );
}

function GalleryContents({ manifestUrl, name }: { manifestUrl: string; name: string }) {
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

  if (!photos) return <p role="status" className="text-sm text-muted">Loading model portraits…</p>;
  if (!photos.length) return <p role="status" className="text-sm text-muted">Model portraits are unavailable.</p>;

  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-6">
      {photos.map((photo, index) => (
        <PortraitCard
          key={photo.file}
          photo={photo}
          name={`${name} ${index + 1}${photo.role ? ` · ${photo.role}` : ''}`}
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
