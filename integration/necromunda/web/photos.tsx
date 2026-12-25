import { goliathPhotos, type Plate } from './goliath-art';
import { MobPhoto, portraitFor } from './gork-photos';
import { isMob } from './gork';
import { useRef, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import { PhotoDialog } from '@/unit-art/photo-dialog';
import { Button } from '@/components/ui';
import catalogue from './catalogue.json';
import pictures from './pictures.json';
import type { Fighter } from './gang-model';

const files = import.meta.glob<string>('../unit-art/necromunda/photos/*.{jpg,png,webp}', {
  eager: true,
  query: '?no-inline',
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

export function pictureSeries(name: string, house?: string) {
  const plates = goliathPhotos(name, house);
  if (plates) return plates;
  const photo = pictureFor(name, house);
  return photo ? [photo] : [];
}

export function pictureAsset(plate: Plate) {
  return files['../unit-art/necromunda/photos/' + plate.file];
}

const sizes = {
  reference: 'h-20 w-24 sm:h-28 sm:w-36',
  portrait: 'size-16 sm:size-20',
  item: 'size-10',
  cover: 'aspect-[4/3] w-full',
  gang: 'h-20 w-24 sm:w-32',
  preview: 'h-32 w-full',
  fighter: 'h-32 w-28 sm:h-36 sm:w-32',
  diagram: 'h-24 w-full',
  scene: 'aspect-[16/9] w-full',
  banner: 'absolute inset-0 size-full'
};

export function Picture({
  name,
  house,
  size = 'reference',
  interactive = true,
  customPhoto,
  onInspect
}: {
  name: string;
  house?: string;
  size?: keyof typeof sizes;
  interactive?: boolean;
  customPhoto?: string;
  /** Opens the owning fighter or item detail while leaving photo enlargement separate. */
  onInspect?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState('');
  const model = isMob(house ?? name) ? portraitFor(name) : undefined;
  if (model && !customPhoto)
    return <MobPhoto model={model} name={name} className={sizes[size]} interactive={interactive} />;
  const photos = customPhoto
    ? [{ caption: name, src: customPhoto }]
    : pictureSeries(name, house)
        .map((p) => ({ caption: p.caption, src: pictureAsset(p) }))
        .filter((p) => p.src);
  const photo = photos[0];
  if (!photo || failed === photo.src) return null;
  const art = size === 'scene' || size === 'banner';
  const frame =
    (art ? 'bg-stone-950 ' : 'unit-photo-frame ') +
    (size === 'banner' ? '' : 'relative ') +
    'block shrink-0 overflow-hidden rounded-sm ' +
    sizes[size];
  const thumb = (
    <img
      src={photo.src}
      alt={interactive ? photo.caption : ''}
      className={art ? 'size-full object-cover object-[50%_71%]' : 'size-full object-contain'}
      loading={size === 'banner' ? 'eager' : 'lazy'}
      onError={() => setFailed(photo.src)}
    />
  );
  if (!interactive) return <span className={frame}>{thumb}</span>;
  if (onInspect)
    return (
      <span className="relative block min-w-0">
        <button
          type="button"
          className={frame + ' focus-ring-primary cursor-pointer'}
          aria-label={'View ' + name + ' details'}
          onClick={onInspect}
        >
          {thumb}
        </button>
        <button
          type="button"
          className="focus-ring-primary absolute right-1 bottom-1 grid size-9 cursor-zoom-in place-items-center rounded-xs bg-black/75 text-white"
          aria-label={'Enlarge photo for ' + name}
          onClick={() => setOpen(true)}
        >
          <Maximize2 aria-hidden="true" size={15} />
        </button>
        {open && (
          <PhotoDialog
            testId="necromunda-photo-dialog"
            closeLabel="Close photo"
            dismiss={() => setOpen(false)}
            photos={photos.map(({ caption, src }) => ({
              name: caption,
              image: (
                <div className={art ? 'bg-stone-950' : 'unit-photo-frame'}>
                  <img src={src} alt={caption} className="max-h-[70dvh] w-full object-contain" />
                </div>
              )
            }))}
          />
        )}
      </span>
    );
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
          <span className="absolute right-1 bottom-1 flex items-center gap-1 rounded-xs bg-black/75 px-1 py-1 text-xs font-bold text-white">
            {photos.length > 1 && photos.length}
            <Maximize2 aria-hidden="true" size={13} />
          </span>
        )}
      </button>
      {open && (
        <PhotoDialog
          testId="necromunda-photo-dialog"
          closeLabel="Close photo"
          dismiss={() => setOpen(false)}
          photos={photos.map(({ caption, src }) => ({
            name: caption,
            image: (
              <div className={art ? 'bg-stone-950' : 'unit-photo-frame'}>
                <img src={src} alt={caption} className="max-h-[70dvh] w-full object-contain" />
              </div>
            )
          }))}
        />
      )}
    </>
  );
}

const maxPhotoBytes = 50_000;

/** Selects a portrait and compresses it before storing it in the gang document. */
export function FighterPhotoEditor({
  fighter,
  setWorking,
  onChange
}: {
  fighter: Fighter;
  setWorking: (value: boolean) => void;
  onChange: (photo: Fighter['photo']) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');
  const [working, markWorking] = useState(false);

  const select = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Choose a JPEG, PNG or WebP image.');
      return;
    }
    if (file.size > 10_000_000) {
      setError('Images must be 10 MB or smaller.');
      return;
    }
    markWorking(true);
    setWorking(true);
    try {
      const source = await new Promise<HTMLImageElement>((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const image = new Image();
        image.onload = () => {
          URL.revokeObjectURL(url);
          resolve(image);
        };
        image.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error('Could not read image.'));
        };
        image.src = url;
      });
      const scale = Math.min(1, 440 / Math.max(source.naturalWidth, source.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Could not prepare image.');
      context.drawImage(source, 0, 0, canvas.width, canvas.height);
      let result = '';
      for (const quality of [0.82, 0.7, 0.58, 0.46, 0.32, 0.2]) {
        result = canvas.toDataURL('image/jpeg', quality);
        if (result.length <= maxPhotoBytes) break;
      }
      if (result.length > maxPhotoBytes)
        throw new Error('That image could not be compressed below 50 KB.');
      onChange(result);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not process image.');
    } finally {
      markWorking(false);
      setWorking(false);
      if (input.current) input.current.value = '';
    }
  };

  return (
    <section className="grid gap-2" aria-label="Custom fighter photo">
      <span className="text-[10px] font-bold uppercase tracking-wide text-muted">Custom photo</span>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => input.current?.click()}
          disabled={working}
        >
          {working ? 'Processing…' : fighter.photo ? 'Replace photo' : 'Upload photo'}
        </Button>
        {fighter.photo && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onChange(undefined)}
            disabled={working}
          >
            Remove
          </Button>
        )}
        <input
          ref={input}
          hidden
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(event) => void select(event.currentTarget.files?.[0])}
        />
      </div>
      {error && (
        <p className="text-sm text-danger-fg" role="alert">
          {error}
        </p>
      )}
      <p className="text-xs text-muted">
        Images are resized to 440 px and stored in this gang only.
      </p>
    </section>
  );
}
