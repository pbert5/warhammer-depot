import { MobPhoto, portraitFor } from './gork-photos';
import { isMob } from './gork';
import { useState, type ReactNode } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from '@/unit-art/photo-dialog';
import catalogue from './catalogue.json';
import pictures from './pictures.json';
import type { Fighter } from './gang-model';

const files = import.meta.glob<string>('../unit-art/necromunda/photos/*.{jpg,png,webp}', {
  eager: true,
  query: '?url',
  import: 'default'
});
const entries = new Map(Object.entries(pictures));

function pictureFor(name: string, house?: string) {
  if (!house) return entries.get(name);
  const localName = name.replace(house.replace('House ', '') + ' ', '');
  const preset = catalogue.fighters.find(
    (f) => f.name === localName && (f.house === house || f.hired)
  );
  if (!preset) return entries.get(house);
  return entries.get(preset.house + '/' + localName) ?? entries.get(preset.house);
}

const sizes = {
  reference: 'h-20 w-24 sm:h-28 sm:w-36',
  portrait: 'size-16 sm:size-20',
  thumbnail: 'size-11',
  item: 'size-10',
  cover: 'aspect-[4/3] w-full',
  gang: 'h-20 w-24 sm:w-32',
  preview: 'h-32 w-full'
};

export function Picture({
  name,
  house,
  size = 'reference',
  interactive = true,
  customPhoto,
  fallback
}: {
  name: string;
  house?: string;
  size?: keyof typeof sizes;
  interactive?: boolean;
  customPhoto?: Fighter['photo'];
  fallback?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState('');
  const model = isMob(house ?? name) ? portraitFor(name) : undefined;
  if (model && !customPhoto)
    return (
      <MobPhoto
        model={model}
        name={name}
        className={sizes[size]}
        interactive={interactive}
        fallback={fallback}
      />
    );
  const photo = pictureFor(name, house);
  const src = customPhoto ?? (photo && files['../unit-art/necromunda/photos/' + photo.file]);
  if (!src || failed === src) return fallback ?? null;
  const frame =
    'unit-photo-frame relative block shrink-0 overflow-hidden rounded-sm ' + sizes[size];
  const thumb = (
    <img
      src={src}
      alt={interactive ? (customPhoto ? name : (photo?.caption ?? name)) : ''}
      className="size-full object-contain"
      loading="lazy"
      onError={() => setFailed(src)}
    />
  );
  if (!interactive) return <span className={frame}>{thumb}</span>;
  return (
    <>
      <button
        type="button"
        className={frame + ' focus-ring-primary cursor-zoom-in'}
        aria-label={'Enlarge photo for ' + name}
        onClick={() => setOpen(true)}
      >
        {thumb}
        {size !== 'item' && (
          <Maximize2
            aria-hidden="true"
            className="absolute right-1 bottom-1 size-5 rounded-xs bg-black/60 p-1 text-white"
          />
        )}
      </button>
      {open && (
        <PhotoDialog
          testId="necromunda-photo-dialog"
          closeLabel="Close photo"
          dismiss={() => setOpen(false)}
          photos={[
            {
              name: customPhoto ? name : (photo?.caption ?? name),
              image: (
                <div className="unit-photo-frame">
                  <img
                    src={src}
                    alt={customPhoto ? name : (photo?.caption ?? name)}
                    className="max-h-[70dvh] w-full object-contain"
                  />
                </div>
              )
            }
          ]}
        />
      )}
    </>
  );
}
