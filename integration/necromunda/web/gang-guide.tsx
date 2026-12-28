import { ContextButton } from './context';
import { EquipmentCard } from './equipment-card';
import { traitInfo, weaponStats } from './weapon-context';
import { GuideSwitcher } from './guide-picker';
import { useLayoutEffect, useRef } from 'react';
import { RelatedProfiles } from './profile-links';
import { FighterGallery } from './fighter-gallery';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import AppLayout from '@/components/layout';
import { Sheet } from '@/components/ui';
import { CardNavigation } from '@/components/shared/card-navigation';
import { Link } from '@/lib/navigation';
import { GuideIcon, GuideSkill, GuideStats, WeaponKey, WeaponRangeMark } from './gang-guide-ui';
import {
  guides,
  guideList,
  guidePresets,
  topics,
  type GangGuide,
  type GuideFighter
} from './gang-guide-data';
import { guideGear, guideWeapons, listStock } from './guide-armoury';
import { Picture, pictureSeries } from './photos';
import { FighterRule } from './fighter-rule';
import { RuleText } from './rule-text';

const link = 'focus-ring-primary font-semibold text-accent underline underline-offset-4';
const label = 'text-[11px] font-bold uppercase tracking-wider text-accent';
const title = 'text-lg font-bold leading-tight text-foreground';
const grid = 'grid min-w-0 gap-3 md:grid-cols-2';
const path = '/necromunda/reference';
const founding = 'https://www.necroraw.com.ru/docs/n26/founding-a-gang/gang-creation';
const tradingPost = 'https://www.necroraw.com.ru/docs/n26/trading-post/';
const includes = (text: string, term: string) =>
  text.toLowerCase().includes(term.trim().toLowerCase());

export function GuideLink({ guide }: { guide: GangGuide }) {
  return (
    <Link
      to={path + '?guide=' + guide.slug}
      className="focus-ring-primary group relative isolate flex min-h-24 min-w-0 items-center justify-between gap-1 overflow-hidden rounded-md bg-stone-950 p-3 text-white"
    >
      <Picture name={guide.house} size="banner" interactive={false} />
      <span className="absolute inset-0 bg-linear-to-r from-black/95 via-black/75 to-black/35 group-hover:via-black/55" />
      <span className="relative grid gap-1">
        <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
          <GuideIcon kind="gang" name={guide.house} /> N26 · {guide.fighters.length} profiles
        </span>
        <strong className="text-base leading-tight">{guide.house}</strong>
        {guide.lists.length > 1 && (
          <span className="text-xs text-stone-200">
            {guide.lists
              .slice(1)
              .map((l) => l.name)
              .join(' · ')}
          </span>
        )}
      </span>
      <ArrowRight aria-hidden size={18} className="relative shrink-0" />
    </Link>
  );
}

function Source({ url, children }: { url: string; children: string }) {
  return (
    <a className={link} href={url} target="_blank" rel="noreferrer">
      {children} ↗
    </a>
  );
}

function FighterCard({
  guide,
  fighter: f,
  list,
  inspect
}: {
  guide: GangGuide;
  fighter: GuideFighter;
  list?: string;
  inspect?: () => void;
}) {
  const membership = guide.lists.filter(
    (l) => (!list || list === l.name) && Object.hasOwn(l.limits, f.name)
  );
  const plates = pictureSeries(f.name, guide.house);
  return (
    <article className="surface-card grid min-w-0 content-start gap-3 p-3 text-sm leading-relaxed text-body sm:p-4">
      <div className="flex min-w-0 items-center gap-3">
        <Picture
          name={f.name}
          house={guide.house}
          onInspect={inspect}
          size={inspect ? 'fighter' : 'portrait'}
        />
        <div className="grid min-w-0 gap-1">
          <p className={label}>{f.role}</p>
          {inspect ? (
            <h3 className={title}>
              <button
                type="button"
                className="focus-ring-primary cursor-pointer text-left hover:underline"
                aria-haspopup="dialog"
                onClick={inspect}
              >
                <GuideIcon kind="fighter" name={f.name} /> {f.name}{' '}
                <span className="text-accent">→</span>
              </button>
            </h3>
          ) : null}
          <p className="font-bold tabular-nums">
            {f.cost} cr · {f.xp} XP
          </p>
        </div>
      </div>
      <GuideStats name={f.name} edition="2026" stats={f.stats} save={f.save} />
      {guide.lists.length > 1 && (
        <div className="flex flex-wrap gap-1">
          {membership.map((l) => (
            <span
              key={l.name}
              className="rounded-sm bg-surface-muted px-2 py-1 text-xs font-semibold"
            >
              {l.name} {l.limits[f.name]}
            </span>
          ))}
        </div>
      )}
      <p><RuleText text={f.guidance} edition="2026" /></p>
      <div>
        <strong>Included kit</strong> · {f.equipment.length ? f.equipment.map((name) => (
          <ContextButton key={name} className={link + ' mr-2 min-h-8 text-left'}
            info={{ title: name, subject: 'N26 · ' + f.name + ' · Included kit', source: f.url,
              details: <EquipmentCard item={{ name, cost: 0 }} edition="2026" house={guide.house} showCost={false} /> }}>{name}</ContextButton>
        )) : 'None listed'}
      </div>
      {f.rules.length > 0 && (
        <p>
          <strong>Rules</strong> ·{' '}
          {f.rules.map((rule) => (
            <span key={rule} className="mr-2 inline-flex">
              <FighterRule name={rule} subject={f.name} edition="2026" source={f.url} />
            </span>
          ))}
        </p>
      )}
      {f.freeSkill && (
        <p>
          <strong>Starting skill choice</strong> · Choose one free skill
          {f.primary.length ? ' from a primary set' : ''}.
        </p>
      )}
      {!inspect && !f.skills.length && !f.freeSkill && (
        <p>
          <strong>Starting skills</strong> · None listed
        </p>
      )}
      {!inspect && !f.primary.length && (
        <p>
          <strong>Primary skill sets</strong> · None listed
        </p>
      )}
      {(
        [
          ['Starting skills', f.skills],
          ['Primary skill sets', f.primary],
          ['Secondary skill sets', f.secondary]
        ] as const
      ).map(
        ([heading, values]) =>
          values.length > 0 && (
            <div key={heading} className="flex flex-wrap items-baseline gap-x-2">
              <strong>{heading}</strong>
              {values.map((name) => (
                <GuideSkill key={name} name={name} />
              ))}
            </div>
          )
      )}
      {plates.length > 0 && (
        <p className="text-xs text-muted">
          {plates[0].caption}
          {plates.length > 1 && ' · Enlarge to compare examples'}
        </p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        {inspect && (
          <button type="button" className={link + ' min-h-11 cursor-pointer'} onClick={inspect}>
            Compare lists & equipment
          </button>
        )}
        <Source url={f.url}>N26 fighter entry</Source>
      </div>
    </article>
  );
}

function Armoury({ guide, list, query }: { guide: GangGuide; list?: string; query: string }) {
  const items = listStock(guide, list).filter((item) =>
    includes(Object.values(item).join(' '), query)
  );
  const profiles = guideWeapons(guide, list).filter((row) =>
    includes(Object.values(row).join(' '), query)
  );
  const current = guideList(guide, list);
  if (!items.length && !profiles.length) return null;
  return (
    <section className="grid min-w-0 gap-3">
      <h2 className={title}>{current.name} · Armoury</h2>
      <p className="text-sm text-muted">
        Prices are for recruitment. Check fighter restrictions and required choices. Asterisked
        weapons use two slots.{' '}
        <Source
          url={current.url === guide.lists[0].url ? current.url + 'equipment-list' : current.url}
        >
          List source
        </Source>
      </p>
      {items.length > 0 && (
        <div className={grid}>
          {[...new Set(items.map((item) => item.id + '/' + item.kind))].map((group) => {
            const [id, kind] = group.split('/');
            return (
              <div className="surface-card min-w-0 p-3" key={group}>
                <h3 className="mb-2 font-bold text-foreground">
                  {id === 'redemptionist'
                    ? 'Redemptionist · '
                    : id === 'aranthian'
                      ? 'Aranthian · '
                      : ''}
                  {kind}
                </h3>
                {items
                  .filter((item) => item.id === id && item.kind === kind)
                  .map((item, i, array) => (
                    <div key={item.name + item.category}>
                      {item.category !== array[i - 1]?.category && (
                        <h4 className={label + ' mt-3'}>{item.category}</h4>
                      )}
                      <ContextButton className="flex w-full items-baseline justify-between gap-2 border-b border-border-subtle py-1.5 text-left text-sm hover:underline"
                        info={{ title: item.name, value: item.cost + ' cr', subject: 'N26 · ' + current.name + ' · ' + item.category,
                          details: <EquipmentCard item={item} edition="2026" house={guide.house} />, source: current.url }}>
                        <span>
                          <GuideIcon kind="equipment" name={item.name} /> {item.name}
                        </span>
                        <strong className="shrink-0 tabular-nums">{item.cost} cr</strong>
                      </ContextButton>
                    </div>
                  ))}
              </div>
            );
          })}
        </div>
      )}
      {profiles.length > 0 && (
        <>
          <h3 className={title}>Weapon profiles</h3>
          <WeaponKey />
          <p className="text-xs text-muted">
            Gang and shared weapon profiles include built-in attacks and optional builds. Use the
            selected list above for availability. L is Lethality. T indicates a template.
          </p>
          <div className={grid}>
            {profiles.map((p, i) => (
              <div key={p.name + i} className="surface-card grid gap-1 p-3 text-sm">
                <strong>
                  <GuideIcon kind="equipment" name={p.name} /> {p.name}
                </strong>
                <div className="flex flex-wrap gap-1 tabular-nums">
                  <WeaponRangeMark melee={p.short === 'E' || p.traits.includes('Melee')} />
                  {weaponStats({ ...p, accuracyShort: '', accuracyLong: '', ammo: '', damage: '', priceText: '', availability: '' }, undefined, '2026')
                    .filter(([, value]) => value)
                    .map(([stat, value, title, details]) => (
                      <ContextButton key={stat} className="min-h-8 px-1 font-mono hover:underline"
                        info={{ title, subject: 'N26 · ' + p.name, value, details, source: current.url }}>
                        {stat} {value}
                      </ContextButton>
                    ))}
                </div>
                <div className="flex flex-wrap gap-x-2 text-xs text-muted">
                  {p.traits.split(',').map(t => t.trim()).filter(t => t && t !== '-').map((trait) =>
                    <ContextButton key={trait} className={link + ' min-h-7'} info={{ ...traitInfo(trait, '2026', p.traits.split(',')), subject: 'N26 · ' + p.name }}>{trait}</ContextButton>)}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  );
}

export function GangGuidePage({ guide }: { guide: GangGuide }) {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const query = params.get('q')?.trim() ?? '';
  const list = guide.lists.find((l) => l.name === params.get('list'))?.name;
  const sections = [
    'Fighters',
    ...topics.filter((section) => guide.topics.some((t) => t.section === section))
  ];
  const section = sections.find((s) => s === params.get('topic')) ?? 'Fighters';
  function change(fields: Record<string, string>, replace = true) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(fields))
      if (value) next.set(key, value);
      else next.delete(key);
    setParams(next, {
      replace,
      preventScrollReset: true,
      state: fields.profile ? (replace ? location.state : { fromGuide: true }) : null
    });
  }
  const show = (value: string) => !!query || value === section;
  const fighters = (list ? guidePresets(guide, list) : guide.fighters).filter((f) =>
    includes(
      [
        f.name,
        f.role,
        f.guidance,
        ...f.rules,
        ...f.primary,
        ...f.secondary,
        ...f.equipment,
        ...f.skills,
        ...guide.lists.filter((l) => Object.hasOwn(l.limits, f.name)).map((l) => l.name)
      ].join(' '),
      query
    )
  );
  const selected = guide.fighters.find((f) => f.name === params.get('profile'));
  const fighterIds = fighters.map((fighter) => fighter.name);

  return (
    <AppLayout title={guide.house} heading={{ title: guide.house, subtitle: 'Necromunda · N26' }}>
      <div className="grid min-w-0 gap-4 text-body [overflow-wrap:anywhere]">
        <Link to={path} className={link + ' flex w-fit items-center gap-1 text-sm'}>
          <ArrowLeft size={16} aria-hidden /> Necromunda reference
        </Link>
        <GuideSwitcher current={guide.slug} />
        <header className="relative isolate grid min-h-44 content-end gap-2 overflow-hidden rounded-md bg-stone-950 p-4 text-white sm:min-h-52 sm:p-6">
          <Picture name={guide.house} size="banner" interactive={false} />
          <span className="absolute inset-0 bg-linear-to-r from-black/95 via-black/75 to-black/35" />
          <p className="relative text-xs font-bold uppercase tracking-wider text-amber-300">
            {guide.book}
          </p>
          <h2 className="relative text-2xl font-extrabold">
            <GuideIcon kind="gang" name={guide.house} className="size-6" /> {guide.house}
          </h2>
          <p className="relative max-w-xl text-sm leading-relaxed"><RuleText text={guide.overview} edition="2026" /></p>
        </header>
        <div className="flex flex-wrap gap-2">
          <label className="relative min-w-0 flex-1 basis-52">
            <Search size={16} aria-hidden className="absolute top-3 left-3 text-muted" />
            <input
              className="input-base w-full pl-9"
              type="search"
              aria-label={'Search ' + guide.house}
              placeholder="Search all sections"
              value={params.get('q') ?? ''}
              onChange={(event) => change({ q: event.target.value })}
            />
          </label>
          {guide.lists.length > 1 && (
            <select
              className="input-base min-w-0 sm:max-w-56"
              aria-label="Gang list"
              value={list ?? ''}
              onChange={(event) => change({ list: event.target.value })}
            >
              <option value="">All fighters</option>
              {guide.lists.map((l) => (
                <option key={l.name}>{l.name}</option>
              ))}
            </select>
          )}
        </div>
        <div
          role="group"
          aria-label="Journal sections"
          className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap"
        >
          {sections.map((s) => (
            <button
              type="button"
              key={s}
              aria-pressed={!query && section === s}
              className={
                'focus-ring-primary flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1 rounded-sm border px-1 text-xs font-semibold sm:text-sm ' +
                (!query && section === s
                  ? 'border-border-accent bg-surface-muted text-accent'
                  : 'border-border-subtle hover:border-border-accent')
              }
              onClick={() => change({ topic: s, q: '' })}
            >
              {s}
            </button>
          ))}
        </div>
        {query && (
          <p role="status" className="text-sm text-muted">
            Searching all sections for “{query}”
          </p>
        )}
        <div className="grid min-w-0 gap-4">
          {!query && (section === 'Fighters' || section === 'Gang rules') && (
            <div className="grid gap-2 text-sm leading-relaxed">
              {guide.lists
                .filter((l) => !list || list === l.name)
                .map((l) => (
                  <p key={l.name}>
                    <strong>{l.name}</strong> · <RuleText text={l.description} edition="2026" />{' '}<ContextButton className={link} info={{ title: l.name, subject: 'N26 · ' + guide.house, source: l.url,
                      details: <><p><RuleText text={l.description} edition="2026" /></p>
                        {Object.entries(l.limits).map(([name, limit]) => <p key={name}>{name} · {limit || 'No listed limit'}</p>)}</> }}>Rules</ContextButton>
                  </p>
                ))}
              {guide.lists.length > 1 && (
                <p className="text-xs text-muted">
                  Choose a list to filter the profiles and recruitment prices. A minimum such as 2+
                  applies at founding. A cap such as 0–1 also applies later.
                </p>
              )}
            </div>
          )}
          {show('Fighters') && fighters.length > 0 && (
            <section className="grid min-w-0 gap-3" data-testid="guide-fighters">
              <h2 className={title}>Fighters · {fighters.length}</h2>
              <p className="text-xs text-muted">
                Photos show examples. Only included kit comes with the profile. Open a fighter to
                compare list access and prices.
              </p>
              <div className={grid}>
                {fighters.map((f) => (
                  <FighterCard
                    guide={guide}
                    key={f.name}
                    fighter={f}
                    list={list}
                    inspect={() => change({ profile: f.name }, false)}
                  />
                ))}
              </div>
            </section>
          )}
          {show('Gang rules') &&
            guide.slug !== 'spyre-hunters' &&
            includes(
              'Founding a gang composition leader champion brute hanger-on pets weapon slots',
              query
            ) && (
              <article className="surface-card grid gap-2 p-3 text-sm leading-relaxed">
                <h3 className={title}>Founding a gang</h3>
                  <p>
                  Usually start with 1,000 credits and one Leader. Champions, Brutes and Hangers-on
                  together cannot outnumber the other models. Exclude Pets from both counts. A
                  fighter normally has three weapon slots. Grenades use none. Follow the gang’s
                  specific exceptions.
                </p>
                <Source url={founding}>Core Rulebook · pp. 96–98</Source>
              </article>
            )}
          {guide.topics
            .filter(
              (t) => show(t.section) && includes(t.title + ' ' + t.text + ' ' + t.section, query)
            )
            .map((t) => (
              <article
                key={t.section + t.title}
                className="surface-card grid gap-1.5 p-3 text-sm leading-relaxed sm:p-4"
              >
                <p className={label}>{t.section}</p>
                <h3 className={title}><ContextButton className={link + ' text-left'} info={{
                  title: t.title, subject: 'N26 · ' + guide.house + ' · ' + t.section,
                  details: <RuleText text={t.text} edition="2026" />, source: t.url || guide.sources[0]?.url
                }}>{t.title}</ContextButton></h3>
                <p><RuleText text={t.text} edition="2026" /></p>
                {t.url && (
                  <span className="text-xs">
                    <Source url={t.url}>Source</Source>
                  </span>
                )}
              </article>
            ))}
          {show('Armoury') &&
            guide.slug === 'venators' &&
            includes('House Gang Legacies', query) && (
              <section className="grid gap-2 text-sm">
                <h2 className={title}>House Legacy equipment</h2>
                <p>
                  Check the chosen House list for each fighter and record purchases at its listed
                  price.
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link className={link} to={path + '?guide=goliath'}>
                    House Goliath
                  </Link>
                  {guides
                    .filter((g) => g.slug.startsWith('house-'))
                    .map((g) => (
                      <Link
                        key={g.slug}
                        className={link}
                        to={path + '?guide=' + g.slug + '&topic=Armoury'}
                      >
                        {g.house}
                      </Link>
                    ))}
                </div>
              </section>
            )}
          {show('Armoury') && <Armoury guide={guide} list={list} query={query} />}
          {show('Lore') && !query && <Picture name={guide.house} size="scene" />}
          {query && (
            <p className="hidden text-sm text-muted only:block">
              No matches. Try another fighter, weapon or rule.
            </p>
          )}
        </div>
        <footer className="grid gap-2 border-t border-border-subtle pt-4 text-xs leading-relaxed text-muted">
          <p>
            N26 · {guide.book}. Check campaign changes and specialist restrictions when equipping
            models. Apply upgrades, rolled values and campaign effects manually.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {guide.sources.map((s) => (
              <Source key={s.title} url={s.url}>
                {s.title}
              </Source>
            ))}
            <Source url={tradingPost}>N26 Trading Post</Source>
          </div>
        </footer>
        <Sheet
          open={!!selected}
          onClose={() => (location.state?.fromGuide ? navigate(-1) : change({ profile: '' }))}
          title={selected?.name ?? ''}
          subtitle={guide.house + ' · N26'}
          data-testid="guide-profile"
          bodyKey={selected?.name}
          footer={selected ? (
            <CardNavigation
              ids={fighterIds}
              selectedId={selected.name}
              onSelect={(profile) => change({ profile })}
              label="Fighter navigation"
              currentLabel={selected.name}
            />
          ) : undefined}
        >
          {selected && (
            <GuideProfile
              key={selected.name}
              guide={guide}
              selected={selected}
              onSelect={(profile) => change({ profile })}
              openArmoury={(list) => change({ profile: '', list, topic: 'Armoury', q: '' })}
            />
          )}
        </Sheet>
      </div>
    </AppLayout>
  );
}

export function GuideProfile({
  guide,
  selected,
  onSelect,
  openArmoury
}: {
  guide: GangGuide;
  selected: GuideFighter;
  onSelect: (name: string) => void;
  openArmoury: (list: string) => void;
}) {
  const body = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    body.current?.parentElement?.scrollTo(0, 0);
  }, [selected]);
  return (
    <div ref={body} className="grid min-w-0 gap-4 text-sm text-body [overflow-wrap:anywhere]">
      <FighterCard guide={guide} fighter={selected} />
      <FighterGallery name={selected.name} house={guide.house} />
      <RelatedProfiles house={guide.house} fighter={selected} inspect={(f) => onSelect(f.name)} />
      <h3 className={title}>Gang lists & equipment</h3>
      {guide.lists.map((l) => {
        if (!Object.hasOwn(l.limits, selected.name))
          return (
            <p key={l.name} className="text-muted">
              {l.name} · Unavailable
            </p>
          );
        const gear = guideGear(guide, l.name, selected.name);
        return (
          <div key={l.name} className="grid gap-2">
            <h3 className={title}>
              {l.name} {l.limits[selected.name]}
            </h3>
            <p>{l.description}</p>
            {gear.length > 0 && (
              <details>
                <summary className={link + ' cursor-pointer py-2'}>
                  Recruitment prices · {gear.length}
                </summary>
                <p className="mb-2 text-xs text-muted">
                  Check specialist requirements, combinations and weapon slots before purchase.
                </p>
                {gear.map((item) => (
                  <ContextButton
                    key={item.name}
                    info={{ title: item.name, subject: 'N26 · ' + selected.name, value: item.cost + ' cr',
                      details: <EquipmentCard item={item} house={guide.house} edition="2026" />, source: l.url }}
                    className="flex w-full justify-between gap-2 border-b border-border-subtle py-1 text-left hover:underline"
                  >
                    <span>{item.name}</span>
                    <strong className="shrink-0">{item.cost} cr</strong>
                  </ContextButton>
                ))}
              </details>
            )}
            <button
              type="button"
              className={link + ' min-h-11 w-fit cursor-pointer'}
              onClick={() => openArmoury(l.name)}
            >
              Open armoury →
            </button>
          </div>
        );
      })}
    </div>
  );
}
