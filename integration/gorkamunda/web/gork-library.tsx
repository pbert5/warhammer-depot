import { useState } from 'react';
import { BookOpen, ChevronDown } from 'lucide-react';
import { Button, Sheet } from '@/components/ui';
import { mobs, orks, supplement } from './gork';
import { gorkGear, type GorkGear } from './gork-gear';
import { FighterDetail } from './fighter-detail';
import { GorkText } from './gork-text';
import { GorkGuide } from './gork-guide';
import { GorkVehicles } from './gork-vehicles';
import { Armoury, GorkProfile } from './gork-armoury';
import { MobPhoto, portraitFor } from './gork-photos';
import { startingChoices } from './gork-recruit';
import { presetsFor, type Preset } from './presets';
import { Profile, Resource } from './reference';
import { Glyph, type GlyphKind } from './glyph';
import { GorkComparison } from './gork-comparison';
import { CardNavigation } from '@/components/shared/card-navigation';
import { ContextButton } from '../necromunda/context';

const viewIcons: Record<string, GlyphKind> = {
  Fighters: 'fighter',
  Equipment: 'equipment',
  Vehicles: 'vehicle',
  'Mob rules': 'gang',
  Keywords: 'trait'
};

const included: Record<string, Omit<GorkGear, 'name' | 'cost'> & Partial<Pick<GorkGear, 'cost'>>> =
  {
    Bite: { detail: 'S3 AP– L1 · Melee', category: 'melee', page: 13 },
    'Ferocious Jaws': { detail: 'S AP−1 L1 · Melee, Rending (6+)', category: 'melee', page: 13 },
    Banner: { detail: 'S3 AP– L2 · Concussive (6+), Melee', category: 'melee', page: 27 },
    'Primitive Melee Weapons': { detail: 'S2 AP– L1 · Melee', category: 'melee', page: 27 },
    'Primitive Ranged Weapons': { detail: 'SR4 LR8 S2 AP– L1', category: 'basic', page: 26 }
  };

export function GearDetail({
  house,
  name,
  url,
  compact
}: {
  house: string;
  name: string;
  url?: string;
  compact?: boolean;
}) {
  const gearName = name.replace(/ \(included\)$/, '');
  const item =
    gorkGear(house).find((i) => i.name === gearName) ??
    (gearName.endsWith(' (Killa Kan replacement)')
      ? gorkGear(house, 'Killa Kan').find((i) => i.name === gearName)
      : undefined) ??
    (['Powerklaw', 'Killsaw', 'Big Shoota', 'Burna', 'Rokkit Launcha'].includes(gearName)
      ? gorkGear(orks).find((i) => i.name === gearName)
      : undefined) ??
    (Object.hasOwn(included, gearName) ? included[gearName] : undefined);
  const category = item?.category ?? (gearName === 'Powerklaw or Killsaw' ? 'melee' : undefined);
  const label = (
    <>
      <Glyph kind="equipment" name={gearName} category={category} /> {name}
    </>
  );
  const size = compact ? 'text-xs' : 'text-sm';
  if (!item) {
    return (
      <ContextButton
        className={`text-accent underline [overflow-wrap:anywhere] ${size}`}
        label={name}
        info={{
          title: gearName,
          subject: `Gorkamorkamunda ’26 · ${house}`,
          details:
            gearName === 'Powerklaw or Killsaw' ? (
              <div className="flex flex-wrap gap-2">
                Choose one built-in weapon.
                <GearDetail name="Powerklaw (included)" house={house} />
                <GearDetail name="Killsaw (included)" house={house} />
              </div>
            ) : (
              <p>
                No local profile is recorded for this equipment entry. Check the selected mob’s
                equipment list and campaign supplement before using it.
              </p>
            ),
          source: url
        }}
      >
        {label}
      </ContextButton>
    );
  }
  return (
    <ContextButton
      className={`min-w-0 max-w-full py-1 text-left font-bold text-accent ${size}`}
      label={name}
      info={{
        title: gearName,
        subject: `Gorkamorkamunda ’26 · ${house}`,
        value: name.endsWith(' (included)') || item.cost == null ? 'Included' : item.cost + ' Teef',
        details: (
          <div className="grid gap-2">
            <p className="font-mono">
              <GorkProfile item={item} subject={gearName} />
            </p>
            {item.restriction && (
              <p>
                <strong>Restriction.</strong> {item.restriction}
              </p>
            )}
            <p className="text-xs text-muted">Gorkamorkamunda 26 · p. {item.page}</p>
          </div>
        ),
        source: supplement + '#page=' + item.page
      }}
    >
      {label}
    </ContextButton>
  );
}

export function MobLaunch({ start }: { start: (house: string) => void }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <section className="rounded-sm border border-slate-700 bg-slate-950 [color-scheme:dark] px-4 text-white">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <h2 className="text-lg font-bold">
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls="gorkamunda-mob-options"
            onClick={() => setExpanded((current) => !current)}
            className="focus-ring-primary flex min-h-11 cursor-pointer items-center gap-2"
          >
            <Glyph kind="gang" name="Gorkamunda" />
            Gorkamunda
            <ChevronDown
              size={16}
              aria-hidden="true"
              className={expanded ? 'rotate-180' : undefined}
            />
          </button>
        </h2>
        <a
          href="/necromunda/reference?section=gorkamunda"
          aria-label="Gorkamunda reference"
          className="focus-ring-primary flex min-h-11 items-center gap-2 text-sm font-bold text-amber-300 hover:underline"
        >
          <BookOpen size={16} aria-hidden="true" /> Reference
        </a>
      </div>
      <div id="gorkamunda-mob-options" hidden={!expanded} className="space-y-3 pb-4 pt-1">
        <p className="font-mono text-xs font-bold uppercase tracking-widest text-amber-400">
          Mektown / N26
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {mobs.map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => start(h)}
              className="focus-ring-primary flex cursor-pointer items-start gap-3 rounded-sm border border-slate-600 bg-slate-800 p-3 text-left hover:border-amber-400"
            >
              <MobPhoto name={h} model={portraitFor(h)!} interactive={false} className="size-20" />
              <span>
                <strong className="block">
                  <Glyph kind="gang" name={h} /> {h}
                </strong>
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
      </div>
    </section>
  );
}

export function MobSection() {
  return (
    <section className="grid min-w-0 gap-3" aria-labelledby="gorkamunda-heading">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="gorkamunda-heading" className="text-xl font-bold">
          Gorkamunda
        </h2>
        <span className="type-label">Mektown · N26</span>
      </div>
      <MobLibrary />
    </section>
  );
}

function FighterCard({
  f,
  close,
  house,
  variant,
  onSelect,
  onVariant,
  navigationIds
}: {
  f: Preset;
  close: () => void;
  house: string;
  variant: string;
  onSelect: (fighter: Preset) => void;
  onVariant: (variant: string) => void;
  navigationIds: readonly string[];
}) {
  const gear = gorkGear(f.house, f.name);
  const choices = startingChoices(f);
  return (
    <Sheet
      open
      onClose={close}
      title={f.name}
      bodyKey={f.name}
      footer={
        <CardNavigation
          ids={navigationIds}
          selectedId={f.name}
          onSelect={(name) => {
            const selected = presetsFor(house, '2026', variant).find(
              (fighter) => fighter.name === name
            );
            if (selected) onSelect(selected);
          }}
          label="Fighter navigation"
          currentLabel={f.name}
        />
      }
    >
      <div className="grid min-w-0 gap-4 text-sm [overflow-wrap:anywhere]">
        <MobPhoto model={portraitFor(f.name)!} name={f.name} className="h-52 w-full" />
        <div>
          <p className="type-label">
            <Glyph kind="fighter" name={f.name} role={f.role} /> {f.role} ·{' '}
            <Glyph kind="cost" name="Teef" /> {f.cost} Teef · {f.xp} Skars
          </p>
          <Profile name={f.name} stats={f.stats} save={f.save} edition="2026" />
        </div>
        {f.guidance && (
          <p>
            <GorkText text={f.guidance} />
          </p>
        )}
        {(
          [
            ['Special rules', f.rules, 'rule'],
            ['Skills', f.skills, 'skill'],
            ['Primary', f.primary, 'skill'],
            ['Secondary', f.secondary, 'skill']
          ] as const
        ).map(([title, values, kind]) =>
          values?.length ? (
            <div key={title}>
              <h4 className="type-label">{title}</h4>
              <ul className="flex flex-wrap gap-x-3 gap-y-1">
                {values.map((value) => (
                  <li key={value}>
                    <FighterDetail kind={kind} name={value} edition="2026" url={f.url} />
                  </li>
                ))}
              </ul>
            </div>
          ) : null
        )}
        {f.equipment.length > 0 && (
          <div>
            <h4 className="type-label">Included equipment</h4>
            {f.equipment.map((name) => (
              <GearDetail key={name} name={name} house={f.house} />
            ))}
          </div>
        )}
        {choices.length > 0 && (
          <details>
            <summary className="cursor-pointer font-bold">
              Starting choices ({choices.length})
            </summary>
            {choices.map((c) => (
              <p key={c.label} className="py-1">
                {c.label.split(' · ')[0]} ·{' '}
                <FighterDetail kind="skill" name={c.value} edition="2026" />
              </p>
            ))}
          </details>
        )}
        {gear.length > 0 && (
          <details>
            <summary className="cursor-pointer font-bold">
              Available equipment ({gear.length})
            </summary>
            {gear.map((i) => (
              <div
                className="flex items-baseline justify-between gap-2 border-b border-border-subtle"
                key={i.name}
              >
                <GearDetail house={f.house} name={i.name} />
                <span className="shrink-0 tabular-nums">
                  <Glyph kind="cost" name="Teef" /> {i.cost} Teef
                </span>
              </div>
            ))}
          </details>
        )}
        <GorkComparison
          fighter={f}
          house={house}
          variant={variant}
          onSelect={onSelect}
          onVariant={onVariant}
        />
        <a
          href={f.url}
          target="_blank"
          rel="noreferrer"
          className="font-bold text-accent underline"
        >
          Supplement · p. {f.url?.split('#page=')[1]} ↗
        </a>
      </div>
    </Sheet>
  );
}

function Fighters({ house }: { house: string }) {
  const [query, search] = useState('');
  const [variant, change] = useState('Gork');
  const [role, filter] = useState('');
  const [selected, show] = useState<Preset>();
  const all = presetsFor(house, '2026', variant);
  const fighters = all.filter(
    (f) =>
      (!role || role === f.role) &&
      [
        f.name,
        f.role,
        f.guidance,
        ...f.skills,
        ...f.equipment,
        ...(f.rules ?? []),
        ...(f.primary ?? []),
        ...(f.secondary ?? [])
      ]
        .join(' ')
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  );
  const series = fighters.map((f) => ({ name: f.name, model: portraitFor(f.name)! }));
  return (
    <>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <input
          type="search"
          className="input-base col-span-2 min-w-0 flex-1"
          aria-label="Search Fighters"
          placeholder="Search fighters, skills and rules…"
          value={query}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Fighter role"
          className="input-base min-w-0 sm:w-auto"
          value={role}
          onChange={(e) => filter(e.target.value)}
        >
          <option value="">All roles</option>
          {[...new Set(all.map((f) => f.role))].map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        {house === orks && (
          <select
            aria-label="Skill access"
            className="input-base min-w-0 sm:w-auto"
            value={variant}
            onChange={(e) => change(e.target.value)}
          >
            <option value="Gork">Gork skills</option>
            <option value="Mork">Mork skills</option>
          </select>
        )}
      </div>
      <p className="text-xs text-muted" aria-live="polite">
        {fighters.length} of {all.length} profiles · Miniatures are examples. See profiles for
        loadouts.
      </p>
      {!fighters.length && (
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            search('');
            filter('');
          }}
        >
          Clear fighter filters
        </Button>
      )}
      <div
        aria-label="Fighter gallery"
        role="region"
        className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4"
      >
        {fighters.map((f, i) => (
          <article
            className="flex min-w-0 flex-col overflow-hidden rounded-sm border border-border-subtle bg-surface"
            key={f.name}
          >
            <MobPhoto
              {...series[i]}
              onInspect={() => show(f)}
              series={series}
              className="aspect-square w-full"
            />
            <button
              type="button"
              aria-label={'View profile for ' + f.name}
              onClick={() => show(f)}
              className="focus-ring-primary flex flex-1 cursor-pointer flex-col items-start gap-1 p-3 text-left hover:bg-accent/5"
            >
              <span className="text-xs text-muted">{f.role}</span>
              <strong>
                <Glyph kind="fighter" name={f.name} role={f.role} /> {f.name}
              </strong>
              <span className="mt-auto text-xs tabular-nums">
                <Glyph kind="cost" name="Teef" /> {f.cost} Teef · {f.xp} Skars
              </span>
              <span className="pt-1 text-xs font-bold text-accent">View profile →</span>
            </button>
          </article>
        ))}
      </div>
      {selected && (
        <FighterCard
          f={selected}
          house={house}
          variant={variant}
          close={() => show(undefined)}
          onSelect={show}
          onVariant={change}
          navigationIds={fighters.map((fighter) => fighter.name)}
        />
      )}
    </>
  );
}

export function MobLibrary({ initial = orks }: { initial?: string }) {
  const [house, setHouse] = useState(initial);
  const [view, setView] = useState('Fighters');
  return (
    <div className="grid min-w-0 gap-3 [overflow-wrap:anywhere]">
      <label className="flex min-w-0 items-center gap-3 text-sm font-bold">
        <MobPhoto
          model={portraitFor(house)!}
          name={house}
          interactive={false}
          className="size-14"
        />
        <span className="grid min-w-0 flex-1 gap-1">
          <span>
            <Glyph kind="gang" name={house} /> Mob
          </span>
          <select
            className="input-base min-w-0"
            value={house}
            onChange={(e) => setHouse(e.target.value)}
          >
            {mobs.map((h) => (
              <option key={h}>{h}</option>
            ))}
          </select>
        </span>
      </label>
      <div className="flex flex-wrap gap-1" role="group" aria-label="Gorkamunda reference">
        {[
          'Fighters',
          'Equipment',
          'Vehicles',
          'Mob rules',
          'Campaign',
          'Keywords',
          'Sources',
          'Rules PDF'
        ].map((name) => (
          <Button
            size="sm"
            type="button"
            key={name}
            variant={view === name ? undefined : 'secondary'}
            aria-pressed={view === name}
            onClick={() => setView(name)}
          >
            <Glyph kind={viewIcons[name] ?? 'rule'} name={name === 'Mob rules' ? house : name} />
            {name}
          </Button>
        ))}
      </div>
      {view === 'Fighters' && <Fighters key={house} house={house} />}
      {view === 'Equipment' && <Armoury house={house} stock={gorkGear(house)} />}
      {view === 'Vehicles' && <GorkVehicles key={house} house={house} />}
      {['Mob rules', 'Campaign', 'Keywords'].includes(view) && (
        <GorkGuide
          key={house + view}
          house={house}
          section={view === 'Campaign' ? 'campaign' : view === 'Keywords' ? 'reference' : 'rules'}
        />
      )}
      {view === 'Rules PDF' && (
        <section className="grid min-w-0 gap-3" aria-labelledby="gorkamunda-pdf-heading">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h3 id="gorkamunda-pdf-heading" className="font-bold">
                Gorkamorkamunda 26 rules PDF
              </h3>
              <p className="text-sm text-muted">
                Read the original supplement here, with the same page numbers used by the reference.
              </p>
            </div>
            <a
              className="text-sm font-bold text-accent underline"
              href={supplement}
              target="_blank"
              rel="noreferrer"
            >
              Open PDF in new tab
            </a>
          </div>
          <iframe
            className="h-[min(75vh,900px)] min-h-[32rem] w-full rounded-sm border border-slate-700 bg-white"
            title="Gorkamorkamunda 26 rules PDF"
            src={supplement}
          />
        </section>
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
