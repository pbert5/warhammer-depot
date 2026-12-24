import { useState } from 'react';
import { ArrowRight, BookOpen, Crown, Flame, Skull, Axe, Shield, Plus } from 'lucide-react';
import { Card, Search, SectionHeader } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { armyCost, type Army } from './army-model';
import { date, factions } from './catalogue';
import { AosPortrait, aosPhotoFor } from './aos-art';

const alliances = [
  { name: 'Order', icon: Crown, style: 'bg-sky-400/15 text-sky-700 dark:text-sky-300' },
  { name: 'Chaos', icon: Flame, style: 'bg-red-400/15 text-red-700 dark:text-red-300' },
  { name: 'Death', icon: Skull, style: 'bg-violet-400/15 text-violet-700 dark:text-violet-300' },
  { name: 'Destruction', icon: Axe, style: 'bg-lime-400/15 text-lime-800 dark:text-lime-300' }
];

export const home = '/age-of-sigmar';
export const detail = (id: string) => home + '/armies/' + encodeURIComponent(id);

function Banner({ alliance }: { alliance?: string }) {
  const { icon: Icon, style } = alliances.find((a) => a.name === alliance) ?? {
    icon: Shield,
    style: 'bg-surface-accent text-accent'
  };
  return (
    <span className={'grid size-10 shrink-0 place-items-center rounded-sm ' + style}>
      <Icon size={21} aria-hidden="true" />
    </span>
  );
}

function FactionPicker({ start }: { start: (faction: string) => void }) {
  const [selected, select] = useState('Order');
  return (
    <section className="grid gap-3">
      <SectionHeader title="Start with a faction" />
      <div
        className="grid grid-cols-2 gap-2 sm:grid-cols-4"
        role="group"
        aria-label="Grand Alliance"
      >
        {alliances.map((a) => (
          <button
            key={a.name}
            type="button"
            aria-pressed={selected === a.name}
            className="focus-ring-primary flex cursor-pointer items-center gap-2 rounded-sm border border-border-subtle bg-surface-card p-1.5 text-xs font-bold text-foreground hover:border-border-accent aria-pressed:border-accent-500 aria-pressed:bg-surface-accent sm:text-sm"
            onClick={() => select(a.name)}
          >
            <Banner alliance={a.name} />
            {a.name}
          </button>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {factions
          .filter((f) => f.alliance === selected)
          .map((f) => (
            <div
              key={f.name}
              className="surface-card flex min-w-0 items-center gap-2 p-3 hover:border-border-accent"
            >
              <AosPortrait
                asset={aosPhotoFor('faction', f.name)}
                name={f.name}
                className="size-16"
              />
              <button
                type="button"
                onClick={() => start(f.name)}
                aria-label={'Start army with ' + f.name}
                className="focus-ring-primary flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
              >
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="text-sm font-bold text-foreground">{f.name}</span>
                  <span className="type-label">
                    {f.units.length} {f.units.every((u) => u.legends) ? 'Legends' : ''}{' '}
                    {f.units.length === 1 ? 'profile' : 'profiles'}
                  </span>
                </span>
                <Plus className="text-accent" size={16} aria-hidden="true" />
              </button>
            </div>
          ))}
      </div>
    </section>
  );
}

export function Library({ armies, start }: { armies: Army[]; start: (faction: string) => void }) {
  const [query, setQuery] = useState('');
  const results = armies.filter((a) =>
    [a.name, a.faction, a.formation, ...a.units.map((u) => u.name)].some((s) =>
      s.toLowerCase().includes(query.trim().toLowerCase())
    )
  );
  return (
    <>
      {!armies.length ? (
        <div className="relative isolate overflow-hidden rounded-sm bg-slate-950 px-5 py-6 text-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,#334c69,transparent_72%)]"
          />
          <Crown
            className="absolute -right-6 -bottom-10 -z-10 -rotate-12 text-amber-200/15"
            size={190}
            strokeWidth={1}
            aria-hidden="true"
          />
          <p className="font-mono text-[11px] font-bold tracking-widest text-amber-300 uppercase">
            Mortal Realms · 4th edition
          </p>
          <h2 className="mt-2 text-xl font-bold">Build your first army</h2>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-200">
            Pick a faction below or start a custom army. Add heroes and units, organise regiments
            and track your points.
          </p>
        </div>
      ) : (
        <>
          <SectionHeader title="Your armies" count={armies.length} />
          {armies.length > 3 && (
            <Search
              clearable
              label="Search armies"
              placeholder="Find an army, faction or unit"
              value={query}
              onChange={setQuery}
            />
          )}
          {!results.length && <p className="text-sm text-muted">No armies match that search.</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {results.map((a) => {
              const total = armyCost(a);
              return (
                <Card interactive key={a.id} className="flex h-full min-w-0 items-center gap-3">
                  {aosPhotoFor('faction', a.faction) ? (
                    <AosPortrait
                      asset={aosPhotoFor('faction', a.faction)}
                      name={a.faction}
                      className="size-16"
                    />
                  ) : (
                    <Banner alliance={factions.find((f) => f.name === a.faction)?.alliance} />
                  )}
                  <Link
                    to={detail(a.id)}
                    className="focus-ring-primary flex min-w-0 flex-1 items-center gap-3"
                  >
                    <div className="grid min-w-0 flex-1 gap-1">
                      <span className="type-label">{a.faction}</span>
                      <h2 className="font-bold text-foreground">{a.name}</h2>
                      <p className="text-xs text-muted">
                        <span className={total > a.limit ? 'text-danger-fg' : ''}>
                          {total} / {a.limit} pts
                        </span>{' '}
                        · {a.units.length} {a.units.length === 1 ? 'unit' : 'units'}
                      </p>
                    </div>
                    <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-accent" />
                  </Link>
                </Card>
              );
            })}
          </div>
        </>
      )}
      <Link
        to={home + '/reference'}
        className="surface-card focus-ring-primary flex items-center gap-3 p-3 hover:border-border-accent"
      >
        <BookOpen size={20} aria-hidden="true" className="shrink-0 text-accent" />
        <span className="grid flex-1 gap-1">
          <span className="text-sm font-bold text-foreground">Browse battle profiles</span>
          <span className="text-xs text-muted">
            {date} · {factions.length} factions · Rules and downloads
          </span>
        </span>
        <ArrowRight size={16} aria-hidden="true" className="shrink-0 text-accent" />
      </Link>
      {!armies.length && <FactionPicker start={start} />}
    </>
  );
}
