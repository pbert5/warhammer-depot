import { findGuide } from './gang-guide-data';
import { GangGuidePage, GuideDirectory } from './gang-guide';
import { useLocation } from 'react-router-dom';
import { GoliathGuide, GoliathLink } from './goliath-guide';
import { MobSection } from './gork-library';
import { useReferenceSection } from './reference-sections';
import { Credits, Detail, WeaponKey, WeaponProfileFields } from './details';
import { Glyph } from './glyph';
import { Picture } from './photos';
import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import AppLayout from '@/components/layout';
import { Card, Search, SectionHeader } from '@/components/ui';
import catalogue from './catalogue.json';
import { Profile } from './fighter-facts';
import { FighterReference, useInspectFighter } from './fighter-reference';
export { Profile } from './fighter-facts';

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

export function Reference() {
  const { search } = useLocation();
  const selected = findGuide(new URLSearchParams(search).get('guide'));
  if (selected) return <GangGuidePage key={selected.slug} guide={selected} />;
  return (
    <FighterReference>
      {new URLSearchParams(search).get('guide') === 'goliath' ? (
        <GoliathGuide />
      ) : (
        <UnderhiveReference />
      )}
    </FighterReference>
  );
}

function UnderhiveReference() {
  const inspect = useInspectFighter();
  const { section, navigation } = useReferenceSection([
    'Fighters',
    'Trading Post',
    'Vehicles',
    'Gorkamunda'
  ] as const);
  const [query, setQuery] = useState('');
  const [house, setHouse] = useState('');
  const [sort, setSort] = useState('default');
  const [category, setCategory] = useState('');
  const compare = (a: { name: string; cost: number }, b: { name: string; cost: number }) => {
    if (sort === 'default') return 0;
    const cost = sort === 'low' ? a.cost - b.cost : sort === 'high' ? b.cost - a.cost : 0;
    return cost || a.name.localeCompare(b.name);
  };
  const matches = (...fields: string[]) =>
    fields.join(' ').toLowerCase().includes(query.trim().toLowerCase());
  const fighters = catalogue.fighters
    .filter(
      (f) =>
        (!house || f.house === house) &&
        matches(f.name, f.house, f.role, ...f.skills, ...f.equipment)
    )
    .sort(compare);
  const stock = catalogue.equipment.filter((item) => !house || item.houses.includes(house));
  const equipment = stock
    .filter(
      (e) =>
        (!category || category === e.category) &&
        matches(e.name, e.category, e.availability, ...e.profiles.map((p) => p.traits))
    )
    .sort(compare);
  const vehicles = catalogue.vehicles.filter((v) => matches(v.name)).sort(compare);
  const none = <p className="py-4 text-sm text-muted">No matches. Try another search or filter.</p>;
  return (
    <AppLayout
      title="Necromunda reference"
      heading={{ title: 'Reference', subtitle: 'Necromunda' }}
    >
      <div className="grid gap-4">
        {navigation()}
        {section === 'Gorkamunda' ? (
          <MobSection />
        ) : (
          <>
            {section === 'Fighters' && <><GoliathLink /><GuideDirectory /></>}
            <div className="grid min-w-0 gap-3">
              <div
                role="group"
                aria-label="Gang"
                className="grid grid-cols-4 gap-1.5 lg:grid-cols-7"
              >
                {['', ...catalogue.houses, 'Hired Guns'].map((name) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={house === name}
                    onClick={() => {
                      setHouse(name);
                      setCategory('');
                    }}
                    className={`focus-ring-primary first:col-span-2 lg:first:col-span-1 flex min-h-16 cursor-pointer flex-col items-center justify-center gap-1 rounded-sm border p-1 text-xs font-bold transition-colors hover:border-border-accent ${
                      house === name
                        ? 'border-border-accent bg-surface-accent text-accent'
                        : 'border-border-subtle bg-surface-card text-body'
                    }`}
                  >
                    <Glyph name={name} kind={name ? 'gang' : 'all'} className="size-7" />
                    {name.replace(/^House /, '') || 'All'}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                {house ? <Detail kind="gang" name={house} /> : <SectionHeader title="All gangs" />}
                <select
                  aria-label="Sort reference"
                  className="input-base max-w-40 text-sm"
                  value={sort}
                  onChange={(event) => setSort(event.target.value)}
                >
                  <option value="default">Default order</option>
                  <option value="name">Name A–Z</option>
                  <option value="low">Credits ↑</option>
                  <option value="high">Credits ↓</option>
                </select>
              </div>
              <Search
                clearable
                label="Search reference"
                placeholder="Search by name, role, house or trait"
                value={query}
                onChange={setQuery}
              />
              {section === 'Fighters' && (
                <div className="grid gap-2">
                  {fighters.length === 0 && none}
                  {fighters.map((f) => (
                    <Card key={f.house + f.name} padding="sm" className="grid gap-2">
                      <div className="flex items-center gap-3">
                        <Picture name={f.name} house={f.house} onInspect={() => inspect(f)} />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-foreground">
                            <button
                              type="button"
                              aria-label={f.name}
                              aria-haspopup="dialog"
                              className="focus-ring-primary inline-flex min-h-10 max-w-full cursor-pointer flex-wrap items-center gap-1 text-left text-accent"
                              onClick={() => inspect(f)}
                            >
                              <Glyph name={f.name} kind="fighter" role={f.role} className="size-5" />
                              <span>{f.name}</span> <span aria-hidden="true">→</span>
                            </button>
                          </h3>
                          <p className="text-xs text-muted">
                            <Glyph kind="gang" name={f.house} className="size-3" /> {f.house} · {f.role}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-sm font-bold text-accent">
                          <Credits value={f.cost} />
                        </span>
                      </div>
                      <Profile stats={f.stats} />
                      <div className="flex flex-wrap gap-1 empty:hidden">
                        {f.equipment.map((name) => (
                          <Detail key={name} name={name} kind="equipment" />
                        ))}
                        {f.skills.map((name) => (
                          <Detail key={name} name={name} kind="skill" />
                        ))}
                        {f.rules.map((name) => (
                          <Detail key={name} name={name} kind="rule" />
                        ))}
                      </div>
                    </Card>
                  ))}
                </div>
              )}
              {section === 'Trading Post' && (
                <div className="grid gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <select
                      aria-label="Trading Post category"
                      className="input-base max-w-52 text-sm"
                      value={category}
                      onChange={(event) => setCategory(event.target.value)}
                    >
                      <option value="">All categories</option>
                      {[...new Set(stock.map((item) => item.category))].sort().map((name) => (
                        <option key={name}>{name}</option>
                      ))}
                    </select>
                    <span className="type-label" role="status">
                      {equipment.length} of {stock.length}
                    </span>
                  </div>
                  {equipment.some((item) => item.profiles.length > 0) && <WeaponKey />}
                  {equipment.length === 0 && none}
                  {equipment.map((item) => (
                    <Card key={item.name} padding="sm" className="grid gap-2">
                      <div className="flex items-center gap-3">
                        <Picture name={item.name} />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-foreground">
                            <Detail kind="equipment" name={item.name} />
                          </h3>
                          <p className="text-xs text-muted">
                            {item.category} · {item.availability}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono text-sm font-bold text-accent">
                          <Credits value={item.cost} />
                        </span>
                      </div>
                      {item.profiles.map((p) => (
                        <div className="space-y-1 text-xs text-body" key={p.name}>
                          {item.profiles.length > 1 && <h4 className="font-bold">{p.name}</h4>}
                          <WeaponProfileFields profile={p} />
                        </div>
                      ))}
                    </Card>
                  ))}
                </div>
              )}
              {section === 'Vehicles' && (
                <div className="grid gap-2">
                  {house && (
                    <p className="text-sm text-muted">Vehicles are listed for all gangs.</p>
                  )}
                  {vehicles.length === 0 && none}
                  {vehicles.map((v) => (
                    <Card
                      key={v.name}
                      padding="sm"
                      className="flex items-center gap-3 text-sm font-bold"
                    >
                      <Picture name={v.name} />
                      <span className="min-w-0 flex-1">
                        <Detail kind="vehicle" name={v.name} />
                      </span>
                      <span className="shrink-0 text-accent">
                        <Credits value={v.cost} />
                      </span>
                    </Card>
                  ))}
                </div>
              )}
              <p className="text-xs text-muted">
                Munda Manager · 2023 starter profiles. Gang filters show gear linked to fighter
                types or starting kits. Check restrictions against your edition.
              </p>
            </div>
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
          </>
        )}
      </div>
    </AppLayout>
  );
}
