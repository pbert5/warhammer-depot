import { ChevronLeft, ChevronRight } from 'lucide-react';
import './card-navigation.css';

export interface CardNavigationProps {
  ids: readonly string[];
  selectedId: string;
  onSelect: (id: string) => void;
  label?: string;
  currentLabel?: string;
}

const buttonClass = 'focus-ring-primary inline-flex min-h-11 items-center gap-1 rounded-md border border-border-subtle px-2 text-sm font-semibold hover:bg-surface-soft aria-disabled:text-muted aria-disabled:hover:bg-transparent';

export function CardNavigation({ ids, selectedId, onSelect, label = 'Card navigation', currentLabel }: CardNavigationProps) {
  const index = ids.indexOf(selectedId);
  if (index === -1 || ids.length < 2) return null;

  const previous = ids[index - 1];
  const next = ids[index + 1];

  return (
    <nav data-card-navigation aria-label={label} className="flex shrink-0 items-center justify-between gap-2 border-t border-border-subtle bg-surface-card px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
      <button type="button" className={buttonClass} aria-disabled={previous === undefined} onClick={() => {
        if (previous !== undefined) onSelect(previous);
      }}>
        <ChevronLeft size={16} aria-hidden /> Previous
      </button>
      <span role="status" className="whitespace-nowrap text-center text-sm text-muted tabular-nums">
        {currentLabel && <span className="sr-only">{currentLabel}, </span>}{index + 1} of {ids.length}
      </span>
      <button type="button" className={buttonClass} aria-disabled={next === undefined} onClick={() => {
        if (next !== undefined) onSelect(next);
      }}>
        Next <ChevronRight size={16} aria-hidden />
      </button>
    </nav>
  );
}
