import { useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import AppLayout from '@/components/layout';
import { Card, Search, Tabs } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { factions } from './army-form';
import catalogue from './catalogue.json';
import { profiles, sources } from './profiles.json';
import { EpicPortrait, epicPhotoFor } from './epic-art';

const stats = ['speed', 'range', 'firepower', 'assault', 'armour'] as const;

export function Reference() {
  const [query, setQuery] = useState('');
  const [faction, setFaction] = useState('');
  const needle = query.trim().toLowerCase();
  const matches = (...values: string[]) => values.join(' ').toLowerCase().includes(needle);
  const units = profiles.filter(
    (p) =>
      (!faction || p.faction === faction) &&
      matches(p.faction, p.name, p.group, p.special, p.firepower)
  );
  const detachments = catalogue.detachments
    .filter((d) => !faction || d.faction === faction)
    .map((d) =>
      matches(d.name, d.faction)
        ? d
        : { ...d, entries: d.entries.filter((e) => matches(e.name, e.role)) }
    )
    .filter((d) => d.entries.length);
  const none = (
    <p className="py-4 text-sm text-muted">No matches. Try a different search or faction.</p>
  );
  return (
    <AppLayout
      title="Epic 40,000 reference"
      heading={{ title: 'Reference', subtitle: 'Epic 40,000 · Third edition' }}
    >
      <div className="grid min-w-0 gap-4 [overflow-wrap:anywhere]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-bold text-accent">
          <a
            className="focus-ring-primary inline-flex items-center gap-1"
            href="https://thehobby.zone/resources/e40k-compendium/Content/Home.htm"
            target="_blank"
            rel="noopener noreferrer"
          >
            Epic 40,000 Compendium <ExternalLink size={14} />
          </a>
          <a
            className="focus-ring-primary inline-flex items-center gap-1"
            href={catalogue.source}
            target="_blank"
            rel="noopener noreferrer"
          >
            Armyforge lists <ExternalLink size={14} />
          </a>
        </div>
        <div className="grid min-w-0 gap-2 sm:grid-cols-[1fr_12rem]">
          <Search
            label="Search Epic reference"
            clearable
            value={query}
            onChange={setQuery}
            placeholder="Search units, roles or abilities"
          />
          <select
            aria-label="Filter by faction"
            className="input-base text-sm"
            value={faction}
            onChange={(e) => setFaction(e.target.value)}
          >
            <option value="">All factions</option>
            {factions.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </div>
        <Tabs tabs={['Unit profiles', 'Detachments']}>
          <div className="grid gap-3">
            <p className="text-xs leading-relaxed text-muted">
              {units.length} profiles · Selected Compendium stats. Follow the unit links for full
              rules, variants and exceptions.
            </p>
            {units.length === 0 && none}
            <div className="grid gap-2 md:grid-cols-2">
              {units.map((u) => (
                <Card
                  key={[u.faction, u.group, u.name].join('/')}
                  className="grid content-start gap-2"
                  padding="sm"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <EpicPortrait
                      asset={epicPhotoFor(u.faction, 'profiles', `${u.group}/${u.name}`)}
                      name={u.name}
                      className="size-16 shrink-0 sm:size-20"
                    />
                    <div className="min-w-0">
                      <p className="type-label">
                        {u.faction} · {u.group}
                      </p>
                      <h3>
                        <a
                          className="focus-ring-primary inline-flex items-center gap-1 font-bold text-foreground hover:text-accent"
                          href={sources[u.faction as keyof typeof sources]}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {u.name}
                          <ExternalLink className="shrink-0 text-muted" size={12} />
                        </a>
                      </h3>
                    </div>
                  </div>
                  <dl className="grid grid-cols-5 gap-px overflow-hidden rounded-xs border border-border-subtle bg-border-subtle">
                    {stats.map((key) => (
                      <div className="bg-surface-muted px-0.5 py-1 text-center" key={key}>
                        <dt className="text-[10px] font-medium text-muted capitalize">{key}</dt>
                        <dd className="text-xs font-bold text-foreground">{u[key] || '–'}</dd>
                      </div>
                    ))}
                  </dl>
                  {u.special && <p className="text-xs text-body">{u.special}</p>}
                </Card>
              ))}
            </div>
          </div>
          <div className="grid gap-2">
            <p className="mb-1 text-xs leading-relaxed text-muted">
              {detachments.length} detachments · Prices apply to the listed choice. Check command,
              support and upgrade restrictions in Armyforge.
            </p>
            {detachments.length === 0 && none}
            {detachments.map((d) => {
              const cover = epicPhotoFor(d.faction, 'detachments', d.id);
              return (
                <div key={d.id + needle} className="surface-card relative min-w-0 p-3">
                  {cover && (
                    <div className="absolute left-3 top-3">
                      <EpicPortrait asset={cover} name={d.name} className="size-11" />
                    </div>
                  )}
                  <details open={needle ? true : undefined}>
                    <summary className={`focus-ring-primary cursor-pointer text-sm font-bold text-foreground ${cover ? 'ml-14 min-h-11 py-1' : ''}`}>
                      {d.name}{' '}
                      <span className="ml-1 text-xs font-normal text-muted">
                        {d.faction} · {d.entries.length} choices
                      </span>
                    </summary>
                    <div className="my-3 flex flex-wrap justify-between gap-3 text-sm font-bold text-accent">
                      <Link
                        className="focus-ring-primary inline-flex items-center gap-1"
                        to={'/epic-40k?detachment=' + encodeURIComponent(d.id)}
                      >
                        <Plus size={14} /> Start an army
                      </Link>
                      <a
                        className="focus-ring-primary inline-flex items-center gap-1"
                        href={
                          new URL(
                            'chooser_e40k.html?list=' + encodeURIComponent(d.id),
                            catalogue.source
                          ).href
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Armyforge <ExternalLink size={14} />
                      </a>
                    </div>
                    {d.entries.map((e) => (
                      <div
                        key={[e.role, e.name, e.points].join('/')}
                        className="flex items-center justify-between gap-3 border-t border-border-subtle py-2"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <EpicPortrait
                            asset={epicPhotoFor(d.faction, 'choices', `${d.id}/${e.role}/${e.name}`)}
                            name={e.name}
                            className="size-11"
                          />
                          <div className="grid min-w-0">
                            <span className="type-label">{e.role}</span>
                            <span className="text-sm text-body">{e.name}</span>
                          </div>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-bold text-accent">
                          {e.points} pts
                        </span>
                      </div>
                    ))}
                  </details>
                </div>
              );
            })}
          </div>
        </Tabs>
      </div>
    </AppLayout>
  );
}
