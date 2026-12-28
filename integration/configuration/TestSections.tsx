import { useRef, useState, type ReactNode } from 'react';
import { useConfiguration } from './Provider';
import { testOptions } from './test-options';

const views = { all: 'All', gear: 'Wargear', rules: 'Unit rules' } as const;
type View = keyof typeof views;

/** Keep both sides mounted so switching views preserves disclosures and focus targets. */
export function TestSections({ children, hasGear }: { children: ReactNode; hasGear: boolean }) {
  const { values } = useConfiguration();
  const sections = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>('all');
  if (!hasGear || values.visualTheme !== 'Test' || testOptions(values).testExpand !== 'true')
    return <>{children}</>;

  function show(id: View) {
    setView(id);
    // The phone layout initially folds wargear. A direct request should reveal the table.
    if (id === 'gear') {
      const gear = sections.current?.querySelector<HTMLDetailsElement>(
        '[data-section="gear"] > details'
      );
      if (gear) gear.open = true;
    }
  }
  return (
    <div ref={sections} className="test-sections" data-view={view}>
      <div className="test-rail" role="group" aria-label="Datasheet sections">
        {(Object.keys(views) as View[]).map((id) => (
          <button type="button" key={id} aria-pressed={view === id} onClick={() => show(id)}>
            {views[id]}
          </button>
        ))}
      </div>
      {children}
    </div>
  );
}
