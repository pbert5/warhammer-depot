import { guideFor } from './gang-guide-data';
import { useId, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from '@/unit-art/photo-dialog';
import { pictureAsset, pictureSeries } from './photos';

type GalleryPhoto = { caption: string; src: string };

/**
 * Shows the illustrated builds available for a fighter. The pictures are
 * reference art and do not imply that the pictured weapons are included.
 */
export function FighterGallery({ name, house }: { name: string; house?: string }) {
  const headingId = useId();
  const [selected, setSelected] = useState<number | null>(null);
  const [failed, setFailed] = useState<Set<string>>(() => new Set());
  const plates = pictureSeries(name, house);
  const photos = plates
    .map((plate) => ({ caption: plate.caption, src: pictureAsset(plate) }))
    .filter((photo): photo is GalleryPhoto => Boolean(photo.src))
    .filter((photo) => !failed.has(photo.src));

  if (!photos.length)
    return <p className="text-muted">No illustrated variants available for {name}.</p>;
  const representative = !!guideFor(house ?? '');
  const examples = photos.length === 1 ? 'Representative image' : `${photos.length} examples`;
  const markFailed = (src: string) =>
    setFailed((current) => {
      const next = new Set(current);
      next.add(src);
      return next;
    });

  return (
    <section aria-labelledby={headingId} className="grid min-w-0 gap-2">
      <div>
        <h3 id={headingId} className="font-bold text-foreground">
          {representative ? 'Fighter & gang photos' : 'Illustrated variants'}
          <span className="ml-1 text-sm font-normal text-muted">· {examples}</span>
        </h3>
        <p className="mt-1 text-xs text-muted">
          These examples show possible builds. Check the fighter profile for starting equipment.
        </p>
      </div>
      <div
        className={
          photos.length === 1 ? 'max-w-xs' : 'grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-3'
        }
      >
        {photos.map((photo, index) => (
          <figure
            key={photo.src}
            className="min-w-0 overflow-hidden rounded-sm border border-border-subtle bg-surface-card"
          >
            <button
              type="button"
              className="focus-ring-primary unit-photo-frame relative block aspect-[4/3] w-full cursor-zoom-in"
              aria-label={`Enlarge illustrated variant ${index + 1} for ${name}`}
              onClick={() => setSelected(index)}
            >
              <img
                src={photo.src}
                alt={photo.caption}
                className="size-full object-contain"
                loading="lazy"
                onError={() => markFailed(photo.src)}
              />
              <span className="absolute right-1 bottom-1 grid size-8 place-items-center rounded-xs bg-black/75 text-white">
                <Maximize2 aria-hidden="true" size={14} />
              </span>
            </button>
            <figcaption className="p-2 text-xs leading-snug text-body">{photo.caption}</figcaption>
          </figure>
        ))}
      </div>
      {selected !== null && photos[selected] && (
        <PhotoDialog
          testId="necromunda-photo-dialog"
          closeLabel="Close photo"
          initialIndex={selected}
          dismiss={() => setSelected(null)}
          photos={photos.map(({ caption, src }) => ({
            name: caption,
            image: (
              <div className="unit-photo-frame">
                <img src={src} alt={caption} className="max-h-[70dvh] w-full object-contain" />
              </div>
            )
          }))}
        />
      )}
    </section>
  );
}
