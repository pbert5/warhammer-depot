import { GuideDirectory, GuideSwitcher } from './guide-picker';
import { CampaignFact } from './campaign-fact';
import { FighterRule } from './fighter-rule';
import { skillSets } from './skills-2026';
import { variantLists } from './goliath-fighters';
import { findGuide, guides } from './gang-guide-data';
import { GangGuidePage } from './gang-guide';
import { profiles, searchProfiles } from './fighter-index';
import { defaultEdition } from './gang-model';
import { classicPrimary, primarySkills } from './starter-skills';
import { useLocation } from 'react-router-dom';
import { GoliathGuide } from './goliath-guide';
import { useReferenceSection } from './reference-sections';
import { MobSection } from '../gorkamunda/gork-library';
import { isMob } from '../gorkamunda/gork';
import { Profile, SkillButton } from './fighter-context';
import { ContextButton } from './context';
import { FighterReference, useInspectFighter } from './fighter-reference';
import { Glyph } from './glyph';
import { EquipmentCard } from './equipment-card';
import { Picture } from './photos';
import { PresetCard } from './preset-picker';
import { ReferenceStock } from './reference-stock';
import { TradingPost } from './trading-post';
import { Link } from '@/lib/navigation';
import { useState, useEffect, useRef } from 'react';
import { ExternalLink } from 'lucide-react';
import AppLayout from '@/components/layout';
import { Button, Card, SectionHeader, Sheet } from '@/components/ui';
import catalogue from './catalogue.json';
import { validateGang, type Gang } from './model';
import { SubjectReference } from './subject-reference';
import { useShowN23 } from './edition-settings';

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

const factions = [
  '',
  ...catalogue.houses,
  ...new Set(
    catalogue.fighters.map((f) => f.house).filter((name) => !catalogue.houses.includes(name))
  )
];

const modernHouses = ['', ...new Set(profiles.map((profile) => profile.house))];

const sections = [
  'Fighters',
  'Trading Post',
  'Vehicles',
  'Skills',
  'Campaigns',
  'Gorkamunda'
] as const;

interface ReferenceProps {
  profileId?: string;
  request: <T>(profileId: string, path?: string, options?: RequestInit) => Promise<T>;
}

export function Reference(props: ReferenceProps) {
  const { search } = useLocation();
  const selected = findGuide(new URLSearchParams(search).get('guide'));
  return (
    <FighterReference>
      {selected ? (
        <GangGuidePage key={selected.slug} guide={selected} />
      ) : new URLSearchParams(search).get('guide') === 'goliath' ? (
        <GoliathGuide />
      ) : (
        <StarterReference {...props} />
      )}
    </FighterReference>
  );
}

function StarterReference({ profileId, request }: ReferenceProps) {
  const showN23 = useShowN23();
  const inspect = useInspectFighter();
  const visibleSections = showN23 ? sections : sections.filter((name) => name !== 'Vehicles');
  const { section, setSection, navigation } = useReferenceSection(visibleSections);
  const [fighterType, setFighterType] = useState('');
  const [gangs, setGangs] = useState<Gang[]>();
  const [gangId, setGangId] = useState('');
  const [trade, setTrade] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState('');
  const stockTab = useRef<HTMLButtonElement>(null);
  const gang = gangs?.find((entry) => entry.id === gangId);
  useEffect(() => {
    if (!profileId || section !== 'Trading Post' || gangs) return;
    let active = true;
    setError('');
    request<Gang[]>(profileId)
      .then((entries) => {
        if (active) setGangs(entries.filter((entry) => !isMob(entry.house)));
      })
      .catch(() => {
        if (active) setError('Could not load gangs. You can still browse every item.');
      });
    return () => {
      active = false;
    };
  }, [profileId, request, section, gangs]);

  const saveTrade = async (next: Gang) => {
    if (!profileId || !gang || busy) return;
    setBusy(true);
    setError('');
    try {
      const saved = await request<Gang>(profileId, '/' + encodeURIComponent(gang.id), {
        method: 'PUT',
        body: JSON.stringify(validateGang(next))
      });
      setGangs((current) => current?.map((entry) => (entry.id === saved.id ? saved : entry)));
      setReceipt(saved.name + ' saved · ' + saved.credits + ' cr on hand');
      setTrade(undefined);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save Trading Post changes.');
    } finally {
      setBusy(false);
    }
  };
  const closeTrade = () => {
    if (!busy) {
      setTrade(undefined);
      setError('');
    }
  };
  const openTrade = (name: string) => {
    setReceipt('');
    setTrade(name);
  };
  const params = new URLSearchParams(window.location.search);
  const requestedEdition = params.get('edition');
  const initialEdition =
    showN23 && (requestedEdition === '2023' || requestedEdition === 'all')
      ? requestedEdition
      : showN23 && !requestedEdition && params.has('fighter')
        ? '2023'
        : defaultEdition;
  const [query, setQuery] = useState(() =>
    initialEdition === defaultEdition ? (params.get('fighter') ?? '') : ''
  );
  const [house, setHouse] = useState<string[]>(() => {
    const requested = params.get('house') ?? '';
    return initialEdition === defaultEdition && modernHouses.includes(requested) && requested
      ? [requested]
      : [];
  });
  const [edition, setEdition] = useState<string>(initialEdition);
  const modern = edition === defaultEdition;
  const matches = (...fields: string[]) =>
    fields.join(' ').toLowerCase().includes(query.trim().toLowerCase());
  const modernFighters =
    section === 'Fighters' && (modern || (edition === 'all' && query.trim()))
      ? (house.length ? house : ['']).flatMap((entry) => searchProfiles(entry, query))
      : [];
  const fighters =
    !showN23 || modern
      ? []
      : catalogue.fighters.filter(
          (f) =>
            (house.length === 0 || house.includes(f.house)) &&
            matches(
              f.name,
              f.house,
              f.role,
              ...f.skills,
              ...f.equipment,
              ...f.rules,
              ...(classicPrimary(f) ?? [])
            )
        );
  const skills = showN23
    ? [...new Set([...catalogue.skills, ...Object.values(primarySkills).flat()])].filter((skill) =>
        matches(skill)
      )
    : [];
  const modernSets = Object.entries(skillSets).filter(([family, choices]) =>
    matches(family, ...Object.keys(choices))
  );
  const campaigns = catalogue.campaignDetails.filter(
    (c) => showN23 && matches(c.name, c.description, ...c.resources)
  );
  const lists = [
    ...Object.entries(variantLists).map(([name, limits]) => ({
      guide: { slug: 'goliath', house: 'House Goliath' },
      list: { name, limits, description: '' }
    })),
    ...guides.flatMap((guide) => guide.lists.slice(1).map((list) => ({ guide, list })))
  ].filter(({ guide, list }) => matches(guide.house, list.name, list.description));
  const variants = catalogue.variants.filter((name) => showN23 && matches(name));
  const vehicles = showN23 ? catalogue.vehicles.filter((v) => matches(v.name)) : [];
  const none = (
    <div className="py-4 text-sm text-muted">
      <p>No matches. Try another search.</p>
      {query.trim() && (
        <button
          type="button"
          className="focus-ring-primary min-h-10 cursor-pointer font-semibold text-accent"
          onClick={() => {
            setFighterType('');
            setSection('Trading Post');
            stockTab.current?.focus();
          }}
        >
          Search the Trading Post for “{query.trim()}”
        </button>
      )}
    </div>
  );
  return (
    <AppLayout
      title="Necromunda reference"
      heading={{ title: 'Reference', subtitle: 'Necromunda' }}
    >
      <div className="grid min-w-0 gap-4 [overflow-wrap:anywhere]">
        {section === 'Fighters' && edition !== '2023' ? <GuideDirectory /> : <GuideSwitcher />}
        {navigation(stockTab)}
        {section === 'Gorkamunda' ? (
          <MobSection />
        ) : (
          <>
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
              <SectionHeader
                title="Fighters and equipment"
                count={showN23 ? '2023 · 2026' : 'N26'}
              />
              <p className="text-sm text-muted">
                Browse fighter profiles and skill sets. Open the Trading Post to compare equipment
                or trade with a gang.
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="search"
                  aria-label="Search reference"
                  className="input-base min-w-0 flex-1"
                  placeholder="Search by name, class, house or trait"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {query && (
                  <Button
                    size="sm"
                    variant="ghost"
                    aria-label="Clear search"
                    onClick={() => setQuery('')}
                  >
                    Clear
                  </Button>
                )}
              </div>

              {section === 'Fighters' && (
                <div className="grid gap-2">
                  {showN23 && (
                    <label className="flex items-center gap-2 text-sm font-semibold">
                      Fighter edition
                      <select
                        aria-label="Fighter edition"
                        className="input-base min-w-0 flex-1"
                        value={edition}
                        onChange={(event) => {
                          setEdition(event.target.value);
                          const valid = event.target.value === '2026' ? modernHouses : factions;
                          setHouse((current) => current.filter((name) => valid.includes(name)));
                        }}
                      >
                        <option value="2026">2026 · House lists</option>
                        <option value="2023">2023 · Munda Manager</option>
                        <option value="all">2023 starters · search both editions</option>
                      </select>
                    </label>
                  )}
                  <div
                    role="group"
                    aria-label="Filter by faction"
                    className="flex flex-wrap gap-2 py-1"
                  >
                    {(showN23 && !modern ? factions : modernHouses).map((name) => {
                      const selected = name ? house.includes(name) : house.length === 0;
                      return (
                        <button
                          key={name}
                          type="button"
                          aria-label={name || 'All'}
                          aria-pressed={selected}
                          onClick={() =>
                            setHouse((current) =>
                              !name
                                ? []
                                : current.includes(name)
                                  ? current.filter((value) => value !== name)
                                  : [...current, name]
                            )
                          }
                          className={`focus-ring-primary inline-flex min-h-10 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors ${
                            selected
                              ? 'border-accent bg-accent-600 text-white'
                              : 'border-border-strong bg-surface-card text-body hover:border-border-accent hover:text-accent'
                          }`}
                        >
                          <Glyph kind={name ? 'gang' : 'all'} name={name} />
                          {name.replace(/^House /, '') || 'All'}
                        </button>
                      );
                    })}
                  </div>
                  {!fighters.length && !modernFighters.length && none}
                  {!modern && modernFighters.length > 0 && (
                    <h2 className="font-bold text-foreground">
                      2026 matches · {modernFighters.length}
                    </h2>
                  )}
                  {modernFighters.length > 0 && (
                    <div className="grid min-w-0 gap-3 md:grid-cols-2">
                      {modernFighters.map((preset) => (
                        <PresetCard
                          key={preset.house + preset.name}
                          onInspect={() => inspect(preset)}
                          preset={preset}
                          house={preset.house}
                          edition="2026"
                        />
                      ))}
                    </div>
                  )}
                  {!modern && !!modernFighters.length && !!fighters.length && (
                    <h2 className="font-bold text-foreground">2023 matches · {fighters.length}</h2>
                  )}
                  {fighters.map((f) => (
                    <Card key={f.house + f.name} padding="sm" className="grid gap-2">
                      <div className="flex items-center gap-3">
                        <Picture name={f.name} house={f.house} onInspect={() => inspect(f)} />
                        <div className="min-w-0 flex-1">
                          <h3 className="font-bold text-foreground">
                            <button
                              type="button"
                              aria-haspopup="dialog"
                              className="focus-ring-primary min-h-10 cursor-pointer text-left hover:text-accent"
                              onClick={() => inspect(f)}
                            >
                              <Glyph kind="fighter" name={f.name} role={f.role} /> {f.name}
                            </button>
                          </h3>
                          <p className="text-xs text-muted">
                            {f.house} · {f.role}
                          </p>
                        </div>
                        <ContextButton
                          className="min-h-9 shrink-0 font-mono text-sm font-bold text-accent"
                          info={{
                            title: 'Recruitment',
                            subject: f.name,
                            value: f.cost + ' cr',
                            details:
                              'This is the base price of the fighter. Add the cost of equipment to work out their total roster cost.'
                          }}
                        >
                          {f.cost} cr
                        </ContextButton>
                      </div>
                      <Profile stats={f.stats} name={f.name} />
                      <button
                        type="button"
                        className="focus-ring-primary min-h-9 cursor-pointer text-left text-sm font-semibold text-accent"
                        aria-label={'Equipment for ' + f.name}
                        onClick={() => {
                          setFighterType(f.name);
                          setQuery('');
                          setSection('Trading Post');
                          stockTab.current?.focus();
                        }}
                      >
                        View equipment list →
                      </button>
                      {(f.equipment.length > 0 || f.skills.length > 0 || f.rules.length > 0) && (
                        <div className="flex flex-wrap gap-2 text-xs text-body">
                          {f.equipment.map((name) => (
                            <SubjectReference key={name} name={name} house={f.house} />
                          ))}
                          {f.rules.map((name) => (
                            <FighterRule key={name} name={name} subject={f.name} edition="2023" />
                          ))}
                          {f.skills.map((name) => (
                            <SkillButton key={name} name={name} />
                          ))}
                        </div>
                      )}
                    </Card>
                  ))}
                </div>
              )}
              {section === 'Trading Post' && (
                <div className="grid min-w-0 gap-3">
                  <Card padding="sm" className="grid min-w-0 gap-2">
                    <h3 className="font-bold text-foreground">Equipment &amp; stash</h3>
                    {gangs?.length ? (
                      <>
                        <p className="text-xs text-muted">
                          Choose a gang to buy, sell, move or add custom equipment.
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <select
                            className="input-base min-w-0 flex-1 basis-48 text-sm"
                            aria-label="Trading gang"
                            value={gangId}
                            onChange={(event) => {
                              setGangId(event.target.value);
                              setReceipt('');
                            }}
                          >
                            <option value="">Browse without a gang</option>
                            {gangs.map((entry) => (
                              <option key={entry.id} value={entry.id}>
                                {entry.name} · {entry.house} · {entry.credits} cr
                              </option>
                            ))}
                          </select>
                          {gang && (
                            <Button variant="secondary" onClick={() => openTrade('')}>
                              Trade &amp; manage stash
                            </Button>
                          )}
                        </div>
                        {receipt && (
                          <p role="status" className="text-sm text-accent">
                            {receipt}
                          </p>
                        )}
                      </>
                    ) : (
                      <p className="text-sm text-muted">
                        {error ||
                          (!profileId
                            ? 'Connect to Depot to trade.'
                            : gangs
                              ? 'Create a gang to buy, sell or move equipment.'
                              : 'Loading gangs…')}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-4 text-sm font-semibold text-accent">
                      <Link
                        to={
                          gang ? '/necromunda/gangs/' + encodeURIComponent(gang.id) : '/necromunda'
                        }
                      >
                        {gang ? 'Open gang' : 'Manage gangs'}
                      </Link>
                      <Link to="/necromunda/collection">Collection</Link>
                    </div>
                  </Card>
                  <ReferenceStock
                    query={query}
                    fighterType={fighterType}
                    onFighterChange={setFighterType}
                    onTrade={gang ? openTrade : undefined}
                  />
                </div>
              )}
              {section === 'Vehicles' && (
                <div className="grid gap-2">
                  {vehicles.length === 0 && none}
                  {vehicles.map((v) => (
                    <EquipmentCard key={v.name} item={v} vehicle />
                  ))}
                </div>
              )}
              {section === 'Skills' && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {!skills.length && !modernSets.length && none}
                  {!!modernSets.length && (
                    <h2 className="type-label col-span-full">2026 · Skills and Wyrd powers</h2>
                  )}
                  {modernSets.map(([family, choices]) => (
                    <Card key={family} padding="sm">
                      <SkillButton name={family} edition="2026" />
                      <div className="mt-1 flex flex-wrap gap-x-2">
                        {Object.keys(choices).map((name) => (
                          <SkillButton
                            key={name}
                            name={name}
                            edition="2026"
                            setName={family}
                            compact
                          />
                        ))}
                      </div>
                    </Card>
                  ))}
                  {!!skills.length && <h2 className="type-label col-span-full">2023 · Skills</h2>}
                  {skills.map((skill) => (
                    <Card key={skill} padding="sm">
                      <h3>
                        <SkillButton name={skill} />
                      </h3>
                      {catalogue.fighters
                        .filter(
                          (f) =>
                            f.skills.includes(skill) ||
                            classicPrimary(f)?.some((set) =>
                              primarySkills[set].some((name) => name === skill)
                            )
                        )
                        .map((f) => (
                          <button
                            type="button"
                            key={f.house + f.name}
                            className="focus-ring-primary block min-h-10 cursor-pointer text-left text-xs text-accent hover:underline"
                            onClick={() => inspect(f)}
                          >
                            {f.skills.includes(skill) ? 'Starting skill' : 'Primary access'} ·{' '}
                            {f.name} →
                          </button>
                        ))}
                    </Card>
                  ))}
                </div>
              )}
              {section === 'Campaigns' && (
                <div className="grid gap-3">
                  {!campaigns.length && !variants.length && !lists.length && none}
                  {campaigns.length > 0 && (
                    <SectionHeader title="Campaigns" count={campaigns.length} />
                  )}
                  {campaigns.map(({ name, description, resources }) => (
                    <Card padding="sm" key={name}>
                      <h3 className="font-bold">
                        <CampaignFact name={name} />
                      </h3>
                      <p className="text-sm">{description}</p>
                      {!!resources.length && (
                        <p className="text-sm text-muted">Resources · {resources.join(' · ')}</p>
                      )}
                    </Card>
                  ))}
                  {variants.length > 0 && (
                    <SectionHeader title="2023 gang variants" count={variants.length} />
                  )}
                  {variants.map((name) => (
                    <Card padding="sm" key={name}>
                      <CampaignFact name={name} variant />
                    </Card>
                  ))}
                  {!!lists.length && <SectionHeader title="2026 gang lists" count={lists.length} />}
                  {lists.map(({ guide, list }) => (
                    <div key={guide.slug + list.name} className="surface-card grid gap-1 p-3">
                      <CampaignFact name={list.name} house={guide.house} variant />
                      <Link
                        to={
                          '/necromunda/reference?' +
                          new URLSearchParams({ guide: guide.slug, list: list.name })
                        }
                        aria-label={'Open guide for ' + list.name}
                        className="focus-ring-primary grid gap-1"
                      >
                        <span className="text-xs text-muted">
                          {guide.house} · {Object.keys(list.limits).length} profiles
                        </span>
                        {list.description && <span className="text-sm">{list.description}</span>}
                        <strong className="text-accent">Open guide →</strong>
                      </Link>
                    </div>
                  ))}
                </div>
              )}
              {gang && trade !== undefined && (
                <Sheet open title={'Trading Post · ' + gang.name} onClose={closeTrade} fullScreen>
                  <fieldset disabled={busy} className="min-w-0">
                    <TradingPost
                      gang={gang}
                      initialItem={trade}
                      onSave={saveTrade}
                      onCancel={closeTrade}
                    />
                  </fieldset>
                  {error && (
                    <p role="alert" className="text-sm text-danger-fg">
                      {error}
                    </p>
                  )}
                </Sheet>
              )}
            </div>
          </>
        )}
      </div>
    </AppLayout>
  );
}
