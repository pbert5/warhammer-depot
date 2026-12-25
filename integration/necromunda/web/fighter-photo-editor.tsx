import { useRef, useState } from 'react';
import { Button } from '@/components/ui';
import type { Fighter } from './gang-model';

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
          aria-label="Fighter photo file"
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
