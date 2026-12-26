import type { ReactNode } from 'react';
import { Bookmark, Boxes, ClipboardList } from 'lucide-react';
import { useUnitView } from './unit-view';
import './library-view.css';

const marks = { bookmark: Bookmark, roster: ClipboardList, collection: Boxes };

export function LibraryMark({ kind }: { kind: keyof typeof marks }) {
  const Icon = marks[kind];
  return <Icon className="library-mark shrink-0 text-accent" size={18} aria-hidden />;
}

export function LibraryActions({ children, name, readOnly }: {
  children: ReactNode;
  name: string;
  readOnly: boolean;
}) {
  const { view } = useUnitView();
  if (readOnly) return null;
  return view === 'quick' ? (
    <details className="library-actions mt-auto" onClick={event => event.stopPropagation()}>
      <summary className="focus-ring-primary cursor-pointer text-accent" aria-label={'Actions for ' + name}>
        Actions
      </summary>
      {children}
    </details>
  ) : <div className="mt-auto flex justify-end">{children}</div>;
}
