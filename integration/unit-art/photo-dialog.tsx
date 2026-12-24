import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export function PhotoDialog({ photos, initialIndex = 0, testId, closeLabel, dismiss }: {
  photos: readonly { name: string; image: ReactNode }[];
  initialIndex?: number;
  testId: string;
  closeLabel: string;
  dismiss: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(initialIndex);
  const { name, image } = photos[index];
  const hasSeries = photos.length > 1;
  const move = (offset: number) => setIndex((current) =>
    (current + offset + photos.length) % photos.length
  );
  useEffect(() => { dialog.current?.showModal(); }, []);

  return createPortal(
    <dialog
      ref={dialog}
      data-testid={testId}
      aria-label={name}
      className={`miniature-photo-dialog fixed inset-0 m-auto max-h-[94dvh] max-w-none overflow-auto rounded-lg border border-border-subtle bg-surface-elevated p-0 text-foreground shadow-xl backdrop:bg-black/75 ${
        hasSeries ? 'w-[min(92vw,calc(94dvh-7rem),48rem)]' : 'w-[min(92vw,calc(88dvh-4rem),48rem)]'
      }`}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          return;
        }
        if (!hasSeries || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight')) return;
        event.preventDefault();
        event.stopPropagation();
        move(event.key === 'ArrowLeft' ? -1 : 1);
      }}
      onCancel={(event) => event.stopPropagation()}
      onClose={(event) => {
        event.stopPropagation();
        dismiss();
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="flex items-center justify-between gap-3 py-1 pl-4 pr-1">
        <h2 className="min-w-0 text-base font-semibold leading-tight">{name}</h2>
        <button
          type="button"
          aria-label={closeLabel}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-surface-muted focus-ring-primary"
          onClick={() => dialog.current?.close()}
        >
          <X size={22} aria-hidden />
        </button>
      </div>
      {image}
      {hasSeries && (
        <div className="flex items-center justify-between gap-2 border-t border-border-subtle p-1">
          <button
            type="button"
            aria-label="Previous portrait"
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-surface-muted focus-ring-primary"
            onClick={() => move(-1)}
          >
            <ChevronLeft size={22} aria-hidden />
          </button>
          <span className="text-sm text-muted" role="status">
            <span className="sr-only">{name}, </span>
            {index + 1} / {photos.length}
          </span>
          <button
            type="button"
            aria-label="Next portrait"
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-md hover:bg-surface-muted focus-ring-primary"
            onClick={() => move(1)}
          >
            <ChevronRight size={22} aria-hidden />
          </button>
        </div>
      )}
    </dialog>,
    document.body
  );
}
