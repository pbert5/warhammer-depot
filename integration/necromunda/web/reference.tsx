import { Picture } from './photos';
import { useState } from 'react';
import { Crosshair, Dumbbell, ExternalLink, Eye, Flame, FlaskConical, Hammer, LayoutGrid, Shield } from 'lucide-react';
import AppLayout from '@/components/layout';
import { Card, Search, SectionHeader, Tabs } from '@/components/ui';
import catalogue from './catalogue.json';
import { statLabels, type Fighter } from './model';

export function Profile({ stats }: { stats: Fighter['stats'] }) {
  return (
    <dl className="grid grid-cols-6 gap-px overflow-hidden rounded-xs border border-border-subtle bg-border-subtle sm:grid-cols-12">
      {statLabels.map((key, i) => {
        const value = stats[i];
        const suffix =
          key === 'M' ? '″' : ['WS', 'BS', 'I', 'Ld', 'Cl', 'Wil', 'Int'].includes(key) ? '+' : '';
        return (
          <div className="bg-surface-muted py-1 text-center" key={key}>
            <dt className="type-label">{key}</dt>
            <dd className="text-sm font-bold text-foreground">
              {value === null ? '–' : value + suffix}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

export function Resource({ url, title, detail }: { url: string; title: string; detail: string }) {
  return (
    <a
      className="surface-card focus-ring-primary flex items-center justify-between gap-3 p-3 hover:border-border-accent"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <div>
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        <p className="mt-0.5 text-xs text-muted">{detail}</p>
      </div>
      <ExternalLink size={16} className="shrink-0 text-accent" aria-hidden="true" />
    </a>
  );
}

const houseIcons: Record<string, typeof Shield> = {
  'House Cawdor': Flame,
  'House Delaque': Eye,
  'House Escher': FlaskConical,
  'House Goliath': Dumbbell,
  'House Orlock': Hammer,
  'Hired Guns': Crosshair
};

const factions = ['', ...catalogue.houses, ...new Set(
  catalogue.fighters.map((f) => f.house).filter((name) => !catalogue.houses.includes(name))
)];

export function Reference() {
  const [query, setQuery] = useState('');
  const [house, setHouse] = useState('');
  const matches = (...fields: string[]) =>
    fields.join(' ').toLowerCase().includes(query.trim().toLowerCase());
  const fighters = catalogue.fighters.filter(
    (f) => (!house || f.house === house) && matches(f.name, f.house, f.role, ...f.skills)
  );
  const equipment = catalogue.equipment.filter((e) =>
    matches(e.name, e.category, ...e.profiles.map((p) => p.traits))
  );
  const vehicles = catalogue.vehicles.filter((v) => matches(v.name));
  const none = <p className="py-4 text-sm text-muted">No matches. Try another search.</p>;
  return (
    <AppLayout
      title="Necromunda reference"
      heading={{ title: 'Reference', subtitle: 'Necromunda' }}
    >
      <div className="grid gap-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <Resource
            url="https://www.warhammer-community.com/en-gb/downloads/necromunda/"
            title="Warhammer Community"
            detail="Official downloads, FAQs and errata"
          />
          <Resource
            url="https://www.necroraw.com.ru/docs/n26/intro"
            title="NecroRAW · 2026"
            detail="Community rules, gangs and Trading Post"
          />
        </div>
        <div className="grid gap-2">
          <SectionHeader title="Munda Manager presets" count="2023" />
          <p className="text-sm text-muted">
            These starter profiles cover five houses and a selection of gear. Photos show individual models, gang kits or example equipment. Tap a photo to enlarge it. Check costs and restrictions against your edition.
          </p>
          <Search
            clearable
            label="Search reference"
            placeholder="Search by name, role, house or trait"
            value={query}
            onChange={setQuery}
          />
          <Tabs tabs={['Fighters', 'Equipment', 'Vehicles']}>
            <div className="grid gap-2">
              <div role="group" aria-label="Filter by faction" className="flex flex-wrap gap-2 py-1">
                {factions.map((name) => {
                  const Icon = name ? houseIcons[name] ?? Shield : LayoutGrid;
                  const selected = house === name;
                  return (
                    <button
                      key={name}
                      type="button"
                      aria-label={name || 'All'}
                      aria-pressed={selected}
                      onClick={() => setHouse(name)}
                      className={`focus-ring-primary inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors ${
                        selected
                          ? 'border-accent bg-accent-600 text-white'
                          : 'border-border-strong bg-surface-card text-body hover:border-border-accent hover:text-accent'
                      }`}
                    >
                      <Icon size={16} aria-hidden="true" />
                      {name.replace(/^House /, '') || 'All'}
                    </button>
                  );
                })}
              </div>
              {fighters.length === 0 && none}
              {fighters.map((f) => (
                <Card key={f.house + f.name} padding="sm" className="grid gap-2">
                  <div className="flex items-center gap-3">
                    <Picture name={f.name} house={f.house} />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-foreground">{f.name}</h3>
                      <p className="text-xs text-muted">
                        {f.house} · {f.role}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold text-accent">{f.cost} cr</span>
                  </div>
                  <Profile stats={f.stats} />
                  {f.equipment.length > 0 && (
                    <p className="text-xs text-body">{[...f.equipment, ...f.skills].join(' · ')}</p>
                  )}
                </Card>
              ))}
            </div>
            <div className="grid gap-2">
              {equipment.length === 0 && none}
              {equipment.map((item) => (
                <Card key={item.name} padding="sm" className="grid gap-2">
                  <div className="flex items-center gap-3">
                    <Picture name={item.name} />
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-foreground">{item.name}</h3>
                      <p className="text-xs text-muted">
                        {item.category} · {item.availability}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-bold text-accent">
                      {item.cost} cr
                    </span>
                  </div>
                  {item.profiles.map((p) => (
                    <div className="space-y-1 text-xs text-body" key={p.name}>
                      <p>
                        Range {p.short} / {p.long} · Accuracy {p.accuracyShort} / {p.accuracyLong}
                      </p>
                      <p>
                        S {p.strength} · AP {p.ap} · D {p.damage} · Ammo {p.ammo}
                      </p>
                      {p.traits !== '-' && <p className="font-bold">{p.traits}</p>}
                    </div>
                  ))}
                </Card>
              ))}
            </div>
            <div className="grid gap-2">
              {vehicles.length === 0 && none}
              {vehicles.map((v) => (
                <Card key={v.name} padding="sm" className="flex items-center gap-3 text-sm font-bold">
                  <Picture name={v.name} />
                  <span className="min-w-0 flex-1">{v.name}</span>
                  <span className="shrink-0 text-accent">{v.cost} cr</span>
                </Card>
              ))}
            </div>
          </Tabs>
        </div>
      </div>
    </AppLayout>
  );
}
