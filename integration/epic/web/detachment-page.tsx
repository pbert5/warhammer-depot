import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import AppLayout from '@/components/layout';
import InfoChip from '@/components/shared/info-chip';
import { CardNavigation } from '@/components/shared/card-navigation';
import { Card, SectionHeader } from '@/components/ui';
import { Link } from '@/lib/navigation';
import composition from './composition.json';
import { profilesForChoice } from './relations';
import {
  browse,
  detachmentPath,
  factionPath,
  groupBy,
  reference,
  unitPath,
  type Choice,
  type Detachment
} from './reference-model';
import { RuleChip } from './unit-profile';
import { terms } from './terms';
import { choiceModels } from './choice-models';
import { EpicPortrait, epicPhotoFor } from './epic-art';

const roles: Record<string, string> = {
  Command:
    'Command choices establish the detachment’s leadership. Include any separate HQ cost in the total.',
  'Main force':
    'A main force choice counts towards the detachment’s core allowance. A choice can contain more than one unit.',
  Support:
    'Support comes from the detachment’s support allowance. Count main force choices when applying the support limit.',
  Upgrade:
    'An upgrade modifies a compatible choice. Include its price in addition to the cost of that choice.',
  Bodyguard: 'These units accompany the detachment’s commander.',
  Bodyguards: 'These units accompany the detachment’s commander.',
  Battlecars:
    'A battlecar is an addition to the Land Train. Count it against the train’s battlecar limit.',
  Daemons:
    'These choices form part of a Daemon pack. The pack counts towards the detachment limit.',
  Broods: 'These creatures form broods under the swarm’s synapse creatures.',
  'Synapse Creatures':
    'These units provide synapse control for the swarm. Count them towards the synapse requirement.',
  'Synapse-Nexus': 'This is the command element of the Hive Mind Synapse-Nexus.',
  'War Engines': 'These large units count towards the detachment’s war engine limit.'
};

function ChoiceDetails({ choice, detachment }: { choice: Choice; detachment: Detachment }) {
  const models = choiceModels(detachment.id, choice);
  const related = profilesForChoice(detachment.faction, choice.name, detachment.id);
  const rules = choice.name
    .split(/[(),]/)
    .map((s) => s.trim().replace(/^.*\bw\. /, ''))
    .filter((name) => Object.hasOwn(terms, name));
  return (
    <div className="grid gap-3">
      <EpicPortrait
        asset={epicPhotoFor(
          detachment.faction,
          'choice',
          `${detachment.id}/${choice.role}/${choice.name}`
        )}
        name={choice.name}
        className="size-24"
      />
      {models && (
        <div className="grid gap-1">
          <strong className="type-label">Model breakdown</strong>
          <p className="font-semibold text-foreground">{models}</p>
        </div>
      )}
      <p>{roles[choice.role]}</p>
      {composition[detachment.id as keyof typeof composition]
        .filter(
          (line) =>
            line.toLowerCase().startsWith(choice.role.toLowerCase() + ':') ||
            line.toLowerCase().startsWith(choice.role.toLowerCase() + ' choice:')
        )
        .map((line) => (
          <p key={line} className="font-semibold">
            {line}
          </p>
        ))}
      <p>One selection costs {choice.points} pts, including all units named together.</p>
      {!!rules.length && (
        <div className="flex flex-wrap gap-2">
          {[...new Set(rules)].map((rule) => (
            <RuleChip key={rule} label={rule} name={choice.name} specialist />
          ))}
        </div>
      )}
      {related.map((unit) => (
        <Link
          className="surface-card focus-ring-primary flex items-center justify-between gap-2 p-3 text-accent hover:border-border-accent"
          key={unitPath(unit)}
          to={unitPath(unit)}
        >
          <span className="grid gap-1">
            <strong>{unit.name}</strong>
            <span className="type-label">{unit.group}</span>
          </span>
          <ChevronRight size={16} className="shrink-0" />
        </Link>
      ))}
    </div>
  );
}

export function DetachmentPage({ detachment }: { detachment: Detachment }) {
  const { search, hash, state } = useLocation();
  const navigate = useNavigate();
  const query = new URLSearchParams(search).get('q') ?? '';
  const sequence = browse(detachment.faction, query).lists;
  const sequenceIds = sequence.map(detachmentPath);
  const back = {
    to: factionPath(detachment.faction) + '/detachments' + search,
    label: detachment.faction + ' detachments'
  };
  const notes = composition[detachment.id as keyof typeof composition];
  return (
    <AppLayout
      title={detachment.name + ' · Epic 40,000'}
      back={state?.epicReturnPath ? { ...back, to: state.epicReturnPath } : back}
      crumbs={[{ to: reference, label: 'Reference' }, back]}
      heading={{ title: detachment.name, subtitle: detachment.faction + ' · Detachments' }}
      footer={sequenceIds.length > 1 && sequenceIds.includes(detachmentPath(detachment)) && (
        <div className="w-full">
          <CardNavigation
            ids={sequenceIds}
            selectedId={detachmentPath(detachment)}
            onSelect={(id) => navigate({ pathname: id, search, hash }, { replace: true, state })}
            label="Epic detachment navigation"
            currentLabel={detachment.name}
          />
        </div>
      )}
    >
      <div className="grid min-w-0 gap-5 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <EpicPortrait
              asset={epicPhotoFor(detachment.faction, 'detachment', detachment.id)}
              name={detachment.name}
              className="size-20 sm:size-24"
            />
            <p className="type-label">
              {detachment.faction} · {detachment.entries.length} choices
            </p>
          </div>
          <Link
            className="focus-ring-primary inline-flex min-h-11 items-center gap-1 rounded-sm bg-surface-accent px-3 text-sm font-bold text-accent"
            to={'/epic-40k?detachment=' + encodeURIComponent(detachment.id)}
          >
            <Plus size={16} /> Start an army
          </Link>
        </div>
        <section className="grid gap-2">
          <SectionHeader title="Composition" />
          <Card padding="sm">
            <ul className="grid list-disc gap-1.5 pl-4 text-sm leading-relaxed text-body marker:text-accent">
              {notes.map((note) => (
                <li key={note}>{note.replaceAll(' > ', ' → ')}</li>
              ))}
            </ul>
          </Card>
        </section>
        {groupBy(detachment.entries, 'role').map(([role, entries]) => (
          <section key={role} className="grid min-w-0 gap-2">
            <SectionHeader title={role} count={entries.length} />
            <div className="grid gap-2 md:grid-cols-2">
              {entries.map((choice) => (
                <div
                  key={[choice.name, choice.points].join('/')}
                  className="flex min-w-0 items-center gap-2"
                >
                  <EpicPortrait
                    asset={epicPhotoFor(
                      detachment.faction,
                      'choice',
                      `${detachment.id}/${choice.role}/${choice.name}`
                    )}
                    name={choice.name}
                    className="size-12"
                  />
                  <InfoChip
                    title={choice.name}
                    subtitle={choice.role + ' · ' + choice.points + ' pts'}
                    details={<ChoiceDetails choice={choice} detachment={detachment} />}
                    className="min-w-0 flex-1"
                    tagClassName="min-h-12 w-full justify-between gap-3 p-3! text-sm! group-hover:border-border-accent"
                  >
                    <span className="grid min-w-0 gap-0.5">
                      <span>{choice.name}</span>
                      <span className="text-xs font-normal text-muted" aria-hidden>
                        {choiceModels(detachment.id, choice)}
                      </span>
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold text-accent">
                      {choice.points} pts <ChevronRight size={14} />
                    </span>
                  </InfoChip>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </AppLayout>
  );
}
