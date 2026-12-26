import { useState } from 'react';
import { useLocation, useParams, useSearchParams } from 'react-router-dom';
import { ChevronRight, Shield } from 'lucide-react';
import AppLayout from '@/components/layout';
import PillTabs from '@/components/shared/pill-tabs';
import { Search, SectionHeader } from '@/components/ui';
import { Link, useNavigate } from '@/lib/navigation';
import { factions, icons } from './army-form';
import { profiles } from './profiles.json';
import { detachments } from './catalogue.json';
import {
  browse,
  detachmentPath,
  factionPath,
  groupBy,
  reference,
  unitPath,
  type Detachment
} from './reference-model';
import { UnitCard, UnitPage } from './unit-profile';
import { DetachmentPage } from './detachment-page';
import { EpicPortrait, epicFactionPhoto, epicPhotoFor } from './epic-art';

function ReferenceSearch() {
  const [params, setParams] = useSearchParams();
  // Router updates can lag behind keystrokes. Keep the input synchronous.
  const [text, setText] = useState(params.get('q') ?? '');
  return (
    <Search
      label="Search Epic reference"
      clearable
      placeholder="Search factions, units, rules or detachments"
      value={text}
      onChange={(q) => {
        setText(q);
        setParams(q ? { q } : {}, { replace: true });
      }}
    />
  );
}

const empty = (
  <p className="py-6 text-center text-sm text-muted">No matches. Try a different search.</p>
);
const tile =
  'surface-card focus-ring-primary flex min-w-0 items-center justify-between gap-2 p-3 hover:border-border-accent';

function Lists({ rows }: { rows: Detachment[] }) {
  const { pathname, search, hash } = useLocation();
  const state = { epicReturnPath: pathname + search + hash };
  return rows.length ? (
    <div className="grid gap-2 md:grid-cols-2">
      {rows.map((d) => (
        <div key={d.id} className={tile}>
          <EpicPortrait
            asset={epicPhotoFor(d.faction, 'detachment', d.id)}
            name={d.name}
            className="size-14"
          />
          <Link
            to={detachmentPath(d) + search}
            state={state}
            className="focus-ring-primary flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2"
            aria-label={d.name}
          >
            <span className="grid min-w-0 gap-1">
              <span className="text-sm font-bold text-foreground">{d.name}</span>
              <span className="type-label">{d.entries.length} choices</span>
            </span>
            <ChevronRight size={16} aria-hidden className="shrink-0 text-accent" />
          </Link>
        </div>
      ))}
    </div>
  ) : (
    empty
  );
}

function FactionIndex({ query }: { query: string }) {
  const { search } = useLocation();
  const results = factions
    .map((faction) => ({ faction, ...browse(faction, query) }))
    .filter((row) => row.units.length || row.lists.length);
  return (
    <AppLayout
      title="Epic 40,000 reference"
      heading={{
        title: 'Reference',
        subtitle: 'Epic 40,000 · Third edition'
      }}
    >
      <div className="grid min-w-0 gap-4">
        <ReferenceSearch />
        <SectionHeader title="Factions" count={results.length} />
        {!results.length && empty}
        <div className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {results.map(({ faction, units, lists }) => {
            const Icon = icons[faction] ?? Shield;
            const photo = epicFactionPhoto(faction);
            return (
              <div key={faction} className={tile}>
                <EpicPortrait
                  asset={photo}
                  name={faction}
                  className="size-11 sm:size-14"
                />
                <Link
                  aria-label={faction}
                  className="focus-ring-primary flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2"
                  to={factionPath(faction) + (units.length ? '' : '/detachments') + search}
                >
                  <span className="grid min-w-0 gap-1">
                    {!photo && <Icon size={23} aria-hidden className="text-accent" />}
                    <span className="break-words font-bold text-foreground">{faction}</span>
                    <span className="flex flex-wrap gap-x-2 gap-y-0.5 font-mono text-[11px] text-muted">
                      <span>{units.length} profiles</span>
                      <span>{lists.length} detachments</span>
                    </span>
                  </span>
                  <ChevronRight size={16} aria-hidden className="hidden shrink-0 text-accent sm:block" />
                </Link>
              </div>
            );
          })}
        </div>
        {query.trim() &&
          results.map(({ faction, units, lists }) => (
            <section key={faction} className="grid min-w-0 gap-2">
              <SectionHeader title={faction} />
              {!!units.length && (
                <div className="grid gap-2 md:grid-cols-2">
                  {units.map((u) => (
                    <UnitCard key={unitPath(u)} unit={u} sequence={units.map(unitPath)} />
                  ))}
                </div>
              )}
              {!!lists.length && <Lists rows={lists} />}
            </section>
          ))}
      </div>
    </AppLayout>
  );
}

function FactionPage({
  faction,
  query,
  showLists
}: {
  faction: string;
  query: string;
  showLists: boolean;
}) {
  const { units, lists } = browse(faction, query);
  const unitGroups = groupBy(units, 'group');
  const unitSequence = unitGroups.flatMap(([, members]) => members.map(unitPath));
  const { search } = useLocation();
  const navigate = useNavigate();
  return (
    <AppLayout
      title={faction + ' · Epic 40,000'}
      heading={{ title: faction, subtitle: 'Epic 40,000' }}
      back={{ to: reference, label: 'Reference' }}
    >
      <div className="grid min-w-0 gap-3">
        <PillTabs
          ariaLabel="Faction sections"
          active={showLists ? 'detachments' : 'units'}
          onChange={(tab) =>
            navigate(factionPath(faction) + (tab === 'units' ? '' : '/detachments') + search, {
              replace: true
            })
          }
          tabs={[
            { value: 'units', label: 'Unit profiles', count: units.length },
            { value: 'detachments', label: 'Detachments', count: lists.length }
          ]}
        />
        <ReferenceSearch />
        {showLists ? (
          <Lists rows={lists} />
        ) : !units.length ? (
          empty
        ) : (
          unitGroups.map(([group, members]) => (
            <section key={group} className="grid min-w-0 gap-2">
              <SectionHeader title={group} count={members.length} />
              <div className="grid gap-2 md:grid-cols-2">
                {members.map((u) => (
                  <UnitCard key={unitPath(u)} unit={u} sequence={unitSequence} />
                ))}
              </div>
            </section>
          ))
        )}
      </div>
    </AppLayout>
  );
}

export function Reference() {
  const { epicFaction, section, entry } = useParams();
  const { pathname, search } = useLocation();
  const query = new URLSearchParams(search).get('q') ?? '';
  if (!epicFaction) return <FactionIndex query={query} />;
  const faction = factions.find((f) => f.toLowerCase() === epicFaction);
  if (faction && !entry && (!section || section === 'detachments')) {
    return <FactionPage faction={faction} query={query} showLists={section === 'detachments'} />;
  }
  const path = pathname.replace(/\/$/, '');
  const unit = profiles.find((u) => unitPath(u) === path);
  if (unit) return <UnitPage key={path} unit={unit} />;
  const detachment = detachments.find((d) => detachmentPath(d) === path);
  if (detachment) return <DetachmentPage key={path} detachment={detachment} />;
  return (
    <AppLayout title="Entry unavailable" back={{ to: reference, label: 'Reference' }}>
      <p className="text-sm text-body">This Epic reference entry is unavailable.</p>
      <Link className="font-bold text-accent" to={reference}>
        Browse factions
      </Link>
    </AppLayout>
  );
}
