import { useEffect, useMemo, useState } from 'react';
import { itemCost, type Fighter, type NecromundaCollection } from './model';
import { ownedFighterAvailability } from './collection-hints';
import { availableFighters, requestCollection } from './collection-stock';
import { ChevronDown, ExternalLink, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';
import { Picture } from './photos';
import { Glyph } from './glyph';
import { Profile } from './fighter-context';
import { presetsFor, type Edition, type Preset } from './presets';
import { loadoutsFor, type Loadout } from './preset-loadouts';
import { ProfileNotes } from './fighter-detail';
import { EquipmentCard, EquipmentIcon } from './equipment-card';
import { equipmentFor } from './equipment-profile';
import { ContextButton } from './context';
import { guideFor } from './gang-guide-data';

interface Props {
  profileId: string;
  roster: Fighter[];
  house: string;
  variant?: string;
  edition: Edition;
  onEdition: (edition: Edition) => void;
  onPick: (preset?: Preset, loadout?: Loadout) => void;
  includeLoadouts: boolean;
  onIncludeLoadouts: (value: boolean) => void;
  preserveEquipment: boolean;
}

/** The first step of adding a fighter. Cards deliberately expose all of the
 * defaults before a player commits to editing the fighter. */
export function PresetPicker({
  profileId,
  roster,
  house,
  variant,
  edition,
  onEdition,
  onPick,
  includeLoadouts,
  onIncludeLoadouts,
  preserveEquipment
}: Props) {
  const [collection, setCollection] = useState<NecromundaCollection | null>();
  const [selectedLoadouts, setSelectedLoadouts] = useState<Record<string, number>>({});
  useEffect(() => {
    const controller = new AbortController();
    requestCollection<NecromundaCollection>(profileId, { signal: controller.signal })
      .then((result) => {
        if (!controller.signal.aborted) setCollection(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setCollection(null);
      });
    return () => controller.abort();
  }, [profileId]);
  const presets = useMemo(() => presetsFor(house, edition, variant), [house, edition, variant]);
  const suggestions = useMemo(
    () => new Map(presets.map((preset) => [preset, loadoutsFor(preset, edition, variant)])),
    [presets, edition, variant]
  );
  const hasSuggestions = [...suggestions.values()].some((options) => options.length > 0);
  const guide = guideFor(house);
  const available = availableFighters(collection?.items ?? [], roster, house, presets);
  const otherModels = ownedFighterAvailability(collection?.items ?? [], roster, house).filter(
    (item) => !presets.some((preset) => preset.name === item.name)
  );
  const loadoutKey = (preset: Preset) => `${edition}:${preset.house}:${preset.name}`;
  const optionsFor = (preset: Preset) =>
    includeLoadouts && !preserveEquipment ? (suggestions.get(preset) ?? []) : [];
  const pick = (preset: Preset) =>
    onPick(preset, optionsFor(preset)[selectedLoadouts[loadoutKey(preset)] ?? 0]);
  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="fighter-preset-picker">
      <div className="flex flex-col gap-3 border-b border-border-subtle pb-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="type-label text-accent">Start with a profile</p>
          {guide && edition === '2026' && <p className="type-label">Necromunda · N26 guide</p>}
          <h2 className="mt-1 text-lg font-bold text-foreground">Choose a fighter preset</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Review the profile, starting equipment and skills, then customize anything in the next
            step.
          </p>
        </div>
        <label
          className="flex shrink-0 flex-col gap-1 sm:items-end"
          htmlFor="fighter-preset-edition"
        >
          <span className="type-label">Rules edition</span>
          <select
            id="fighter-preset-edition"
            aria-label="Preset edition"
            className="input-base h-10 text-sm"
            value={edition}
            onChange={(event) => onEdition(event.target.value as Edition)}
          >
            <option value="2023">2023 presets</option>
            <option value="2026">2026 presets</option>
          </select>
        </label>
      </div>
      {!preserveEquipment && hasSuggestions && (
        <div className="flex flex-col gap-2 rounded-sm border border-border-accent bg-surface-accent p-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-bold text-foreground">
            <input
              type="checkbox"
              className="size-4 accent-[var(--color-accent)]"
              checked={includeLoadouts}
              onChange={(event) => onIncludeLoadouts(event.target.checked)}
            />
            Include loadouts
          </label>
          <p className="max-w-xl text-xs text-muted">
            Choose a suggested style where available. Switch off for starting equipment only.
          </p>
        </div>
      )}
      {preserveEquipment && (
        <p className="rounded-sm border border-border-subtle bg-surface-muted p-3 text-xs text-muted">
          Your current equipment will be kept when you switch presets.
        </p>
      )}

      {collection === null && (
        <p className="text-xs text-muted">
          Collection unavailable. You can still choose any profile.
        </p>
      )}
      {(available.length > 0 || otherModels.length > 0) && (
        <section
          data-testid="collection-fighter-hints"
          aria-label="From your collection"
          className="grid min-w-0 gap-2 rounded-sm border border-border-accent p-3"
        >
          <h3 className="type-label text-accent">From your collection</h3>
          <p className="text-xs text-muted">
            Matching models left after counting this gang’s fighters, excluding dead and retired
            fighters. Picking a profile leaves your collection unchanged.
          </p>
          <div className="flex flex-wrap gap-2">
            {available.map(({ preset, available, owned, used }) => (
              <div key={preset.name}>
                <Button type="button" size="sm" variant="ghost" onClick={() => pick(preset)}>
                  <Glyph kind="fighter" name={preset.name} role={preset.role} />
                  {preset.name} · {available} available
                </Button>
                <p className="text-center text-xs text-muted">
                  {owned} owned · {used} in this gang
                </p>
              </div>
            ))}
          </div>
          {otherModels.length > 0 && (
            <details>
              <summary className="cursor-pointer text-sm text-accent">
                Other owned fighters · no matching preset in this list
              </summary>
              <ul className="text-sm text-muted">
                {otherModels.map(({ name, available }) => (
                  <li key={name}>
                    {name} · {available} available
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}
      <button
        type="button"
        aria-label="Add custom"
        className="group flex min-h-24 items-center gap-3 rounded-sm border border-dashed border-border-accent bg-surface-accent p-3 text-left transition-colors hover:bg-surface-soft focus-ring-primary"
        onClick={() => onPick()}
      >
        <span className="grid size-14 shrink-0 place-items-center rounded-sm border border-border-accent bg-surface-card text-accent">
          <Sparkles size={23} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-foreground">Add custom</span>
          <span className="mt-0.5 block text-sm text-muted">
            Create a blank fighter and enter every profile detail yourself.
          </span>
        </span>
        <span
          className="text-xl text-accent transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        >
          →
        </span>
      </button>

      {presets.length ? (
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          {presets.map((preset) => (
            <PresetCard
              key={`${edition}-${preset.house}-${preset.name}`}
              preset={preset}
              house={house}
              edition={edition}
              onPick={pick}
              loadouts={optionsFor(preset)}
              selectedLoadout={selectedLoadouts[loadoutKey(preset)] ?? 0}
              onLoadout={(index) =>
                setSelectedLoadouts((current) => ({ ...current, [loadoutKey(preset)]: index }))
              }
            />
          ))}
        </div>
      ) : (
        <div className="rounded-sm border border-border-subtle bg-surface-muted p-4 text-sm text-muted">
          No presets are available for this house in the {edition} edition yet. Choose Add custom to
          continue.
        </div>
      )}
    </div>
  );
}

export function PresetCard({
  onInspect,
  preset,
  house,
  edition,
  onPick,
  loadouts = [],
  selectedLoadout = 0,
  onLoadout
}: {
  preset: Preset;
  house: string;
  edition: Edition;
  onInspect?: () => void;
  onPick?: (preset: Preset) => void;
  loadouts?: Loadout[];
  selectedLoadout?: number;
  onLoadout?: (index: number) => void;
}) {
  const chosenLoadout = loadouts[selectedLoadout];
  const optionalCost = chosenLoadout ? itemCost(chosenLoadout.items) : 0;
  const totalCost = preset.cost + optionalCost;
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-sm border border-border-subtle bg-surface-card shadow-sm transition-shadow hover:shadow-md">
      <div className="flex min-w-0 gap-3 p-3">
        <Picture
          name={preset.name}
          house={house}
          size={onPick ? 'portrait' : 'reference'}
          onInspect={onInspect}
        />
        <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
          <p className="type-label text-accent">
            {preset.role}
            {preset.hired ? ' · Hired gun' : ''}
          </p>
          <h3 className="mt-1 break-words text-base font-bold text-foreground">
            {onInspect ? (
              <button
                type="button"
                aria-label={preset.name}
                aria-haspopup="dialog"
                className="focus-ring-primary min-h-10 cursor-pointer text-left text-accent hover:underline"
                onClick={onInspect}
              >
                <Glyph kind="fighter" name={preset.name} role={preset.role} /> {preset.name} →
              </button>
            ) : (
              <>
                <Glyph kind="fighter" name={preset.name} role={preset.role} />
                {onPick ? (
                  <a
                    className="focus-ring-primary text-accent hover:underline"
                    href={
                      '/necromunda/reference?' +
                      new URLSearchParams({
                        edition,
                        house: preset.house,
                        fighter: preset.name
                      })
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    {preset.name}
                  </a>
                ) : (
                  preset.name
                )}
              </>
            )}
          </h3>
          {preset.variant && <p className="text-xs text-muted">{preset.variant}</p>}
          {preset.xp != null && <p className="mt-1 text-sm text-muted">{preset.xp} starting XP</p>}
        </div>
        <ContextButton
          className="shrink-0 text-right"
          info={{
            title: chosenLoadout ? 'Fighter cost' : 'Base cost',
            subject: preset.name,
            value: totalCost + ' cr',
            details: chosenLoadout
              ? `${preset.cost} cr base + ${optionalCost} cr for ${chosenLoadout.style}. Starting equipment is included in the base cost.`
              : 'This is the recruitment cost before optional gear. Included equipment adds no extra credits.',
            source: preset.url
          }}
        >
          <span className="type-label">{chosenLoadout ? 'Total' : 'Base'}</span>
          <span className="block text-lg font-bold tabular-nums text-accent">{totalCost} cr</span>
          {chosenLoadout && (
            <span className="block text-xs tabular-nums text-muted">+{optionalCost} cr gear</span>
          )}
        </ContextButton>
      </div>
      <div className="grid gap-3 border-t border-border-subtle bg-surface-muted p-3 text-sm">
        <div>
          <h4 className="type-label mb-1">Profile</h4>
          <Profile name={preset.name} stats={preset.stats} save={preset.save} edition={edition} />
        </div>
        <div className="grid min-w-0 gap-1.5">
          <h4 className="type-label">Starting equipment</h4>
          {preset.equipment.length ? (
            preset.equipment.map((name, index) => (
              <EquipmentCard
                key={index}
                item={{ name, cost: 0 }}
                house={house}
                edition={edition}
                showCost={false}
              />
            ))
          ) : (
            <p className="text-xs text-muted">None included</p>
          )}
        </div>
        {chosenLoadout && (
          <div className="grid min-w-0 gap-1.5 rounded-sm border border-border-accent bg-surface-accent p-2">
            <label className="flex min-h-10 min-w-0 items-center gap-2 text-sm font-bold">
              <span className="type-label shrink-0">Loadout</span>
              {loadouts.length > 1 ? (
                <select
                  aria-label={`Loadout for ${preset.name}`}
                  className="input-base h-10 min-w-0 flex-1 text-sm"
                  value={selectedLoadout}
                  onChange={(event) => onLoadout?.(Number(event.target.value))}
                >
                  {loadouts.map((loadout, index) => (
                    <option key={loadout.style} value={index}>
                      {loadout.style} · {itemCost(loadout.items)} cr
                    </option>
                  ))}
                </select>
              ) : (
                <span className="min-w-0 text-sm text-foreground">
                  {loadouts[0].style} · {itemCost(loadouts[0].items)} cr
                </span>
              )}
            </label>
            {chosenLoadout.items.map((item) => (
              <details key={item.name} className="group min-w-0">
                <summary className="focus-ring-primary flex min-h-10 cursor-pointer list-none items-center gap-2 rounded-sm bg-surface-card px-2 text-sm hover:bg-surface-soft [&::-webkit-details-marker]:hidden">
                  <EquipmentIcon name={item.name} entry={equipmentFor(item.name, edition, house)} />
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{item.name}</span>
                  <span className="shrink-0 text-xs tabular-nums text-accent">{item.cost} cr</span>
                  <ChevronDown size={14} aria-hidden="true" className="shrink-0 group-open:rotate-180" />
                </summary>
                <EquipmentCard item={item} house={house} edition={edition} />
              </details>
            ))}
          </div>
        )}
        <ProfileNotes preset={preset} edition={edition} />
      </div>
      <div className="mt-auto flex items-center gap-2 border-t border-border-subtle p-3">
        {preset.url ? (
          <a
            className="focus-ring-primary inline-flex min-h-9 items-center gap-1 text-xs font-bold text-accent hover:underline"
            href={preset.url}
            target="_blank"
            rel="noreferrer"
          >
            Source <ExternalLink size={13} aria-hidden="true" />
          </a>
        ) : null}
        {onPick && (
          <Button
            type="button"
            size="sm"
            className="ml-auto h-auto min-h-10 min-w-0 whitespace-normal break-words"
            onClick={() => onPick(preset)}
            aria-label={`Choose ${preset.name}`}
          >
            Choose {preset.name}
          </Button>
        )}
      </div>
    </article>
  );
}
