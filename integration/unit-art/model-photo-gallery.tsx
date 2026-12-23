import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Maximize2 } from 'lucide-react';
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
const publishedCatalogues = new Map<string, Promise<PublishedPhoto[]>>();

function publicAssetUrl(path: string) {
  if (!path.startsWith('/')) return path;
  return `${import.meta.env.BASE_URL}${path.slice(1)}`;
}

function isPublishedPhoto(value: unknown): value is PublishedPhoto {
  if (!value || typeof value !== 'object') return false;
  const photo = value as Partial<PublishedPhoto>;
  return typeof photo.file === 'string' && typeof photo.thumbnail === 'string'
    && (photo.role === undefined || typeof photo.role === 'string')
    && (photo.wargear === undefined || typeof photo.wargear === 'string');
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

function PortraitThumbnail({ gallery, index }: {
  gallery: readonly { photo: PublishedPhoto; name: string }[];
  index: number;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const { photo, name } = gallery[index];
  return (
    <span className="shrink-0">
      <button
        ref={trigger}
        type="button"
        className="model-portrait-trigger unit-photo-frame group/portrait relative block cursor-zoom-in overflow-hidden rounded-md focus-ring-primary"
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
        <span className="absolute bottom-0 right-0 rounded-sm bg-black/60 p-0.5 text-white group-hover/portrait:bg-black/85">
          <Maximize2 size={14} aria-hidden />
        </span>
      </button>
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
    </span>
  );
}

function loadPublishedPhotos(manifestUrl: string) {
  let catalogue = publishedCatalogues.get(manifestUrl);
  if (!catalogue) {
    catalogue = fetch(publicAssetUrl(manifestUrl))
      .then(response => {
        if (!response.ok) throw new Error(`Model photo manifest failed (${response.status})`);
        return response.json() as Promise<unknown>;
      })
      .then(value => {
        if (!Array.isArray(value)) throw new Error('Model photo manifest is not an array');
        return value.filter(isPublishedPhoto);
      })
      .catch(error => {
        publishedCatalogues.delete(manifestUrl);
        throw error;
      });
    publishedCatalogues.set(manifestUrl, catalogue);
  }
  return catalogue;
}

function usePublishedPhotos(manifestUrl?: string) {
  const [catalogue, setCatalogue] = useState<{ url: string; photos: PublishedPhoto[] }>();

  useEffect(() => {
    if (!manifestUrl) return;
    let active = true;
    loadPublishedPhotos(manifestUrl)
      .then(photos => {
        if (active) setCatalogue({ url: manifestUrl, photos });
      })
      .catch(() => {});

    return () => { active = false; };
  }, [manifestUrl]);

  return catalogue?.url === manifestUrl ? catalogue?.photos : undefined;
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

export function PublishedPortraitStrip({ photos, name }: { photos: PublishedPhoto[]; name: string }) {
  if (!photos.length) return null;
  const gallery = photos.map((photo, index) => ({
    photo,
    name: [`${name} ${index + 1}`, photo.role, photo.wargear].filter(Boolean).join(' · ')
  }));
  return (
    <span className="rules-portraits flex min-w-0 flex-wrap gap-1" data-testid="published-model-portraits">
      {photos.map((photo, index) => (
        <PortraitThumbnail
          key={photo.file}
          gallery={gallery}
          index={index}
        />
      ))}
    </span>
  );
}

export function useProfilePortraits(sheet: {
  factionSlug: string;
  slug: string;
  models: { name: string }[];
}) {
  const manifestUrl = publishedMap[`${sheet.factionSlug}/${sheet.slug}`];
  const photos = usePublishedPhotos(manifestUrl) ?? [];
  const byModel = new Map<string, PublishedPhoto[]>();
  const unmatched: PublishedPhoto[] = [];
  const [onlyModel] = sheet.models;

  for (const photo of photos) {
    const role = photo.role?.trim().toLowerCase();
    const model = sheet.models.length === 1
      ? onlyModel
      : sheet.models.find(({ name }) => name.trim().toLowerCase() === role);
    if (!model) {
      unmatched.push(photo);
      continue;
    }
    const group = byModel.get(model.name) ?? [];
    group.push(photo);
    byModel.set(model.name, group);
  }

  return { byModel, unmatched };
}
