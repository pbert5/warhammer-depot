import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { ProfileMark } from '@/battle/profile-mark';
import AppLayout from '@/components/layout';
import InfoChip from '@/components/shared/info-chip';
import { CardNavigation } from '@/components/shared/card-navigation';
import { Card, SectionHeader } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { profiles } from './profiles.json';
import type { EpicProfile } from './relations';
import { terms, type EpicTerm } from './terms';
import {
  abilities,
  browse,
  detachmentPath,
  factionPath,
  groupBy,
  listedChoices,
  reference,
  statLabel,
  stats,
  unitPath,
  unitRules,
  variantsFor,
  type Stat
} from './reference-model';
import { profileModels } from './model-breakdown';
import { profileCount } from './model-count';
import { choiceModels } from './choice-models';
import { EpicPortrait, epicPhotoFor } from './epic-art';

function Explanation({ term }: { term: EpicTerm }) {
  return (
    <div className="grid gap-2">
      <p className="font-semibold text-foreground">{term.summary}</p>
      {term.details.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  );
}

function statInfo(unit: EpicProfile, stat: Stat) {
  const value = unit[stat];
  const normal = terms[statLabel(stat)];
  const flyer = unit.speed.toLowerCase() === 'flyer';
  if (stat === 'speed' && flyer) return terms.Flyer;
  if (stat === 'assault' && flyer) {
    const [intercept, gunnery] = value.split('/');
    return {
      summary: 'Flyers use Dogfight values in this slot.',
      details: [
        'Intercept ' +
          intercept +
          ' determines attack order. The highest value goes first. On a tie, interceptors have priority.',
        'Gunnery ' +
          gunnery +
          ' gives the number of attack dice. Each die that meets the opposing flyer’s Armour scores a hit.'
      ]
    };
  }
  if (stat === 'range' && ['-', 'n/a'].includes(value))
    return {
      summary: 'This unit has no standard weapon range.',
      details: [
        'Use its Assault value in close combat. Any separate special attack uses its own targeting rules.'
      ]
    };
  if (stat === 'firepower' && abilities(unit).includes('Mega Cannon')) return terms['Mega Cannon'];
  if (stat === 'firepower' && terms[value]) return terms[value];
  if (stat === 'firepower' && value === '-' && unit.special === 'Deathstrike Missile')
    return terms['Deathstrike Missile'];
  if (stat === 'firepower' && (value === '0' || value === '-'))
    return { ...normal, summary: 'This unit adds no dice to ordinary shooting.' };
  if (stat === 'speed')
    return {
      ...normal,
      summary:
        'Move up to ' +
        value +
        ' normally, or ' +
        parseInt(value, 10) * 3 +
        'cm on March orders before terrain effects.'
    };
  if (stat === 'armour')
    return { ...normal, summary: 'Each ordinary shooting die hits this unit on ' + value + '.' };
  return normal;
}

export function RuleChip({
  label,
  name,
  specialist = false,
  expanded = false
}: {
  label: string;
  name: string;
  specialist?: boolean;
  expanded?: boolean;
}) {
  const title = specialist && label === 'Assault' ? 'Assault (specialist)' : label;
  const transport = label.startsWith('Transport (');
  const term = transport ? terms.Transport : terms[title];
  return (
    <InfoChip
      title={title}
      subtitle={name}
      variant="primary"
      className="relative z-10 min-h-8"
      tagClassName={
        expanded
          ? 'w-full flex-col items-start! gap-1 p-3! group-hover:border-border-accent'
          : 'min-h-8 group-hover:underline'
      }
      details={
        <>
          {transport && (
            <p className="mb-2 font-bold">
              {name} · Capacity {label.match(/\d+/)?.[0]}
            </p>
          )}
          <Explanation term={term} />
        </>
      }
    >
      <span className="font-bold">{label}</span>
      {expanded && (
        <span className="text-left text-sm font-normal leading-snug text-body" aria-hidden>
          {terms[title].summary}
        </span>
      )}
    </InfoChip>
  );
}

export function ProfileStats({ unit, large = false }: { unit: EpicProfile; large?: boolean }) {
  const rules = unitRules(unit);
  return (
    <>
      <div className="grid grid-cols-[1fr_1fr_1.35fr_1fr_1fr] gap-1">
        {stats.map((key) => (
          <InfoChip
            key={key}
            title={statLabel(key)}
            subtitle={unit.name + ' · ' + unit[key]}
            className="relative z-10 min-w-0 hover:text-accent"
            tagClassName="w-full flex-col justify-center px-0! py-1.5! group-hover:border-border-accent group-hover:text-accent"
            details={<Explanation term={statInfo(unit, key)} />}
          >
            <span className="text-[10px] font-medium text-muted">{statLabel(key)}</span>
            <span
              className={'text-center font-bold ' + (large ? 'text-sm sm:text-base' : 'text-xs')}
            >
              {key === 'range' && !['-', 'n/a'].includes(unit[key].toLowerCase()) && (
                <ProfileMark kind="ranged" size={16} />
              )}
              {key === 'assault' && unit.speed.toLowerCase() !== 'flyer' && unit[key] !== '0' && unit[key] !== '-' && (
                <ProfileMark kind="melee" size={16} />
              )}
              {unit[key]}
            </span>
          </InfoChip>
        ))}
      </div>
      {!!rules.length && (
        <div
          className={
            large ? 'grid min-w-0 gap-2 sm:grid-cols-2' : 'flex flex-wrap gap-x-1.5 gap-y-1'
          }
        >
          {rules.map((rule) => (
            <RuleChip key={rule} label={rule} name={unit.name} expanded={large} />
          ))}
        </div>
      )}
    </>
  );
}

export function UnitCard({ unit, sequence }: { unit: EpicProfile; sequence: string[] }) {
  const { pathname, search, hash } = useLocation();
  return (
    <Card
      padding="sm"
      className="relative grid min-w-0 content-start gap-2 hover:border-border-accent"
    >
      <div className="flex min-w-0 items-center gap-3">
        <EpicPortrait
          asset={epicPhotoFor(unit.faction, 'profile', `${unit.group}/${unit.name}`)}
          name={unit.name}
          className="z-10 size-16 sm:size-20"
        />
        <Link
          to={unitPath(unit) + search}
          state={{ epicUnitSequence: sequence, epicReturnPath: pathname + search + hash }}
          aria-label={unit.name}
          className="focus-ring-primary flex min-h-11 min-w-0 flex-1 items-center justify-between gap-1 break-words text-sm font-bold text-foreground after:absolute after:inset-0 hover:text-accent"
        >
          <span className="grid min-w-0 gap-1">
            <span>{unit.name}</span>
            <span className="text-xs font-medium text-muted">{profileCount(unit)}</span>
          </span>
          <ChevronRight size={16} aria-hidden className="shrink-0 text-accent" />
        </Link>
      </div>
      <ProfileStats unit={unit} />
    </Card>
  );
}

function Variants({ unit }: { unit: EpicProfile }) {
  const options = variantsFor(unit);
  if (!options.length) return null;
  return (
    <section className="grid gap-2">
      <SectionHeader title="Variants" count={options.length} />
      <p className="text-xs text-muted">
        Each variant starts with the {unit.name} profile and applies the changes below.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((v) => (
          <Card key={v.name} padding="sm" className="grid content-start gap-1">
            <InfoChip
              title={v.name}
              subtitle={unit.group}
              className="w-full"
              tagClassName="flex w-full justify-between gap-2 border-0! bg-transparent! p-0! text-sm! font-bold! text-foreground! group-hover:text-accent!"
              details={
                <div className="grid gap-3">
                  <p>
                    Base profile · <strong>{unit.name}</strong>
                  </p>
                  <p>{stats.map((k) => statLabel(k) + ' ' + unit[k]).join(' · ')}</p>
                  {v.changes
                    .replace(/^\+/, '')
                    .split(', ')
                    .map((change) => {
                      const info = terms[change === 'Assault' ? 'Assault (specialist)' : change];
                      return info ? (
                        <div key={change} className="grid gap-1">
                          <strong className="text-accent">{change}</strong>
                          <Explanation term={info} />
                        </div>
                      ) : (
                        <p key={change}>{change}</p>
                      );
                    })}
                </div>
              }
            >
              {v.name}
              <ChevronRight size={16} className="shrink-0 text-accent" />
            </InfoChip>
            <div className="flex flex-wrap items-center gap-1">
              {v.changes
                .replace(/^\+/, '')
                .split(', ')
                .map((rule) =>
                  rule === 'No listed stat change' ? (
                    <span key={rule} className="text-xs text-muted">
                      {rule}
                    </span>
                  ) : (
                    <RuleChip key={rule} label={rule} name={v.name} specialist />
                  )
                )}
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

export function UnitPage({ unit }: { unit: EpicProfile }) {
  const { search, hash, state } = useLocation();
  const navigate = useNavigate();
  const query = new URLSearchParams(search).get('q') ?? '';
  const sequenceIds: string[] = state?.epicUnitSequence ?? groupBy(browse(unit.faction, query).units, 'group')
    .flatMap(([, members]) => members.map(unitPath));
  const faction = { to: factionPath(unit.faction) + search, label: unit.faction };
  const back = state?.epicReturnPath ? { ...faction, to: state.epicReturnPath } : faction;
  const choices = listedChoices(unit);
  const models = profileModels(unit);
  const peers = profiles.filter(
    (p) => p !== unit && p.faction === unit.faction && p.group === unit.group
  );
  return (
    <AppLayout
      title={unit.name + ' · Epic 40,000'}
      back={back}
      crumbs={[{ to: reference, label: 'Reference' }, faction]}
      heading={{ title: unit.name, subtitle: unit.faction + ' · ' + unit.group }}
      footer={sequenceIds.length > 1 && sequenceIds.includes(unitPath(unit)) && (
        <div className="w-full">
          <CardNavigation
            ids={sequenceIds}
            selectedId={unitPath(unit)}
            onSelect={(id) => navigate({ pathname: id, search, hash }, { replace: true, state })}
            label="Epic unit navigation"
            currentLabel={unit.name}
          />
        </div>
      )}
    >
      <div className="grid min-w-0 gap-5 [overflow-wrap:anywhere]">
        <section className="grid gap-2">
          <SectionHeader title="Unit profile" />
          <Card padding="sm" className="grid min-w-0 gap-2">
            <div className="flex min-w-0 items-center gap-3 pb-1 sm:gap-5">
              <EpicPortrait
                asset={epicPhotoFor(unit.faction, 'profile', `${unit.group}/${unit.name}`)}
                name={unit.name}
                className="size-28 sm:size-40"
              />
              <div className="grid min-w-0 gap-1">
                <h3 className="type-label">Model breakdown</h3>
                <p className="text-sm font-bold text-foreground sm:text-base">
                  {profileCount(unit)}
                </p>
                <p className="max-w-prose text-xs leading-relaxed text-muted sm:text-sm">
                  {models.note}
                </p>
              </div>
            </div>
            <ProfileStats unit={unit} large />
          </Card>
        </section>
        <Variants unit={unit} />
        {!!choices.length && (
          <section className="grid min-w-0 gap-2">
            <SectionHeader title="Detachment choices" count={choices.length} />
            <p className="text-xs text-muted">
              Prices cover the listed choice, including any units and upgrades named together.
            </p>
            <div className="grid gap-2 md:grid-cols-2">
              {choices.map(({ detachment, choices }) => (
                <div key={detachment.id} className="flex min-w-0 items-start gap-2">
                  <EpicPortrait
                    asset={epicPhotoFor(detachment.faction, 'detachment', detachment.id)}
                    name={detachment.name}
                    className="size-16 shrink-0"
                  />
                  <Link
                    className="surface-card focus-ring-primary grid min-w-0 flex-1 content-start gap-2 p-3 text-sm hover:border-border-accent"
                    to={detachmentPath(detachment)}
                  >
                    <span className="flex items-center justify-between gap-2 font-bold text-accent">
                      {detachment.name} <ChevronRight size={16} className="shrink-0" />
                    </span>
                    {choices.map((c) => (
                      <span
                        key={[c.name, c.role, c.points].join('/')}
                        className="flex items-center justify-between gap-3 text-body"
                      >
                        <span className="grid gap-0.5">
                          <span>{c.name}</span>
                          <span className="text-xs text-muted">
                            {choiceModels(detachment.id, c)}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-xs">{c.points} pts</span>
                      </span>
                    ))}
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}
        {!!peers.length && (
          <section className="grid gap-2">
            <SectionHeader title="Related profiles" />
            <div className="flex flex-wrap gap-2">
              {peers.map((p) => (
                <Link
                  key={p.name}
                  to={unitPath(p)}
                  className="surface-card focus-ring-primary flex min-h-10 items-center gap-2 px-3 py-1 text-sm font-medium text-accent hover:border-border-accent"
                >
                  {p.name}
                  <ChevronRight size={14} />
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </AppLayout>
  );
}
