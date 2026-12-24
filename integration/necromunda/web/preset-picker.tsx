import { ExternalLink, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui';
import { Picture } from './photos';
import { Profile } from './reference';
import { presetsFor, type Preset } from './presets';
import { RuleDetail } from './rule-detail';

type Edition = '2023' | '2026';

interface Props {
  house: string;
  edition: Edition;
  onEdition: (edition: Edition) => void;
  onPick: (preset?: Preset) => void;
}

const list = (items: string[] | undefined) => items?.filter(Boolean) ?? [];

/** The first step of adding a fighter. Cards deliberately expose all of the
 * defaults before a player commits to editing the fighter. */
export function PresetPicker({ house, edition, onEdition, onPick }: Props) {
  const presets = presetsFor(house, edition);
  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="fighter-preset-picker">
      <div className="flex min-w-0 items-start gap-3 border-b border-border-subtle pb-3">
        <div className="min-w-0 flex-1">
          <p className="type-label text-accent">Start with a profile</p>
          <h2 className="mt-1 text-lg font-bold text-foreground">Choose a fighter preset</h2>
          <p className="mt-1 max-w-2xl text-sm text-muted">
            Review the profile, starting equipment and skills, then customize anything in the next step.
          </p>
        </div>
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
      </div>

      <button
        type="button"
        className="group flex min-h-24 items-center gap-3 rounded-sm border border-dashed border-border-accent bg-surface-accent p-3 text-left transition-colors hover:bg-surface-soft focus-ring-primary"
        aria-label="Add custom"
        onClick={() => onPick()}
      >
        <span className="grid size-14 shrink-0 place-items-center rounded-sm border border-border-accent bg-surface-card text-accent">
          <Sparkles size={23} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold text-foreground">Add custom</span>
          <span className="mt-0.5 block text-sm text-muted">Create a blank fighter and enter every profile detail yourself.</span>
        </span>
        <span className="text-xl text-accent transition-transform group-hover:translate-x-0.5" aria-hidden="true">→</span>
      </button>

      {presets.length ? (
        <div className="grid min-w-0 gap-3">
          {presets.map((preset) => <PresetCard key={`${edition}-${preset.house}-${preset.name}`} preset={preset} house={house} onPick={onPick} />)}
        </div>
      ) : (
        <div className="rounded-sm border border-border-subtle bg-surface-muted p-4 text-sm text-muted">
          No presets are available for this house in the {edition} edition yet. Choose Add custom to continue.
        </div>
      )}
    </div>
  );
}

function PresetCard({ preset, house, onPick }: { preset: Preset; house: string; onPick: (preset: Preset) => void }) {
  const details = preset as Preset & { flavor?: string; description?: string; rules?: string[]; url?: string; primary?: string | string[]; freeSkill?: boolean };
  const equipment = list(preset.equipment);
  const skills = list(preset.skills);
  return (
    <article className="relative flex min-w-0 flex-col overflow-hidden rounded-sm border border-border-subtle bg-surface-card shadow-sm transition-shadow hover:shadow-md">
      <button type="button" aria-label={`Choose ${preset.name}`} className="absolute inset-0 z-0 cursor-pointer rounded-sm focus-ring-primary" onClick={() => onPick(preset)} />
      <div className="relative z-10 flex min-w-0 gap-3 p-3 pointer-events-none">
        <span className="pointer-events-auto"><Picture name={preset.name} house={house} size="reference" /></span>
        <div className="min-w-0 flex-1">
          <p className="type-label text-accent">{preset.role}{preset.hired ? ' · Hired gun' : ''}</p>
          <h3 className="mt-1 break-words text-base font-bold text-foreground">{preset.name}</h3>
          <p className="mt-1 text-sm text-muted">{details.flavor ?? details.description ?? flavorFor(preset)}</p>
        </div>
        <div className="shrink-0 text-right">
          <span className="type-label">Base</span>
          <p className="text-lg font-bold tabular-nums text-foreground">{preset.cost} cr</p>
        </div>
      </div>
      <div className="relative z-10 grid gap-3 border-t border-border-subtle bg-surface-muted p-3 text-sm pointer-events-none">
        <div>
          <h4 className="type-label mb-1">Profile</h4>
          <Profile stats={preset.stats} />
        </div>
        <DetailList title="Default weapons" values={equipment} />
        <DetailList title="Skills" values={skills} />
        {details.rules?.length ? <DetailList title="Rules" values={details.rules} links={details.url} /> : null}
        {details.primary ? <p className="text-xs text-muted"><span className="font-bold text-foreground">Primary weapon</span> {Array.isArray(details.primary) ? details.primary.join(', ') : details.primary}</p> : null}
        {details.freeSkill ? <p className="text-xs text-muted"><span className="font-bold text-foreground">Special rule</span> Choose one skill during customization.</p> : null}
      </div>
      <div className="relative z-10 flex items-center gap-2 border-t border-border-subtle p-3 pointer-events-none">
        {details.url ? <a className="pointer-events-auto focus-ring-primary inline-flex min-h-9 items-center gap-1 text-xs font-bold text-accent hover:underline" href={details.url} target="_blank" rel="noreferrer">Source <ExternalLink size={13} aria-hidden="true" /></a> : null}
        <Button type="button" size="sm" className="pointer-events-auto ml-auto" onClick={() => onPick(preset)} aria-label={`Choose ${preset.name}`}>
          Choose
        </Button>
      </div>
    </article>
  );
}

function DetailList({ title, values, links }: { title: string; values: string[]; links?: string }) {
  return (
    <div>
      <h4 className="type-label mb-1">{title}</h4>
      {values.length ? <ul className="flex flex-wrap gap-1.5">{values.map((value) => <li className="pointer-events-auto" key={value}><RuleDetail name={value} url={links} /></li>)}</ul> : <p className="text-xs text-muted">None</p>}
    </div>
  );
}

function flavorFor(preset: Preset) {
  const role = preset.role.toLowerCase();
  if (role.includes('leader') || role.includes('boss') || role.includes('champion')) return 'A veteran commander whose presence keeps the gang focused when the shooting starts.';
  if (role.includes('special')) return 'A specialist built around a distinctive battlefield job and a carefully chosen loadout.';
  if (role.includes('prospect') || role.includes('juve')) return 'A fast-rising recruit with room to grow into a dangerous and dependable fighter.';
  if (role.includes('brute')) return 'A powerful close-quarters threat who brings muscle and momentum to the crew.';
  return 'A dependable line fighter ready to hold ground, work the angles, and earn their place in the gang.';
}

export default PresetPicker;
