import { GuideSwitcher } from './guide-picker';
import { useInspectFighter } from './fighter-reference';
import { useState } from 'react';
import { ArrowLeft, ArrowRight, Search, X } from 'lucide-react';
import AppLayout from '@/components/layout';
import { Link } from '@/lib/navigation';
import { Credits, Detail, WeaponKey, WeaponRangeMark } from './details';
import { Glyph, type GlyphKind } from './glyph';
import { Picture, pictureSeries } from './photos';
import { statLabels, type Fighter } from './model';
import {
  fighterRules,
  goliathFighters,
  goliathFor,
  goliathSource,
  shortName,
  variantLists,
  variantPages,
  type GoliathFighter,
  type Variant
} from './goliath-fighters';
import {
  genes,
  muscle,
  tactics,
  territories,
  jobs,
  tools,
  personal,
  enhancement,
  forgeWeapons,
  gangs,
  type JournalEntry
} from './goliath-rules';

const book = 'The House of Chains';
const sections = [
  'Fighters',
  'Armoury',
  'Gene-smithing',
  'Skills & tactics',
  'Campaign',
  'Heraldry'
] as const;
type Section = (typeof sections)[number];
const sectionIcons: Record<Section, GlyphKind> = {
  Fighters: 'fighter',
  Armoury: 'equipment',
  'Gene-smithing': 'equipment',
  'Skills & tactics': 'skill',
  Campaign: 'rule',
  Heraldry: 'gang'
};

const titleStyle = 'text-lg font-bold leading-tight text-foreground';
const labelStyle = 'text-[11px] font-bold uppercase tracking-wider text-accent';
const linkStyle = 'focus-ring-primary font-semibold text-accent underline underline-offset-4';
const bodyStyle = 'text-sm leading-relaxed text-body';
const gradient =
  'pointer-events-none absolute inset-0 bg-linear-to-r from-stone-950 via-stone-950/75 to-transparent';

export function GoliathLink() {
  return (
    <Link
      to="/necromunda/reference?guide=goliath"
      className="focus-ring-primary relative isolate flex min-h-24 items-center justify-between gap-3 overflow-hidden rounded-md bg-stone-950 [color-scheme:dark] px-4 py-3 text-white sm:px-5"
    >
      <Picture name={book} size="banner" interactive={false} />
      <span className={gradient} />
      <span className="relative grid gap-1">
        <span className="flex items-center gap-1.5 font-mono text-[11px] font-bold tracking-widest text-amber-400 uppercase">
          <Glyph kind="gang" name="House Goliath" />
          N26 · House Goliath
        </span>
        <strong className="text-xl leading-tight">{book}</strong>
        <span className="text-xs text-stone-200">Fighters, equipment and campaign rules</span>
      </span>
      <ArrowRight
        className="relative shrink-0 rounded-full bg-black/75 p-2"
        size={36}
        aria-hidden
      />
    </Link>
  );
}

export function GoliathStats({ stats, save }: Pick<Fighter, 'stats' | 'save'>) {
  const labels = [...statLabels.slice(0, 8), 'Sv', ...statLabels.slice(8)];
  const values = [...stats.slice(0, 8), save, ...stats.slice(8)];
  return (
    <dl className="grid grid-cols-9 gap-px overflow-hidden rounded-sm border border-border-subtle bg-border-subtle sm:grid-cols-13">
      {labels.map((key, i) => {
        const suffix = key === 'M' ? '″' : ['WS', 'BS', 'Sv'].includes(key) ? '+' : '';
        return (
          <div
            key={key}
            className={
              'py-1 text-center ' +
              (key === 'Sv'
                ? 'bg-surface-elevated text-accent'
                : 'bg-surface-muted text-foreground') +
              (i === 12 ? ' col-span-3 sm:col-span-1' : i > 8 ? ' col-span-2 sm:col-span-1' : '')
            }
          >
            <dt className="text-[10px] font-semibold text-muted">
              <Detail kind="stat" name={key} />
            </dt>
            <dd className="text-[13px] font-bold tabular-nums">
              {values[i] == null ? '–' : values[i] + suffix}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

const descriptions: Record<string, string> = {
  'House Goliath':
    'Furious Charge gives a fighter +1 Strength from the moment they Charge until their activation ends.',
  'Furnace Brutes':
    'Smiths of Renown can Enhance Weapon after a cycle. Fires of the Forge lets the gang buy from the Trading Post without a visit, but grants no extra TP.',
  Unborn:
    'Outsiders bring their old trades into the gang. Each new Unborn fighter without the Beast subtype chooses one additional secondary skill set.'
};
const gearNotes: Record<string, string> = {
  'Goliath Malformed':
    'Choose weapons only from Primitive Weapons on the Unborn list or at the Trading Post.',
  "Goliath 'Zerker":
    'At recruitment only, you may swap open fists for mutated fists and bone spurs (+45 cr) and may take a stimm-slug stash (+25 cr). No other gear.',
  Sumpkroc: 'Cannot buy or carry additional gear.'
};

function FighterCard({ fighter: f, variant }: { fighter: GoliathFighter; variant?: Variant }) {
  const inspect = useInspectFighter();
  const type = shortName(f.name);
  const limit = variant && variantLists[variant][type];
  return (
    <article className="surface-card grid min-w-0 content-start gap-3 p-3 sm:p-4">
      <div className="flex min-w-0 gap-3">
        <Picture
          name={f.name}
          house={f.house}
          size="fighter"
          onInspect={() => inspect(f, variant)}
        />
        <div className="flex min-w-0 flex-col justify-center gap-1.5">
          <p className={labelStyle}>
            {f.role}
            {limit && ' · ' + limit}
          </p>
          <h3 className="text-xl font-extrabold leading-tight text-foreground">
            <button
              type="button"
              aria-haspopup="dialog"
              className="focus-ring-primary min-h-10 cursor-pointer text-left hover:text-accent"
              onClick={() => inspect(f, variant)}
            >
              <Glyph kind="fighter" name={f.name} role={f.role} /> {type}{' '}
              <span aria-hidden="true" className="text-accent">
                →
              </span>
            </button>
          </h3>
          <p className="text-sm font-bold tabular-nums text-foreground">
            <Credits value={f.cost} /> <span className="text-muted">· {f.xp} XP</span>
          </p>
          {f.variant && (
            <p className="flex items-center gap-1 text-xs font-semibold text-muted">
              <Glyph kind="gang" name={f.variant} className="size-3 shrink-0" />
              {f.variant}
            </p>
          )}
        </div>
      </div>
      <GoliathStats {...f} />
      <p className={bodyStyle}>{f.guidance}</p>
      <div className="grid gap-1 text-sm leading-relaxed text-body">
        {f.skills.length > 0 && (
          <p>
            <strong>Starts with</strong>{' '}
            {f.skills.map((skill, i) => (
              <span key={skill}>
                {i > 0 && ' and '}
                <Glyph kind="skill" name={skill} /> {skill}
              </span>
            ))}
          </p>
        )}
        <p>
          <strong>{f.freeSkill ? 'Choose a skill from' : 'Primary sets'}</strong>{' '}
          {f.primary.map((set, i) => (
            <span key={set}>
              {i > 0 && ' · '}
              <Glyph kind="skill" name={set} /> {set}
            </span>
          ))}
        </p>
        {f.equipment.length > 0 && (
          <p>
            <strong>Equipment</strong> ·{' '}
            {f.equipment.map((name, i) => (
              <span key={name}>
                {i > 0 && ', '}
                <Glyph kind="equipment" name={name} /> {name}
              </span>
            ))}
          </p>
        )}
        {gearNotes[f.name] && <p>{gearNotes[f.name]}</p>}
        {f.rules.map((rule) => (
          <p key={rule}>
            <Glyph kind="rule" name={rule} /> <strong>{rule}</strong> · {fighterRules[rule]}
          </p>
        ))}
      </div>
      <a className={'w-fit text-xs ' + linkStyle} target="_blank" rel="noreferrer" href={f.url}>
        {f.page < 49 ? 'The House of Chains' : 'Gangs of the Underhive'} · p. {f.page}
      </a>
    </article>
  );
}

interface Group {
  section: Section;
  title: string;
  pages: string;
  intro: string;
  entries: JournalEntry[];
  roll?: boolean;
  illustration?: boolean;
}

const groups: Group[] = [
  {
    section: 'Armoury',
    title: 'Repurposed tools',
    pages: '47',
    intro:
      'Exclusive equipment (TP E). Profiles show short and long range, Strength, AP and Lethality. Use the gang’s list for prices.',
    entries: tools
  },
  {
    section: 'Armoury',
    title: 'Personal equipment',
    pages: '48',
    intro:
      'A Patcher can keep a crew on its feet with a skull, a fistful of chems and a little luck.',
    entries: personal,
    illustration: true
  },
  {
    section: 'Armoury',
    title: 'Enhance Weapon',
    pages: '48',
    intro:
      'Furnace Brutes only. Spend 10 credits after a cycle and pick a Primitive Weapon or Repurposed Tool with Melee, equipped or in the stash. Choose one permanent change. Each adds 5 credits to the weapon’s value.',
    entries: enhancement
  },
  {
    section: 'Armoury',
    title: 'Tools of the forge',
    pages: '13',
    intro: 'The same tools that build the hive do a fine job of pulling it apart.',
    entries: forgeWeapons
  },
  {
    section: 'Gene-smithing',
    title: 'Gene-smithing',
    pages: '40–41',
    intro:
      'Every bio-lab leaves its mark. A gift from an Alpha can shorten a life as easily as it can save one. At recruitment, a Goliath without the Beast subtype may take one upgrade. A Forge Master may buy a second. Apply the signed cost to the base price and credit value.',
    entries: genes
  },
  {
    section: 'Skills & tactics',
    title: 'Muscle skills',
    pages: '43',
    intro:
      'Muscle is a primary skill set for every House Goliath fighter, including both variants.',
    entries: muscle,
    roll: true,
    illustration: true
  },
  {
    section: 'Skills & tactics',
    title: 'Gang tactics',
    pages: '42',
    intro: 'When generating a tactic, you may roll here in place of the core table.',
    entries: tactics,
    roll: true,
    illustration: true
  },
  {
    section: 'Campaign',
    title: 'Goliath territories',
    pages: '44–45',
    intro:
      'Roll here for starting territory if you choose. The Arbitrator can open this table to others. Only Goliath gangs and their variants receive the control boon. Battlefield effects apply when the territory is at stake.',
    entries: territories,
    roll: true
  },
  {
    section: 'Campaign',
    title: 'Side jobs',
    pages: '46',
    intro:
      'Even a leader must keep proving their strength. For a Goliath side job, roll here in place of the core table.',
    entries: jobs,
    roll: true
  },
  {
    section: 'Heraldry',
    title: 'Gangs of legend',
    pages: '18–19',
    intro:
      'A forge-enclave miles from the next settlement cannot wait for reinforcements. When the gang is short, workers leave their furnaces and pick up arms.',
    entries: gangs
  },
  {
    section: 'Heraldry',
    title: 'Furnace plate',
    pages: '12',
    illustration: true,
    intro:
      'A veteran’s armour tells you which jobs they have worked and where their loyalties lie.',
    entries: [
      {
        name: 'Armour of the forge',
        text: 'Vatborn workers wear furnace plate to turn aside molten metal. On a raid, the same plate can catch a chainblade. The heaviest suits go to the most dangerous jobs, and the fighter wearing one has earned the right to be heard.'
      },
      {
        name: 'Colours of the Goliath',
        text: 'A new recruit paints their own armour. Reds, oranges and yellows stand out across a smoky forge. Old rivets, spikes and spare blades get welded on wherever there’s room. Short hair is harder for a flame or a drive belt to catch.'
      }
    ]
  }
];

const scenes = ['High ground', 'The forge floor', 'Convoy'];
const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[’'“”"]/g, '')
    .replace(/[-–]/g, ' ');
const match = (needle: string, ...parts: unknown[]) =>
  normalize(parts.flat().join(' ')).includes(needle);

function Entries({ group, query }: { group: Group; query: string }) {
  const rows = group.entries
    .map((entry, index) => ({ entry, number: index + 1 }))
    .filter(({ entry }) =>
      match(query, group.section, group.title, group.intro, Object.values(entry))
    );
  if (!rows.length) return null;
  const entryKind =
    group.entries === forgeWeapons || group.entries === tools
      ? 'weapon'
      : group.entries === muscle
        ? 'skill'
        : group.entries === tactics || group.entries === enhancement
          ? 'rule'
          : sectionIcons[group.section];
  return (
    <section className="grid min-w-0 gap-3">
      <div className="flex items-center gap-3">
        <div className="grid min-w-0 flex-1 gap-1">
          <p className={labelStyle}>
            Journal · {group.pages}
            {group.roll && ' · D6'}
          </p>
          <h2 className={titleStyle}>{group.title}</h2>
          {group.intro && <p className={bodyStyle}>{group.intro}</p>}
        </div>
        {group.illustration && <Picture name={group.title} size="portrait" />}
      </div>
      {group.entries === tools && <WeaponKey />}
      <div
        className={
          'grid min-w-0 gap-3 ' + (group.entries === gangs ? 'md:grid-cols-3' : 'md:grid-cols-2')
        }
      >
        {rows.map(({ entry: e, number }) => (
          <article
            key={e.name}
            className="surface-card grid min-w-0 content-start gap-2 p-3 sm:p-4"
          >
            {e.image && <Picture name={e.image} size="diagram" />}
            <div className="flex items-center gap-2">
              {group.roll && (
                <span className="grid size-7 shrink-0 place-items-center rounded-sm bg-surface-muted font-mono text-sm font-bold text-accent">
                  {number}
                </span>
              )}
              <h3 className="flex min-w-0 flex-1 items-center gap-1.5 font-bold leading-tight text-foreground">
                <Glyph kind={entryKind} name={e.name} />
                {e.name}
              </h3>
              {e.cost != null && (
                <strong className="font-mono text-sm text-accent">
                  <Credits value={e.cost} signed />
                </strong>
              )}
              {e.income != null && (
                <strong className="text-xs text-muted">
                  <Credits value={e.income} income />
                </strong>
              )}
            </div>
            {e.flavor && <p className="text-sm leading-relaxed text-muted italic">{e.flavor}</p>}
            {e.profile && (
              <div className="font-mono text-sm font-bold text-accent">
                <WeaponRangeMark melee={e.profile.startsWith('E /')} />{' '}
                {e.profile}
              </div>
            )}
            {e.boon && (
              <p className={bodyStyle}>
                <strong>Goliath control</strong> · {e.boon}
              </p>
            )}
            {e.timing && <p className={labelStyle}>{e.timing}</p>}
            <p className={bodyStyle}>{e.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

export function GoliathGuide() {
  const [section, setSection] = useState<Section>('Fighters');
  const [search, setSearch] = useState('');
  const [list, setList] = useState('');
  const query = normalize(search.trim());
  const variant = !query && (list === 'Furnace Brutes' || list === 'Unborn') ? list : undefined;
  const fighters = (list && !query ? goliathFor(list) : goliathFighters).filter((f) =>
    match(
      query,
      f.name,
      f.house,
      f.role,
      f.guidance,
      f.variant,
      f.cost,
      f.xp,
      f.skills,
      f.rules,
      f.rules.map((r) => fighterRules[r]),
      f.primary,
      f.equipment,
      gearNotes[f.name],
      pictureSeries(f.name, f.house).map((p) => p.caption)
    )
  );
  const show = (key: Section) => !!query || section === key;
  const visibleScenes = scenes.filter((name) =>
    match(query, 'Heraldry', name, pictureSeries(name)[0]?.caption)
  );
  return (
    <AppLayout
      title="House Goliath"
      heading={{ title: 'House Goliath', subtitle: 'Necromunda · N26' }}
    >
      <div className="grid min-w-0 gap-4 [overflow-wrap:anywhere]">
        <Link
          to="/necromunda/reference"
          className={'flex w-fit items-center gap-1 text-sm ' + linkStyle}
        >
          <ArrowLeft size={15} aria-hidden />
          Necromunda reference
        </Link>
        <GuideSwitcher current="goliath" />
        <div className="relative isolate overflow-hidden rounded-md bg-stone-950 [color-scheme:dark] text-white">
          <Picture name={book} size="banner" />
          <div className={gradient} />
          <div className="pointer-events-none relative grid gap-2 p-4 sm:gap-3 sm:px-7 sm:py-8">
            <p className="font-mono text-[11px] font-bold uppercase tracking-[0.18em] text-amber-400">
              Underhive Journal · N26
            </p>
            <h2 className="flex items-center gap-2 text-2xl font-black leading-tight tracking-tight sm:text-4xl">
              <Glyph kind="gang" name="House Goliath" className="size-6 shrink-0 sm:size-8" />
              {book}
            </h2>
            <blockquote className="max-w-[23ch] text-sm leading-snug text-stone-100 sm:max-w-[29ch] sm:text-base">
              “We’re Goliaths. Strong as plasteel and twice as tough.”
            </blockquote>
            <p className="text-xs font-bold text-stone-300">Forge Factor Nathan Skor</p>
          </div>
        </div>
        <div className="grid min-w-0 gap-3">
          <div className="relative flex items-center">
            <Search
              size={17}
              className="pointer-events-none absolute left-3 text-muted"
              aria-hidden
            />
            <input
              type="search"
              aria-label="Search House Goliath"
              placeholder="Search House Goliath"
              className="input-base w-full min-w-0 pr-10 pl-10 [&::-webkit-search-cancel-button]:hidden"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                className="focus-ring-primary absolute right-0 grid size-10 place-items-center"
                onClick={() => setSearch('')}
              >
                <X size={17} />
              </button>
            )}
          </div>
          <div
            role="group"
            aria-label="Journal sections"
            className="grid grid-cols-3 gap-1.5 md:grid-cols-6"
          >
            {sections.map((key) => (
              <button
                type="button"
                key={key}
                aria-pressed={!query && key === section}
                onClick={() => {
                  setSection(key);
                  setSearch('');
                }}
                className={
                  'focus-ring-primary flex min-h-11 cursor-pointer items-center justify-center gap-1 rounded-sm border px-1 text-xs font-semibold leading-tight sm:text-sm ' +
                  (!query && key === section
                    ? 'border-border-accent bg-surface-muted text-accent'
                    : 'border-border-subtle text-body hover:border-border-accent')
                }
              >
                <Glyph kind={sectionIcons[key]} name={key === 'Heraldry' ? 'House Goliath' : key} />
                <span>{key}</span>
              </button>
            ))}
          </div>
        </div>
        {query && (
          <p role="status" className="text-sm text-muted">
            Searching all sections for “{search.trim()}”
          </p>
        )}
        <div className="grid min-w-0 gap-6">
          {show('Fighters') && (!query || fighters.length > 0) && (
            <section data-testid="goliath-fighters" className="grid min-w-0 gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className={titleStyle}>
                  Fighters <span className="ml-1 text-sm text-muted">{fighters.length}</span>
                </h2>
                {!query && (
                  <select
                    aria-label="Gang list"
                    value={list}
                    onChange={(event) => setList(event.target.value)}
                    className="input-base max-w-44 text-sm"
                  >
                    <option value="">All fighters</option>
                    {Object.keys(descriptions).map((name) => (
                      <option key={name}>{name}</option>
                    ))}
                  </select>
                )}
              </div>
              {!query && (
                <div className="grid gap-1 text-sm leading-relaxed text-muted">
                  {list ? (
                    <p>
                      {descriptions[list]}{' '}
                      <a
                        href={goliathSource + (variant ? variantPages[variant] : '')}
                        className={linkStyle}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {list} equipment and rules
                      </a>
                    </p>
                  ) : (
                    <p>
                      Choose a list for recruitment limits. Photos show example builds, including
                      optional gear.
                    </p>
                  )}
                  {variant && (
                    <p>
                      Use the variant’s equipment list. A minimum such as 2+ applies at founding. A
                      cap such as 0–1 also applies when recruiting later.
                    </p>
                  )}
                </div>
              )}
              <div className="grid min-w-0 gap-3 md:grid-cols-2">
                {fighters.map((f) => (
                  <FighterCard key={f.name} fighter={f} variant={variant} />
                ))}
              </div>
            </section>
          )}
          {groups
            .filter((group) => show(group.section))
            .map((group) => (
              <Entries key={group.title} group={group} query={query} />
            ))}
          {show('Heraldry') && visibleScenes.length > 0 && (
            <section className="grid min-w-0 gap-3">
              <h2 className={titleStyle}>Model showcase · 20–23</h2>
              <div className="grid min-w-0 gap-3 sm:grid-cols-3">
                {visibleScenes.map((name) => (
                  <figure className="grid gap-1" key={name}>
                    <Picture name={name} size="scene" />
                    <figcaption className="text-sm font-semibold text-muted">{name}</figcaption>
                  </figure>
                ))}
              </div>
            </section>
          )}
          {query && (
            <p className="hidden py-4 text-sm text-muted only:block">
              No matches. Try a fighter, weapon or territory name.
            </p>
          )}
        </div>
        <footer className="grid gap-2 border-t border-border-subtle pt-4 text-xs leading-relaxed text-muted">
          <p>
            Underhive Journal – Goliath, The House of Chains · Necromunda Skirmish, Gangs of the
            Underhive. Reference summaries for N26. Apply upgrades and campaign changes on the
            roster yourself.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <a className={linkStyle} href={goliathSource} target="_blank" rel="noreferrer">
              NecroRAW · Goliath lists
            </a>
            <a
              className={linkStyle}
              href="https://www.warhammer-community.com/en-gb/articles/m1i0gxqo/new-rules-for-house-goliath-gangs/"
              target="_blank"
              rel="noreferrer"
            >
              Gang variants
            </a>
            <a
              className={linkStyle}
              href="https://www.warhammer-community.com/en-gb/articles/8zqejqld/new-house-goliath-miniatures-and-rules-for-necromunda/"
              target="_blank"
              rel="noreferrer"
            >
              Studio miniatures
            </a>
          </div>
        </footer>
      </div>
    </AppLayout>
  );
}
