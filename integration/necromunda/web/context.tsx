import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';
import { Sheet } from '@/components/ui';
import { getPopupAnchor, type PopupAnchor } from '@/components/ui/drawer/popup-anchor';

export interface Explanation {
  title: string;
  subject?: string;
  value?: string;
  details: ReactNode;
  source?: string;
}

type Selection = Explanation & { anchor: PopupAnchor };
const ShowContext = createContext<((item: Selection) => void) | null>(null);

// A sibling dialog keeps the editor, Trading Post and fighter sheets mounted.
// Hundreds of catalogue rows can share it without mounting a drawer per stat.
export function ContextProvider({ children }: { children: ReactNode }) {
  const [selected, setSelected] = useState<Selection>();
  const [open, setOpen] = useState(false);
  // Keep the dispatcher stable when inspecting a stat in a large market listing.
  const show = useCallback((item: Selection) => {
    setSelected(item);
    setOpen(true);
  }, []);
  return (
    <ShowContext.Provider value={show}>
      {children}
      {selected && (
        <Sheet
          open={open}
          anchor={selected.anchor}
          onClose={() => setOpen(false)}
          title={selected.title}
          subtitle={
            <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted [overflow-wrap:anywhere]">
              {selected.value && (
                <b className="rounded-xs bg-surface-base px-2 py-1 font-mono text-sm text-accent">
                  {selected.value}
                </b>
              )}
              {selected.subject}
            </span>
          }
          data-testid="necromunda-context"
        >
          <div className="grid gap-3 text-sm leading-relaxed text-body [overflow-wrap:anywhere]">
            <ContextProvider>{selected.details}</ContextProvider>
            {selected.source && (
              <a
                className="focus-ring-primary inline-flex min-h-9 w-fit items-center gap-1.5 font-semibold text-accent hover:underline"
                href={selected.source}
                target="_blank"
                rel="noreferrer"
              >
                Rules reference <ExternalLink size={14} aria-hidden="true" />
              </a>
            )}
          </div>
        </Sheet>
      )}
    </ShowContext.Provider>
  );
}

export function useExplain() {
  const show = useContext(ShowContext);
  if (!show) throw Error('Necromunda context requires a ContextProvider');
  return (info: Explanation, event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    show({ ...info, anchor: getPopupAnchor(event) });
  };
}

export function ContextButton({
  info,
  children,
  label,
  className = ''
}: {
  info: Explanation;
  children: ReactNode;
  label?: string;
  className?: string;
}) {
  const explain = useExplain();
  return (
    <button
      type="button"
      aria-haspopup="dialog"
      aria-label={label}
      className={
        'focus-ring-primary min-w-0 cursor-pointer rounded-xs hover:text-accent ' + className
      }
      onClick={(event) => explain(info, event)}
    >
      {children}
    </button>
  );
}

/** Keep the native term/value relationship and give the whole cell one tap target. */
export function StatCell({
  label,
  info,
  className,
  termClass = 'text-[10px] font-semibold text-muted',
  valueClass = 'text-[13px] font-bold tabular-nums'
}: {
  label: string;
  info: Explanation & { value: string };
  className: string;
  termClass?: string;
  valueClass?: string;
}) {
  return (
    <div
      className={
        'relative min-w-0 hover:bg-surface-accent focus-within:ring-1 focus-within:ring-accent focus-within:ring-inset ' +
        className
      }
    >
      <dt aria-label={info.title} className={termClass}>
        {label}
      </dt>
      <dd className={valueClass}>
        <ContextButton
          info={info}
          label={info.title + ', ' + info.value}
          className="before:absolute before:inset-0"
        >
          {info.value}
        </ContextButton>
      </dd>
    </div>
  );
}
