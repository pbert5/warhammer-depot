import { useId, useRef, useState, type ReactNode } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import { Button, Sheet } from '@/components/ui';
import { CardNavigation } from '@/components/shared/card-navigation';
import type { Edition } from './presets';

type FighterPreset = {
  name: string;
  house: string;
  role: string;
  hired: boolean;
  variant?: string;
};

interface Props<T extends FighterPreset> {
  presets: T[];
  edition: Edition;
  onEdition?: (edition: Edition) => void;
  onPick: (preset?: T) => void;
  thumbnail: (preset: T) => ReactNode;
  cost: (preset: T) => ReactNode;
  summary: (preset: T) => ReactNode;
  detail: (preset: T, choose: (preset: T) => void) => ReactNode;
  controls?: ReactNode;
  hints?: ReactNode;
}

export function PresetGrant({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex min-w-0 max-w-full flex-wrap items-center gap-x-1.5 text-xs leading-snug"
    >
      <span className="text-[11px] font-semibold leading-tight text-muted">{label}</span>
      {children}
    </div>
  );
}

export function CompactPresetPicker<T extends FighterPreset>({
  presets,
  edition,
  onEdition,
  onPick,
  thumbnail,
  cost,
  summary,
  detail,
  controls,
  hints
}: Props<T>) {
  const [query, setQuery] = useState('');
  const [inspected, setInspected] = useState<T>();
  const detailTrigger = useRef<HTMLButtonElement>(null);
  const roleId = useId();
  const search = query.trim().toLowerCase();
  const matches = presets.filter((preset) =>
    [preset.name, preset.role, preset.variant, preset.hired && 'Hired gun'].some(
      (value) => typeof value === 'string' && value.toLowerCase().includes(search)
    )
  );
  const presetId = (preset: T) => `${edition}:${preset.house}:${preset.name}`;
  const searchInput = (
    <input
      type="search"
      aria-label="Search fighters"
      placeholder="Search fighters"
      className="input-base min-h-11 min-w-0 flex-1 text-sm"
      value={query}
      onChange={(event) => setQuery(event.target.value)}
    />
  );
  const addCustom = (
    <Button
      type="button"
      size="sm"
      variant="ghost"
      className="ml-auto min-h-11 shrink-0"
      onClick={() => onPick()}
    >
      <Plus size={16} aria-hidden="true" />
      Add custom
    </Button>
  );
  return (
    <div className="flex min-w-0 flex-col gap-2" data-testid="fighter-preset-picker">
      <div className="flex min-w-0 gap-2">
        {searchInput}
        {onEdition ? (
          <select
            aria-label="Preset edition"
            className="input-base min-h-11 w-auto shrink-0 text-sm"
            value={edition}
            onChange={(event) => onEdition(event.target.value as Edition)}
          >
            <option value="2023">2023 presets</option>
            <option value="2026">2026 presets</option>
          </select>
        ) : !controls && addCustom}
      </div>
      {(onEdition || controls) && (
        <div className="flex items-center justify-between gap-2">
          {controls}
          {addCustom}
        </div>
      )}
      {hints}
      {matches.length > 0 ? (
        <ul
          aria-label="Fighter presets"
          className="divide-y divide-border-subtle rounded-sm border border-border-subtle bg-surface-card"
        >
          {matches.map((preset, index) => (
            <li key={presetId(preset)} className="min-w-0">
              <article className="grid min-w-0 gap-1 px-2 pt-1 pb-1.5">
                <div className="flex min-w-0 items-center gap-2">
                  {thumbnail(preset)}
                  <button
                    type="button"
                    aria-label={`View ${preset.name} details`}
                    aria-describedby={`${roleId}-${index}`}
                    aria-haspopup="dialog"
                    className="focus-ring-primary flex min-h-11 min-w-0 flex-1 items-center gap-1.5 text-left text-accent hover:underline"
                    onClick={(event) => {
                      detailTrigger.current = event.currentTarget;
                      setInspected(preset);
                    }}
                  >
                    <span className="min-w-0 [overflow-wrap:anywhere]">
                      <span className="block text-sm font-bold leading-tight">{preset.name}</span>
                      <span
                        id={`${roleId}-${index}`}
                        className="block text-xs leading-tight text-muted"
                      >
                        {[preset.role, preset.hired && 'Hired gun', preset.variant]
                          .filter(Boolean)
                          .join(' · ')}
                      </span>
                    </span>
                    <ChevronRight size={14} aria-hidden="true" className="shrink-0" />
                  </button>
                  {cost(preset)}
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="min-h-11 shrink-0 px-2.5"
                    aria-label={`Choose ${preset.name}`}
                    onClick={() => onPick(preset)}
                  >
                    Choose
                  </Button>
                </div>
                {summary(preset)}
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <div
          role="status"
          className="rounded-sm border border-border-subtle bg-surface-muted p-3 text-sm text-muted"
        >
          {presets.length
            ? 'No fighters match your search.'
            : 'No presets available. You can add a custom fighter.'}
        </div>
      )}
      {inspected && (
        <Sheet
          open
          title={inspected.name}
          bodyKey={presetId(inspected)}
          footer={(
            <CardNavigation
              ids={matches.map(presetId)}
              selectedId={presetId(inspected)}
              onSelect={(id) => {
                const next = matches.find((preset) => presetId(preset) === id);
                if (next) setInspected(next);
              }}
              label="Fighter preset navigation"
              currentLabel={inspected.name}
            />
          )}
          onClose={() => {
            setInspected(undefined);
            requestAnimationFrame(() => detailTrigger.current?.focus({ preventScroll: true }));
          }}
          data-testid="fighter-preset-detail"
        >
          {detail(inspected, (preset) => {
            setInspected(undefined);
            onPick(preset);
          })}
        </Sheet>
      )}
    </div>
  );
}
