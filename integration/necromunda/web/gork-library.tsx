import { useState } from 'react';
import { BookOpen, Wrench, Users, Flag } from 'lucide-react';
import { Button } from '@/components/ui';
import { mobs, orks, supplement } from './gork';
import { gorkGear } from './gork-gear';
import { GorkGuide } from './gork-guide';
import { GorkVehicles } from './gork-vehicles';
import { presetsFor } from './presets';
import { Profile, Resource } from './reference';

const included: Record<string, { detail: string; page: number; restriction?: string }> = {
  Bite: { detail: 'S3 AP– L1 · Melee', page: 13 },
  'Ferocious Jaws': { detail: 'S AP−1 L1 · Melee, Rending (6+)', page: 13 },
  Banner: { detail: 'S3 AP– L2 · Concussive (6+), Melee', page: 27 },
  'Primitive Melee Weapons': { detail: 'S2 AP– L1 · Melee', page: 27 },
  'Primitive Ranged Weapons': { detail: 'SR4 LR8 S2 AP– L1', page: 26 }
};

export function GearDetail({ house, name }: { house: string; name: string }) {
  const weapon = name.replace(/ \(included\)$/, '');
  const item =
    gorkGear(house).find((i) => i.name === weapon) ??
    (['Powerklaw', 'Killsaw', 'Big Shoota', 'Burna', 'Rokkit Launcha'].includes(weapon)
      ? gorkGear(orks).find((i) => i.name === weapon)
      : undefined) ??
    (Object.hasOwn(included, weapon) ? included[weapon] : undefined);
  if (!item) return <span className="text-sm">{name}</span>;
  return (
    <details className="min-w-0 text-sm">
      <summary className="focus-ring-primary cursor-pointer py-1 font-bold text-accent">
        {name}
      </summary>
      <p className="pb-1 text-body">
        {item.detail} {item.restriction}
      </p>
      <a
        className="text-xs text-accent underline"
        target="_blank"
        rel="noreferrer"
        href={supplement + '#page=' + item.page}
      >
        Supplement · p. {item.page}
      </a>
    </details>
  );
}

export function MobLaunch({ start }: { start: (house: string) => void }) {
  return (
    <section className="grid gap-3 rounded-sm border border-slate-700 bg-slate-950 p-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-xs font-bold uppercase tracking-widest text-amber-400">
            Mektown / N26
          </p>
          <h2 className="text-xl font-bold">Gorkamunda</h2>
        </div>
        <a
          href="/necromunda/reference?game=gorkamunda"
          className="focus-ring-primary flex items-center gap-2 text-sm font-bold text-amber-300 hover:underline"
        >
          <BookOpen size={16} /> Field guide
        </a>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        {mobs.map((h) => (
          <button
            key={h}
            type="button"
            onClick={() => start(h)}
            className="focus-ring-primary flex cursor-pointer items-start gap-3 rounded-sm border border-slate-600 bg-slate-800 p-3 text-left hover:border-amber-400"
          >
            {h === orks ? (
              <Wrench className="shrink-0 text-amber-400" />
            ) : (
              <Flag className="shrink-0 text-amber-400" />
            )}
            <span>
              <strong className="block">{h}</strong>
              <span className="text-sm text-slate-300">
                {h === orks
                  ? 'Choose Gork or Mork, pick your warpaint and recruit a Bossnob.'
                  : 'Choose a philosophy and rally Rebel Grots behind a Head Honcho.'}
              </span>
              <span className="mt-2 block text-xs font-bold text-amber-300">Start mob →</span>
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}

export function MobLibrary({ initial = orks }: { initial?: string }) {
  const [house, setHouse] = useState(initial);
  const [view, setView] = useState('Mob rules');
  const [query, search] = useState('');
  const [category, filter] = useState('');
  const matches = (value: string) => value.toLowerCase().includes(query.toLowerCase().trim());
  const gear = gorkGear(house);
  const stock = gear.filter(
    (i) =>
      (!category || i.category === category) &&
      matches([i.name, i.detail, i.category, i.restriction].join(' '))
  );
  const fighters = presetsFor(house, '2026').filter((f) =>
    matches([f.name, f.role, f.guidance, ...f.skills, ...(f.rules ?? [])].join(' '))
  );
  return (
    <div className="grid min-w-0 gap-3 [overflow-wrap:anywhere]">
      <label className="grid gap-1 text-sm font-bold">
        Mob
        <select
          className="input-base"
          value={house}
          onChange={(e) => {
            setHouse(e.target.value);
            filter('');
          }}
        >
          {mobs.map((h) => (
            <option key={h}>{h}</option>
          ))}
        </select>
      </label>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Gorkamunda reference">
        {['Mob rules', 'Fighters', 'Equipment', 'Vehicles', 'Sources'].map((name) => (
          <Button
            size="sm"
            type="button"
            key={name}
            variant={view === name ? undefined : 'secondary'}
            aria-pressed={view === name}
            onClick={() => {
              setView(name);
              search('');
            }}
          >
            {name}
          </Button>
        ))}
      </div>
      {view === 'Mob rules' && <GorkGuide key={house} house={house} />}
      {view === 'Vehicles' && <GorkVehicles key={house} house={house} />}
      {['Equipment', 'Fighters'].includes(view) && (
        <input
          type="search"
          className="input-base"
          aria-label={'Search ' + view}
          placeholder={'Search ' + view.toLowerCase() + '…'}
          value={query}
          onChange={(e) => search(e.target.value)}
        />
      )}
      {view === 'Equipment' && (
        <>
          <select
            aria-label="Equipment category"
            className="input-base"
            value={category}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All categories</option>
            {[...new Set(gear.map((i) => i.category))].map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <p className="text-xs text-muted">
            {stock.length} items · Select a name for its profile and restrictions.
          </p>
          {stock.map((i) => (
            <div
              className="flex items-start justify-between gap-2 border-b border-border-subtle pb-2"
              key={i.name}
            >
              <GearDetail name={i.name} house={house} />
              <span className="shrink-0 text-sm tabular-nums">{i.cost} Teef</span>
            </div>
          ))}
        </>
      )}
      {view === 'Fighters' && (
        <>
          <p className="flex items-center gap-2 text-sm text-muted">
            <Users size={16} /> {fighters.length} profiles
          </p>
          {fighters.map((f) => (
            <article
              key={f.name}
              className="grid min-w-0 gap-2 rounded-sm border border-border-subtle p-3 text-sm"
            >
              <p className="type-label">
                {f.role} · {f.xp} Skars
              </p>
              <h3 className="font-bold">
                {f.name} · {f.cost} Teef
              </h3>
              <Profile stats={f.stats} save={f.save} edition="2026" />
              <p>{[...f.skills, ...f.equipment, ...(f.rules ?? [])].join(' · ')}</p>
              <p>{f.guidance}</p>
              <a className="text-accent underline" href={f.url} target="_blank" rel="noreferrer">
                Fighter card ↗
              </a>
            </article>
          ))}
        </>
      )}
      {view === 'Sources' && (
        <>
          <Resource
            url={supplement}
            title="Gorkamorkamunda 26"
            detail="Primary source for both mobs, vehicles and campaign rules. Use alongside the 2026 Necromunda core rules."
          />
          <Resource
            url="https://gorkamorka.co.uk"
            title="The Unnamed Gorkamorka Site"
            detail="Community resources, scenarios and updates."
          />
          <h3 className="font-bold">Community Edition companions</h3>
          <p className="text-sm text-muted">
            These optional systems use the GCE rules. They do not change N26 costs or activations in
            Depot.
          </p>
          <Resource
            url="https://docs.google.com/document/d/1PBzA3OqXVmyyIkoBH-vKhFEXz7zKHsVP_7EPQrdvPY8/"
            title="Teef System"
            detail="Compare custom fighter and weapon costs using the GCE pricing tables."
          />
          <Resource
            url="https://docs.google.com/document/d/1xwPSRB0lIIdjJLwiB8Eo5EYLfESUFZxWaQoeYN1ChLE/edit"
            title="Gorkgo-Morkgo"
            detail="Alternate warrior activations, initiative and the end phase for GCE."
          />
        </>
      )}
    </div>
  );
}
