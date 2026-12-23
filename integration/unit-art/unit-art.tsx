import './unit-art.css';
import { useEffect, useRef, useState } from 'react';
import { PhotoDialog } from './photo-dialog';
import { Maximize2 } from 'lucide-react';
import { useConfiguration } from '@/configuration/Provider';
import { unitAssetIndex } from './unit-assets';

const portraits = import.meta.glob<string>('./*/*.{jpg,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
});

type Props = {
  sheet: { factionSlug: string; slug: string; name: string };
  variant?: 'catalogue' | 'detail' | 'compact' | 'editor' | 'summary' | 'bookmark' | 'cover';
  interactive?: boolean;
  expandOnPhotoClick?: boolean;
  assetId?: string;
};

const sizes = {
  catalogue: 'catalogue-photo',
  detail: 'float-left mr-4 mb-2 size-36 sm:size-48',
  compact: 'size-[104px] sm:size-28',
  editor: 'size-24 sm:size-32',
  summary: 'size-16',
  bookmark: 'float-left mr-2 size-12',
  cover: 'block aspect-square w-full'
};

function UnitPhotoDialog({ name, path, thumbnail, dismiss }: {
  name: string;
  path: string;
  thumbnail: string;
  dismiss: () => void;
}) {
  const [src, setSrc] = useState(thumbnail);

  useEffect(() => {
    // Keep the thumbnail usable if the larger asset is unavailable offline.
    import('./previews').then(({ previewFor }) => {
      setSrc(previewFor(path) ?? thumbnail);
    }).catch(() => {});
  }, [path, thumbnail]);

  return (
    <PhotoDialog
      testId="unit-photo-dialog"
      closeLabel="Close photo"
      dismiss={dismiss}
      photos={[{
        name,
        image: (
          <div className="unit-photo-frame aspect-square max-h-[70dvh] w-full">
            <img
              src={src}
              alt={name}
              className="size-full object-contain"
              onError={() => setSrc(thumbnail)}
            />
          </div>
        )
      }]}
    />
  );
}

export default function UnitArt({ sheet, variant = 'compact', interactive = true, expandOnPhotoClick = false, assetId }: Props) {
  const { values } = useConfiguration();
  const path = `${sheet.factionSlug}/${sheet.slug}`;
  const configuredId = assetId ?? values[`cover:${path}`];
  const asset = configuredId && unitAssetIndex.assets.find(candidate => candidate.id === configuredId);
  const src = (asset?.photo && (portraits[`./${asset.photo}`] ?? portraits[`./${path}.webp`] ?? portraits[`./${path}.jpg`])) ||
    (portraits[`./${path}.webp`] ?? portraits[`./${path}.jpg`]);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) return null;
  const configuredSize = Number(values[variant === 'catalogue' ? 'cardPortraitSize' : 'portraitSize']);
  const sizeStyle = variant === 'cover' || !configuredSize ? undefined : { width: configuredSize, height: configuredSize };

  const fullPhotoTrigger = interactive && expandOnPhotoClick;
  const photo = (
    <span className="unit-photo-frame block size-full overflow-hidden rounded-md">
      <img
        src={src}
        alt=""
        loading={variant === 'detail' ? 'eager' : 'lazy'}
        decoding="async"
        className="size-full object-contain"
        onError={() => setFailed(src)}
      />
    </span>
  );
  return (
    <span
      className={`unit-thumbnail relative block shrink-0 ${sizes[variant]}`}
      style={sizeStyle}
      data-testid={interactive ? 'unit-photo' : undefined}
    >
      {!fullPhotoTrigger && photo}
      {interactive && (
        <button
          type="button"
          ref={trigger}
          aria-label={`Enlarge photo of ${sheet.name}`}
          aria-haspopup="dialog"
          className={`group/photo pointer-events-auto absolute z-10 cursor-zoom-in focus-ring-primary ${
            fullPhotoTrigger ? 'inset-0 rounded-md' : 'bottom-0 right-0 rounded-sm'
          }`}
          onClick={(event) => {
            event.stopPropagation();
            setOpen(true);
          }}
        >
          {fullPhotoTrigger && photo}
          <span className={`block rounded-sm bg-black/60 p-1.5 text-white group-hover/photo:bg-black/85 ${
            fullPhotoTrigger ? 'absolute bottom-0 right-0' : ''
          }`}>
            <Maximize2 size={16} aria-hidden />
          </span>
        </button>
      )}
      {interactive && open && (
        <UnitPhotoDialog
          name={sheet.name}
          path={path}
          thumbnail={src}
          dismiss={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </span>
  );
}
