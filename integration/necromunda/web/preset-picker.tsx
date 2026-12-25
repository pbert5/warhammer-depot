import { currency, isMob } from './gork';
import { ExternalLink, Plus } from 'lucide-react';
import { Picture } from './photos';
import { Profile } from './reference';
import { presetsFor, type Preset } from './presets';
import { FighterDetail } from './fighter-detail';
import { Glyph } from './glyph';
import { GearDetail } from './gork-library';
import { guideFor } from './gang-guide-data';

type Edition = '2023' | '2026';

interface Props {
  house: string;
  variant?: string;
  edition: Edition;
  onEdition: (edition: Edition) => void;
  onPick: (preset?: Preset) => void;
}

const list = (items: string[] | undefined) => items?.filter(Boolean) ?? [];

/** The first step of adding a fighter. Cards deliberately expose all of the
 * defaults before a player commits to editing the fighter. */
export function PresetPicker({ house, variant, edition, onEdition, onPick }: Props) {
  const presets = presetsFor(house, edition, variant);
  const guide = guideFor(house) && !['House Cawdor', 'House Delaque', 'House Escher', 'House Orlock'].includes(house);
  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="fighter-preset-picker">
      <div className="flex min-w-0 items-start gap-3 border-b border-border-subtle pb-3">
        <div className="min-w-0 flex-1">
          <p className="type-label text-accent">
            <Glyph kind="gang" name={house} className="mr-1 size-4" />
            {house}
          </p>
          <h2 className="mt-1 text-lg font-bold text-foreground">Choose a fighter</h2>
        </div>
        {isMob(house) ? (
          <span className="type-label">Gorkamunda · N26</span>
        ) : guide ? (
          <span className="type-label">Necromunda · N26</span>
        ) : (
          <label className="flex w-32 shrink-0 flex-col gap-1" htmlFor="fighter-preset-edition">
            <span className="type-label">Edition</span>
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
        )}
      </div>

      <button
        type="button"
        className="group flex min-h-24 items-center gap-3 rounded-sm border border-dashed border-border-accent bg-surface-accent p-3 text-left transition-colors hover:bg-surface-soft focus-ring-primary"
        aria-label="Add custom"
        onClick={() => onPick()}
      >
        <span className="grid size-14 shrink-0 place-items-center rounded-sm border border-border-accent bg-surface-card text-accent">
          <Plus size={23} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-foreground">Add custom</span>
          <span className="mt-0.5 block text-sm text-muted">Start with a blank profile.</span>
        </span>
        <span
          className="text-xl text-accent transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        >
          →
        </span>
      </button>

      {presets.length ? (
        <div className="grid min-w-0 gap-3">
          {presets.map((preset) => (
            <PresetCard
              key={`${edition}-${preset.house}-${preset.name}`}
              preset={preset}
              house={house}
              edition={edition}
              onPick={onPick}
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

function PresetCard({
  preset,
  house,
  edition,
  onPick
}: {
  preset: Preset;
  house: string;
  edition: Edition;
  onPick: (preset: Preset) => void;
}) {
  const details = { house, edition, links: preset.url };
  return (
    <article className="relative flex min-w-0 flex-col overflow-hidden rounded-sm border border-border-subtle bg-surface-card shadow-sm transition-shadow hover:shadow-md">
      <div className="relative z-10 flex min-w-0 gap-3 p-3">
        <span>
          <Picture name={preset.name} house={house} size="portrait" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="type-label text-accent">
            <Glyph
              kind="fighter"
              name={preset.name}
              role={preset.role}
              className="mr-1 size-4"
            />
            {preset.role}
            {preset.hired ? ' · Hired gun' : ''}
          </p>
          <h3 className="mt-1 break-words text-base font-bold text-foreground">{preset.name}</h3>
          <p className="mt-1 text-sm text-muted">{preset.guidance ?? flavorFor(preset)}</p>
        </div>
        <div className="shrink-0 text-right">
          <span className="type-label">Base</span>
          <p className="text-lg font-bold tabular-nums text-foreground">
            <Glyph
              kind="cost"
              name={currency(house)}
              className="mr-1 size-4"
            />
            {preset.cost} {currency(house)}
          </p>
        </div>
      </div>
      <div className="relative z-10 grid gap-3 border-t border-border-subtle bg-surface-muted p-3 text-sm">
        <div>
          <h4 className="type-label mb-1">
            Profile · {preset.xp ?? 0} {isMob(house) ? 'Skars' : 'XP'}
          </h4>
          <Profile stats={preset.stats} edition={edition} save={preset.save} />
        </div>
        <DetailList
          title="Starting weapons & gear"
          kind="equipment"
          values={list(preset.equipment)}
          {...details}
        />
        <DetailList title="Starting skills" kind="skill" values={list(preset.skills)} {...details} />
        {preset.rules?.length ? (
          <DetailList title="Rules" kind="rule" values={preset.rules} {...details} />
        ) : null}
        {preset.primary?.length ? (
          <DetailList title="Primary skill sets" kind="skill" values={preset.primary} {...details} />
        ) : null}
        {preset.secondary && (
          <DetailList
            title="Secondary skill sets"
            kind="skill"
            values={preset.secondary}
            {...details}
          />
        )}
        {preset.freeSkill ? (
          <p className="text-xs text-muted">
            <span className="font-bold text-foreground">Free skill</span> Choose one skill during
            customization.
          </p>
        ) : null}
      </div>
      <div className="flex items-center gap-2 border-t border-border-subtle p-3">
        {preset.url ? (
          <a
            className="relative z-10 focus-ring-primary inline-flex min-h-9 items-center gap-1 text-xs font-bold text-accent hover:underline"
            href={preset.url}
            target="_blank"
            rel="noreferrer"
          >
            Source <ExternalLink size={13} aria-hidden="true" />
          </a>
        ) : null}
        <button
          type="button"
          aria-label={`Choose ${preset.name}`}
          onClick={() => onPick(preset)}
          className="focus-ring-primary ml-auto min-h-10 shrink-0 cursor-pointer rounded-sm px-2 text-sm font-bold text-accent hover:bg-surface-accent hover:underline"
        >
          Choose {preset.name} →
        </button>
      </div>
    </article>
  );
}

function DetailList({
  title,
  kind,
  values,
  house,
  edition,
  links
}: {
  title: string;
  kind: 'equipment' | 'skill' | 'rule';
  values: string[];
  house: string;
  edition: Edition;
  links?: string;
}) {
  return (
    <div>
      <h4 className="type-label mb-1">{title}</h4>
      {values.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {values.map((value) => (
            <li className="pointer-events-auto min-w-0" key={value}>
              {kind === 'equipment' && isMob(house) ? (
                <GearDetail name={value} house={house} url={links} />
              ) : (
                <FighterDetail kind={kind} name={value} url={links} edition={edition} />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted">None listed</p>
      )}
    </div>
  );
}

function flavorFor(preset: Preset) {
  const role = preset.role.toLowerCase();
  if (preset.hired)
    return 'A patient hunter who knows the value of a clear sightline and a quiet exit.';
  if (role.includes('pet') || role.includes('beast'))
    return 'A loyal shadow at its handler’s heels, ready to pounce.';
  if (role.includes('leader') || role.includes('boss') || role.includes('champion'))
    return 'A veteran commander whose presence keeps the gang focused when the shooting starts.';
  if (role.includes('special'))
    return 'A specialist built around a distinctive battlefield job and a carefully chosen loadout.';
  if (role.includes('prospect') || role.includes('juve'))
    return 'A fast-rising recruit with room to grow into a dangerous and dependable fighter.';
  if (role.includes('brute'))
    return 'A powerful close-quarters threat who brings muscle and momentum to the crew.';
  return 'A dependable line fighter ready to hold ground, work the angles, and earn their place in the gang.';
}

export default PresetPicker;
