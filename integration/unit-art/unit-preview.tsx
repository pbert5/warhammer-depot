import type { depot } from '@depot/core';
import { UnitGlyph } from './model-glyph';

const LIMIT = 4;

export function UnitPreview({ entries }: {
  entries: readonly { datasheet: depot.DatasheetRef }[];
}) {
  const units = new Map<string, depot.DatasheetRef>();
  for (const { datasheet } of entries) {
    units.set(datasheet.id, datasheet);
  }
  if (!units.size) return null;

  const visible = Array.from(units.values()).slice(0, LIMIT);
  const remaining = units.size - visible.length;
  const more = remaining === 1 ? '1 more unit type' : `${remaining} more unit types`;
  const description = [...visible.map(({ name }) => name), ...(remaining ? [more] : [])].join(', ');

  return (
    <span
      className="mt-2 flex flex-wrap items-center gap-1 text-accent"
      role="img"
      aria-label={`Unit preview: ${description}`}
      data-testid="unit-preview"
    >
      {visible.map((sheet) => (
        <span key={sheet.id} title={sheet.name} className="inline-flex min-h-7 min-w-7 items-center justify-center rounded-xs bg-surface-soft px-0.5">
          <UnitGlyph sheet={sheet} />
        </span>
      ))}
      {remaining > 0 && (
        <span title={more} className="px-1 font-mono text-[10px] font-medium text-muted">
          +{remaining}
        </span>
      )}
    </span>
  );
}
