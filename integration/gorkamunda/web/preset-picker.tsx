import { currency, isMob } from './gork';
import { ExternalLink } from 'lucide-react';
import { Picture } from './photos';
import { Profile } from './reference';
import { presetsFor, type Preset } from './presets';
import { FighterDetail } from './fighter-detail';
import { Glyph } from './glyph';
import { GearDetail } from './gork-library';
import { CompactPresetPicker, PresetGrant } from '../necromunda/compact-preset-picker';
import { ContextButton, ContextProvider } from '../necromunda/context';
import { Profile as BasicProfile } from '../necromunda/fighter-context';
import { startingChoices } from './gork-recruit';
import { RuleText } from '../necromunda/rule-text';

type Edition = '2023' | '2026';

interface Props {
  house: string;
  variant?: string;
  edition: Edition;
  onEdition: (edition: Edition) => void;
  onPick: (preset?: Preset) => void;
}

const list = (items: string[] | undefined) => items?.filter(Boolean) ?? [];

export function PresetPicker({ house, variant, edition, onEdition, onPick }: Props) {
  return (
    <ContextProvider>
      <CompactPresetPicker
        presets={presetsFor(house, edition, variant)}
        edition={edition}
        onEdition={isMob(house) ? undefined : onEdition}
        onPick={onPick}
        thumbnail={(preset) => (
          <Picture
            name={preset.name}
            house={house}
            size="thumbnail"
            fallback={
              <span className="grid size-11 shrink-0 place-items-center rounded-sm bg-surface-muted text-accent">
                <Glyph kind="fighter" name={preset.name} role={preset.role} className="size-5" />
              </span>
            }
          />
        )}
        cost={(preset) => <PresetCost preset={preset} house={house} />}
        detail={(preset, choose) => (
          <PresetCard preset={preset} house={house} edition={edition} onPick={choose} />
        )}
        summary={(preset) => <PresetSummary preset={preset} house={house} edition={edition} />}
      />
    </ContextProvider>
  );
}

function PresetSummary({
  preset,
  house,
  edition
}: {
  preset: Preset;
  house: string;
  edition: Edition;
}) {
  const mob = isMob(house);
  const choices = mob ? startingChoices(preset) : [];
  const specialisation = preset.name === 'Boy' || preset.name === 'Aktivist';
  return (
    <>
      <BasicProfile
        compact
        name={preset.name}
        stats={preset.stats}
        edition={edition}
        save={preset.save}
        source={preset.url}
      />
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 text-xs text-muted">
        <PresetGrant label="Kit">
          {preset.equipment.length ? (
            preset.equipment.map((name) =>
              mob ? (
                <GearDetail key={name} house={house} name={name} url={preset.url} compact />
              ) : (
                <FighterDetail
                  key={name}
                  kind="equipment"
                  name={name}
                  url={preset.url}
                  edition={edition}
                />
              )
            )
          ) : (
            <span>None included</span>
          )}
        </PresetGrant>
        {(preset.skills.length > 0 || choices.length > 0) && (
          <PresetGrant label="Skills">
            {preset.skills.map((name) => (
              <FighterDetail
                key={name}
                kind="skill"
                name={name}
                url={preset.url}
                edition={edition}
              />
            ))}
            {choices.length > 0 && (
              <ContextButton
                className="min-h-6 text-xs font-semibold text-accent underline decoration-dotted underline-offset-2"
                info={{
                  title: specialisation ? 'Starting specialisation' : 'Free starting skill',
                  subject: preset.name,
                  details: (
                    <ul className="list-disc ps-4">
                      {choices.map(({ value, label }) => (
                        <li key={value}>
                          <FighterDetail kind="skill" name={value} edition="2026" />
                          <span className="ml-1 text-muted">({label.split(' · ')[0]})</span>
                        </li>
                      ))}
                    </ul>
                  ),
                  source: preset.url
                }}
              >
                {specialisation ? '1 specialisation choice' : '1 free skill'}
              </ContextButton>
            )}
          </PresetGrant>
        )}
        {!!preset.xp && (
          <span className="whitespace-nowrap tabular-nums">
            {preset.xp} {mob ? 'Skars' : 'XP'}
          </span>
        )}
      </div>
    </>
  );
}

function PresetCost({ preset, house }: { preset: Preset; house: string }) {
  const value = preset.cost + ' ' + currency(house);
  return (
    <ContextButton
      className="min-h-11 shrink-0 text-right"
      info={{
        title: 'Base cost',
        subject: preset.name,
        value,
        details:
          'This is the profile’s recruitment cost. Check the draft for the total with equipment.',
        source: preset.url
      }}
    >
      <span className="type-label block">Base</span>
      <span className="block whitespace-nowrap text-sm font-bold tabular-nums text-accent">
        {value}
      </span>
    </ContextButton>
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
            <Glyph kind="fighter" name={preset.name} role={preset.role} className="mr-1 size-4" />
            {preset.role}
            {preset.hired ? ' · Hired gun' : ''}
          </p>
          <p className="mt-1 break-words text-sm text-muted">
            <RuleText text={preset.guidance ?? flavorFor(preset)} edition={edition} />
          </p>
        </div>
        <PresetCost preset={preset} house={house} />
      </div>
      <div className="relative z-10 grid gap-3 border-t border-border-subtle bg-surface-muted p-3 text-sm">
        <div>
          <h3 className="type-label mb-1">
            Profile · {preset.xp ?? 0} {isMob(house) ? 'Skars' : 'XP'}
          </h3>
          <Profile stats={preset.stats} edition={edition} save={preset.save} />
        </div>
        <DetailList
          title="Starting weapons & gear"
          kind="equipment"
          values={list(preset.equipment)}
          {...details}
        />
        <DetailList
          title="Starting skills"
          kind="skill"
          values={list(preset.skills)}
          {...details}
        />
        {preset.rules?.length ? (
          <DetailList title="Rules" kind="rule" values={preset.rules} {...details} />
        ) : null}
        {preset.primary?.length ? (
          <DetailList
            title="Primary skill sets"
            kind="skill"
            values={preset.primary}
            {...details}
          />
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
      <h3 className="type-label mb-1">{title}</h3>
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
