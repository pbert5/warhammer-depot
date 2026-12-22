import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export function PhotoDialog({ name, testId, closeLabel, dismiss, children }: {
  name: string;
  testId: string;
  closeLabel: string;
  dismiss: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { dialog.current?.showModal(); }, []);

  return createPortal(
    <dialog
      ref={dialog}
      data-testid={testId}
      aria-label={name}
      className="miniature-photo-dialog fixed inset-0 m-auto max-h-[94dvh] w-[min(92vw,calc(88dvh-4rem),48rem)] max-w-none overflow-auto rounded-lg border border-border-subtle bg-surface-elevated p-0 text-foreground shadow-xl backdrop:bg-black/75"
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
      {children}
    </dialog>,
    document.body
  );
}
