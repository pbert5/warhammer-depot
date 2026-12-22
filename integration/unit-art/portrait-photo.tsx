import { useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from './photo-dialog';

export type PortraitCrop = [left: number, top: number, width: number, height: number];

export function PortraitPhoto({ src, imageWidth, crop, clipPath, name, interactive = false, onError }: {
  src: string;
  imageWidth: number;
  crop: PortraitCrop;
  clipPath?: string;
  name: string;
  interactive?: boolean;
  onError?: () => void;
}) {
  const [left, top, width, height] = crop;
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const percent = (pixels: number) => (100 * pixels) / width + '%';

  const photo = (alt = '') => (
    <span className="unit-photo-frame grid size-full place-items-center overflow-hidden rounded-md">
      <span
        className="relative block overflow-hidden"
        style={{
          aspectRatio: width / height,
          width: (100 * width) / Math.max(width, height) + '%',
          clipPath
        }}
      >
        <img
          alt={alt}
          src={src}
          className="absolute max-w-none"
          style={{
            width: percent(imageWidth),
            left: percent(-left),
            top: (100 * -top) / height + '%'
          }}
          onError={onError}
        />
      </span>
    </span>
  );
  if (!interactive) return photo();

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="model-portrait-trigger group/portrait relative block size-full cursor-zoom-in rounded-md focus-ring-primary"
        aria-label={`Enlarge ${name} portrait`}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        {photo()}
        <span className="absolute bottom-0 right-0 rounded-sm bg-black/60 p-0.5 text-white group-hover/portrait:bg-black/85">
          <Maximize2 size={14} aria-hidden />
        </span>
      </button>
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
          <div className="aspect-square w-full">{photo(name)}</div>
        </PhotoDialog>
      )}
    </>
  );
}
