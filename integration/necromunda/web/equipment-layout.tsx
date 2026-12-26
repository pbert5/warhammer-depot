import { GridSettings } from '@/unit-art/grid-settings';
import { LayoutGrid, List } from 'lucide-react';
import { useState, type ReactNode } from 'react';

export type EquipmentLayout = 'list' | 'grid';

export function EquipmentLayoutToggle({
  layout,
  onLayout
}: {
  layout: EquipmentLayout;
  onLayout: (layout: EquipmentLayout) => void;
}) {
  return (
    <div
      role="group"
      aria-label="Equipment view"
      className="inline-flex shrink-0 self-start rounded-sm border border-border-subtle bg-surface-muted p-0.5"
    >
      {([
        ['list', List, 'List'],
        ['grid', LayoutGrid, 'Grid']
      ] as const).map(([value, Icon, label]) => (
        <button
          key={value}
          type="button"
          aria-pressed={layout === value}
          className={
            'focus-ring-primary inline-flex min-h-10 items-center gap-1.5 rounded-sm px-2.5 text-sm font-semibold ' +
            (layout === value
              ? 'bg-surface-base text-accent shadow-sm'
              : 'text-muted hover:bg-surface-soft hover:text-foreground')
          }
          onClick={() => onLayout(value)}
        >
          <Icon size={15} aria-hidden="true" />
          {label}
        </button>
      ))}
      {layout === 'grid' && <GridSettings mode="equipment" />}
    </div>
  );
}

export function equipmentResultsClass(layout: EquipmentLayout) {
  return 'grid min-w-0 gap-2 ' +
    (layout === 'grid'
      ? 'equipment-grid'
      : 'grid-cols-1');
}

export function equipmentKind(itemClass: string, category: string) {
  if (itemClass === 'Weapons') return 'Weapons';
  const armourCategory = /^(?:field\s+)?armou?r(?:\s*(?:&|and)\s*field\s+armou?r)?$/i;
  return armourCategory.test(category.trim()) ? 'Armour' : itemClass || 'Wargear';
}

export function equipmentKindOrder(kind: string) {
  if (kind === 'Weapons') return 0;
  return kind === 'Armour' ? 1 : 2;
}

export function EquipmentGroupList<T>({
  groups,
  expanded,
  open = true,
  preview = false,
  layout,
  render
}: {
  groups: Map<string, Map<string, T[]>>;
  expanded: boolean;
  open?: boolean;
  preview?: boolean;
  layout: EquipmentLayout;
  render: (entry: T) => ReactNode;
}) {
  const ordered = [...groups].sort(([a], [b]) => equipmentKindOrder(a) - equipmentKindOrder(b));
  return (
    <div className="grid min-w-0 items-start gap-2" data-testid="equipment-results" data-layout={layout}>
      {ordered.map(([kind, categories]) => (
        <details key={kind} open={open} className="min-w-0" data-testid={'equipment-kind-' + kind.toLowerCase()}>
          <summary className="focus-ring-primary cursor-pointer rounded-sm bg-surface-muted px-2 py-2.5 text-xs font-bold uppercase tracking-wide text-accent">
            {kind} · {[...categories.values()].reduce((total, rows) => total + rows.length, 0)}
          </summary>
          {[...categories].map(([category, entries], index) => (
            <StockCategory
              key={category}
              category={category}
              count={entries.length}
              expanded={expanded || (preview && index === 0)}
            >
              {() => <div className={equipmentResultsClass(layout) + ' pb-2'}>{entries.map(render)}</div>}
            </StockCategory>
          ))}
        </details>
      ))}
    </div>
  );
}

function StockCategory({
  expanded,
  category,
  count,
  children
}: {
  expanded: boolean;
  category: string;
  count: number;
  children: () => ReactNode;
}) {
  const [open, setOpen] = useState(expanded);
  return (
    <details open={open} onToggle={(event) => setOpen(event.currentTarget.open)} className="ml-2">
      <summary className="focus-ring-primary cursor-pointer py-2 text-sm font-semibold text-foreground">
        {category} <span className="text-xs font-normal text-muted">({count})</span>
      </summary>
      {open && children()}
    </details>
  );
}
