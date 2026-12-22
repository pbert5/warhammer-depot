import './unit-art.css';
import { useEffect, useRef, useState } from 'react';
import { PhotoDialog } from './photo-dialog';
import { Maximize2 } from 'lucide-react';

const portraits = import.meta.glob<string>('./*/*.{jpg,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
});

type Props = {
  sheet: { factionSlug: string; slug: string; name: string };
  variant?: 'catalogue' | 'detail' | 'compact' | 'editor' | 'summary' | 'bookmark' | 'cover';
  interactive?: boolean;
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
    <PhotoDialog name={name} testId="unit-photo-dialog" closeLabel="Close photo" dismiss={dismiss}>
      <div className="unit-photo-frame aspect-square max-h-[70dvh] w-full">
        <img
          src={src}
          alt={name}
          className="size-full object-contain"
          onError={() => setSrc(thumbnail)}
        />
      </div>
    </PhotoDialog>
  );
}

export default function UnitArt({ sheet, variant = 'compact', interactive = true }: Props) {
  const path = `${sheet.factionSlug}/${sheet.slug}`;
  const src = portraits[`./${path}.webp`] ?? portraits[`./${path}.jpg`];
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const [failed, setFailed] = useState<string>();
  if (!src || failed === src) return null;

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
  if (!interactive) return <span className={`unit-thumbnail shrink-0 ${sizes[variant]}`}>{photo}</span>;

  return (
    <>
      <button
        type="button"
        ref={trigger}
        data-testid="unit-photo"
        aria-label={`Enlarge photo of ${sheet.name}`}
        aria-haspopup="dialog"
        className={`unit-thumbnail group/photo shrink-0 cursor-zoom-in rounded-md focus-ring-primary ${sizes[variant]}`}
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        <span className="relative block size-full">
          {photo}
          <span className="absolute bottom-0 right-0 rounded-sm bg-black/60 p-1 text-white group-hover/photo:bg-black/85">
            <Maximize2 size={16} aria-hidden />
          </span>
        </span>
      </button>
      {open && (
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
    </>
  );
}
