import { useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from './photo-dialog';

export type PortraitCrop = [left: number, top: number, width: number, height: number];

export type CroppedPortrait = {
  src: string;
  thumbnail?: string;
  imageWidth: number;
  crop: PortraitCrop;
  clipPath?: string;
  name: string;
};

function CroppedImage({ portrait, full = false, alt = '', onError }: {
  portrait: CroppedPortrait;
  full?: boolean;
  alt?: string;
  onError?: () => void;
}) {
  const { src, imageWidth, crop, clipPath } = portrait;
  const [left, top, width, height] = crop;
  const [failedSrc, setFailedSrc] = useState<string>();
  const percent = (pixels: number) => (100 * pixels) / width + '%';

  if (failedSrc === src) {
    return <span className="grid size-full place-items-center text-xs text-muted">Photo unavailable</span>;
  }

  if (portrait.thumbnail) return (
    <span className="unit-photo-frame block size-full overflow-hidden rounded-md">
      <img className="size-full object-contain" loading="lazy" alt={alt}
        src={full ? src : portrait.thumbnail} onError={() => {setFailedSrc(src); onError?.();}} />
    </span>
  );

  return (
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
          onError={() => {
            setFailedSrc(src);
            onError?.();
          }}
        />
      </span>
    </span>
  );
}

export function PortraitPhoto({ portrait, series = [portrait], alt, interactive = false, onError }: {
  portrait: CroppedPortrait;
  series?: readonly CroppedPortrait[];
  alt?: string;
  interactive?: boolean;
  onError?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  if (!interactive) return <CroppedImage portrait={portrait} alt={alt} onError={onError} />;

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className="model-portrait-trigger group/portrait relative block size-full cursor-zoom-in rounded-md focus-ring-primary"
        aria-label={`Enlarge ${portrait.name} portrait`}
        aria-haspopup="dialog"
        onClick={(event) => {
          event.stopPropagation();
          setOpen(true);
        }}
      >
        <CroppedImage portrait={portrait} onError={onError} />
        <span className="absolute bottom-0 right-0 rounded-sm bg-black/60 p-0.5 text-white group-hover/portrait:bg-black/85">
          <Maximize2 size={14} aria-hidden />
        </span>
      </button>
      {open && (
        <PhotoDialog
          photos={series.map((photo, index) => ({
            name: photo.name,
            image: (
              <div key={index} className="aspect-square w-full">
                <CroppedImage full portrait={photo} alt={photo.name} />
              </div>
            )
          }))}
          initialIndex={series.indexOf(portrait)}
          testId="model-portrait-dialog"
          closeLabel="Close portrait"
          dismiss={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
        />
      )}
    </>
  );
}
