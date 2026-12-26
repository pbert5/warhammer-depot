import { useState, type ReactNode } from 'react';
import { Drawer } from '@/components/ui';
import { CardNavigation } from '@/components/shared/card-navigation';
import { useUnitView } from './unit-view';
import { useGridSettings } from './grid-settings';

interface Rule {
  name: string;
  cost?: string | number;
  detachment?: string;
  assignedTo?: string;
}

export function RuleCards({ entries, children }: { entries: Rule[]; children: ReactNode[] }) {
  const { view } = useUnitView();
  const { details } = useGridSettings('quick');
  const [index, setIndex] = useState<number>();
  const selected = index !== undefined && entries[index];
  if (view !== 'quick') return <div className="rules-reference-grid">{children}</div>;
  return (
    <>
      <div className="rules-reference-grid quick-tiles">
        {entries.map(({ name, cost, detachment, assignedTo }, i) => (
          <button type="button" className="quick-unit focus-ring-primary" key={i}
            aria-haspopup="dialog" onClick={() => setIndex(i)}>
            {name}
            {details && cost && <small className="text-accent">{cost} pts</small>}
            {details && (assignedTo || detachment) && <small>{assignedTo || detachment}</small>}
          </button>
        ))}
      </div>
      <Drawer isOpen={!!selected} position="center" aria-label={selected ? selected.name : undefined}
        onClose={() => setIndex(undefined)}>
        <button type="button" className="focus-ring-primary min-h-11 self-start px-3 font-semibold"
          onClick={() => setIndex(undefined)}>Back to rules</button>
        {selected && index !== undefined && <>
          <div key={index} className="min-h-0 flex-1 overflow-y-auto overscroll-contain [overflow-wrap:anywhere]">
            {children[index]}
          </div>
          <CardNavigation ids={entries.map((_, i) => String(i))} selectedId={String(index)}
            onSelect={id => setIndex(Number(id))} label="Rule navigation" currentLabel={selected.name} />
        </>}
      </Drawer>
    </>
  );
}
