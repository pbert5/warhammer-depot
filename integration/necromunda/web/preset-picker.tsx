import { useEffect, useMemo, useState } from 'react';
import { itemCost, type Fighter, type Item, type NecromundaCollection } from './model';
import { ownedFighterAvailability } from './collection-hints';
import { availableFighters, requestCollection } from './collection-stock';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { Button } from '@/components/ui';
import { CompactPresetPicker, PresetGrant } from './compact-preset-picker';
import { Picture } from './photos';
import { Glyph } from './glyph';
import { Profile, SkillButton } from './fighter-context';
import { presetsFor, type Edition, type Preset } from './presets';
import { loadoutsFor, type Loadout } from './preset-loadouts';
import { ProfileNotes } from './fighter-detail';
import { EquipmentCard, EquipmentIcon } from './equipment-card';
import { equipmentFor } from './equipment-profile';
import { ContextButton } from './context';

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

/** Compare presets in the list and inspect one at a time before choosing. */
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
  const available = availableFighters(collection?.items ?? [], roster, house, presets);
  const otherModels = ownedFighterAvailability(collection?.items ?? [], roster, house).filter(
    (item) => !presets.some((preset) => preset.name === item.name)
  );
  const loadoutKey = (preset: Preset) => `${edition}:${preset.house}:${preset.name}`;
  const optionsFor = (preset: Preset) =>
    includeLoadouts && !preserveEquipment ? (suggestions.get(preset) ?? []) : [];
  const selectedIndex = (preset: Preset) => selectedLoadouts[loadoutKey(preset)] ?? 0;
  const pick = (preset: Preset) =>
    onPick(preset, optionsFor(preset)[selectedIndex(preset)]);
  const loadoutToggle = !preserveEquipment && hasSuggestions && (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold text-foreground">
      <input
        type="checkbox"
        className="size-4 accent-[var(--color-accent)]"
        checked={includeLoadouts}
        onChange={(event) => onIncludeLoadouts(event.target.checked)}
      />
      Include loadouts
    </label>
  );
  const hints = (
    <>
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
        <details
          data-testid="collection-fighter-hints"
          className="min-w-0 rounded-sm border border-border-subtle px-2"
        >
          <summary className="focus-ring-primary min-h-11 cursor-pointer content-center text-sm font-semibold text-accent">
            From your collection
          </summary>
          <p className="mb-2 text-xs text-muted">
            Matching models left after counting this gang’s fighters, excluding dead and retired
            fighters. Picking a profile leaves your collection unchanged.
          </p>
          <div className="flex flex-wrap gap-2 pb-2">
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
            <details className="pb-2">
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
        </details>
      )}
    </>
  );
  return (
    <CompactPresetPicker
      presets={presets}
      edition={edition}
      onEdition={onEdition}
      onPick={(preset) => (preset ? pick(preset) : onPick())}
      controls={loadoutToggle}
      hints={hints}
      thumbnail={(preset) => (
        <Picture
          name={preset.name}
          house={preset.house}
          size="thumbnail"
          fallback={
            <span className="grid size-11 shrink-0 place-items-center rounded-sm bg-surface-muted text-accent">
              <Glyph kind="fighter" name={preset.name} role={preset.role} className="size-5" />
            </span>
          }
        />
      )}
      cost={(preset) => (
        <PresetCost preset={preset} loadout={optionsFor(preset)[selectedIndex(preset)]} compact />
      )}
      summary={(preset) => (
        <PresetSummary
          preset={preset}
          house={house}
          edition={edition}
          loadout={optionsFor(preset)[selectedIndex(preset)]}
        />
      )}
      detail={(preset, choose) => (
        <PresetCard
          preset={preset}
          house={house}
          edition={edition}
          onPick={choose}
          loadouts={optionsFor(preset)}
          selectedLoadout={selectedIndex(preset)}
          onLoadout={(index) =>
            setSelectedLoadouts((current) => ({ ...current, [loadoutKey(preset)]: index }))
          }
        />
      )}
    />
  );
}

function PresetSummary({
  preset,
  house,
  edition,
  loadout
}: {
  preset: Preset;
  house: string;
  edition: Edition;
  loadout?: Loadout;
}) {
  const kit = preset.equipment.map((name) => ({ name, cost: 0 }));
  return (
    <>
      <Profile compact name={preset.name} stats={preset.stats} save={preset.save} edition={edition} />
      <div className="flex min-w-0 flex-wrap items-center gap-x-3">
        <PresetGrant label="Included gear">
          {kit.length ? (
            <PresetGear items={kit} house={house} edition={edition} preset={preset} />
          ) : (
            <span className="text-muted">None</span>
          )}
        </PresetGrant>
        {loadout && (
          <PresetGrant label="Loadout">
            <PresetGear items={loadout.items} house={house} edition={edition} preset={preset} paid />
          </PresetGrant>
        )}
        {(preset.skills.length > 0 || preset.freeSkill) && (
          <PresetGrant label="Skills">
            {preset.skills.map((name) => (
              <SkillButton key={name} name={name} edition={edition} compact />
            ))}
            {preset.freeSkill && (
              <ContextButton
                className="min-h-6 font-semibold text-accent underline decoration-dotted underline-offset-2"
                info={{
                  title: 'Free starting skill',
                  subject: preset.name,
                  details: (
                    <>
                      <p>Choose one additional starting skill from the fighter’s primary skill sets.</p>
                      <div className="flex flex-wrap gap-1">
                        {preset.primary?.map((name) => (
                          <SkillButton key={name} name={name} edition={edition} />
                        ))}
                      </div>
                    </>
                  ),
                  source: preset.url
                }}
              >
                1 free choice
              </ContextButton>
            )}
          </PresetGrant>
        )}
        {!!preset.xp && <span className="text-xs tabular-nums text-muted">{preset.xp} starting XP</span>}
      </div>
    </>
  );
}

function PresetGear({
  items,
  house,
  edition,
  preset,
  paid
}: {
  items: Item[];
  house: string;
  edition: Edition;
  preset: Preset;
  paid?: boolean;
}) {
  return items.map((item, index) => {
    const entry = equipmentFor(item.name, edition, house);
    return (
      <ContextButton
        key={index}
        className="inline-flex min-h-6 max-w-full items-center gap-1 text-left font-semibold text-accent underline decoration-dotted underline-offset-2 [overflow-wrap:anywhere]"
        info={{
          title: item.name,
          subject: preset.name,
          value: paid ? item.cost + ' cr' : 'Included',
          details: (
            <EquipmentCard
              item={item}
              entry={entry}
              house={house}
              edition={edition}
              showCost={false}
              fighter={preset}
            />
          )
        }}
      >
        <EquipmentIcon name={item.name} entry={entry} />
        <span className="min-w-0">{item.name}</span>
      </ContextButton>
    );
  });
}

function PresetCost({
  preset,
  loadout,
  compact
}: {
  preset: Preset;
  loadout?: Loadout;
  compact?: boolean;
}) {
  const optionalCost = loadout ? itemCost(loadout.items) : 0;
  const totalCost = preset.cost + optionalCost;
  return (
    <ContextButton
      className="min-h-11 shrink-0 text-right"
      info={{
        title: loadout ? 'Fighter cost' : 'Base cost',
        subject: preset.name,
        value: totalCost + ' cr',
        details: loadout
          ? `${preset.cost} cr base + ${optionalCost} cr for ${loadout.style}. Starting equipment is included in the base cost.`
          : 'This is the recruitment cost before optional gear. Included equipment adds no extra credits.',
        source: preset.url
      }}
    >
      <span className="type-label">{loadout ? 'Total' : 'Base'}</span>
      <span
        className={`block whitespace-nowrap font-bold tabular-nums text-accent ${compact ? 'text-sm' : 'text-lg'}`}
      >
        {totalCost} cr
      </span>
      {loadout && !compact && (
        <span className="block text-xs tabular-nums text-muted">+{optionalCost} cr gear</span>
      )}
    </ContextButton>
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
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-sm border border-border-subtle bg-surface-card shadow-sm transition-shadow hover:shadow-md">
      <div className="flex min-w-0 gap-3 p-3">
        <Picture
          name={preset.name}
          house={preset.house}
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
                    Full fighter reference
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
        <PresetCost preset={preset} loadout={chosenLoadout} />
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
