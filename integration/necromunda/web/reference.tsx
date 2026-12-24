import { useLocation } from 'react-router-dom';
import { GoliathGuide, GoliathLink, GoliathStats } from './goliath-guide';
import { Picture } from './photos';
import { ReferenceStock } from './reference-stock';
import { TradingPost } from './trading-post';
import { Link } from '@/lib/navigation';
import { useState, useEffect, useRef } from 'react';
import {
  Crosshair,
  Dumbbell,
  ExternalLink,
  Eye,
  Flame,
  FlaskConical,
  Hammer,
  LayoutGrid,
  Shield
} from 'lucide-react';
import AppLayout from '@/components/layout';
import { Button, Card, SectionHeader, Sheet } from '@/components/ui';
import catalogue from './catalogue.json';
import { statLabels, validateGang, type Fighter, type Gang } from './model';

export function Profile({ stats, save, edition }: Pick<Fighter, 'stats' | 'save' | 'edition'>) {
  if (edition === '2026') return <GoliathStats stats={stats} save={save} />;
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

const factions = [
  '',
  ...catalogue.houses,
  ...new Set(
    catalogue.fighters.map((f) => f.house).filter((name) => !catalogue.houses.includes(name))
  )
];

const sections = ['Fighters', 'Trading Post', 'Vehicles', 'Skills', 'Campaigns'] as const;
type Section = (typeof sections)[number];

interface ReferenceProps {
  profileId?: string;
  request: <T>(profileId: string, path?: string, options?: RequestInit) => Promise<T>;
}

export function Reference(props: ReferenceProps) {
  const { search } = useLocation();
  return new URLSearchParams(search).get('guide') === 'goliath' ? (
    <GoliathGuide />
  ) : (
    <StarterReference {...props} />
  );
}

function StarterReference({ profileId, request }: ReferenceProps) {
  const [section, setSection] = useState<Section>(() =>
    new URLSearchParams(window.location.search).get('section') === 'trading-post'
      ? 'Trading Post'
      : 'Fighters'
  );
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
        if (active) setGangs(entries);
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
  const [query, setQuery] = useState('');
  const [house, setHouse] = useState('');
  const matches = (...fields: string[]) =>
    fields.join(' ').toLowerCase().includes(query.trim().toLowerCase());
  const fighters = catalogue.fighters.filter(
    (f) =>
      (!house || f.house === house) && matches(f.name, f.house, f.role, ...f.skills, ...f.equipment)
  );
  const skills = catalogue.skills.filter((skill) => matches(skill));
  const campaigns = catalogue.campaigns.filter((name) => matches(name));
  const variants = catalogue.variants.filter((name) => matches(name));
  const vehicles = catalogue.vehicles.filter((v) => matches(v.name));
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
        <GoliathLink />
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
            Browse {catalogue.houses.length} preset houses and {catalogue.equipment.length}{' '}
            equipment listings across editions. Open the Trading Post to compare equipment or trade
            with a gang. Check prices and restrictions against your edition.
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
          <nav
            aria-label="Reference sections"
            className="flex flex-wrap gap-1 border-b border-border-subtle pb-2"
          >
            {sections.map((name) => (
              <button
                key={name}
                ref={name === 'Trading Post' ? stockTab : undefined}
                type="button"
                aria-current={section === name ? 'page' : undefined}
                className={
                  'focus-ring-primary min-h-10 cursor-pointer rounded-sm px-3 text-sm font-semibold ' +
                  (section === name
                    ? 'bg-surface-muted text-accent'
                    : 'text-body hover:text-accent')
                }
                onClick={() => setSection(name)}
              >
                {name}
              </button>
            ))}
          </nav>
          {section === 'Fighters' && (
            <div className="grid gap-2">
              <div
                role="group"
                aria-label="Filter by faction"
                className="flex flex-wrap gap-2 py-1"
              >
                {factions.map((name) => {
                  const Icon = name ? (houseIcons[name] ?? Shield) : LayoutGrid;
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
                    <span className="shrink-0 font-mono text-sm font-bold text-accent">
                      {f.cost} cr
                    </span>
                  </div>
                  <Profile stats={f.stats} />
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
                  {(f.equipment.length > 0 || f.skills.length > 0) && (
                    <div className="flex flex-wrap gap-2 text-xs text-body">
                      {f.equipment.map((name) => (
                        <button
                          key={name}
                          className="focus-ring-primary text-accent underline"
                          type="button"
                          onClick={() => {
                            setFighterType('');
                            setQuery(name);
                            setSection('Trading Post');
                            stockTab.current?.focus();
                          }}
                        >
                          {name}
                        </button>
                      ))}
                      {f.skills.join(' · ')}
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
                    to={gang ? '/necromunda/gangs/' + encodeURIComponent(gang.id) : '/necromunda'}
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
                <Card
                  key={v.name}
                  padding="sm"
                  className="flex items-center gap-3 text-sm font-bold"
                >
                  <Picture name={v.name} />
                  <span className="min-w-0 flex-1">{v.name}</span>
                  <span className="shrink-0 text-accent">{v.cost} cr</span>
                </Card>
              ))}
            </div>
          )}
          {section === 'Skills' && (
            <div className="grid gap-2 sm:grid-cols-2">
              {!skills.length && none}
              {skills.map((skill) => (
                <Card key={skill} padding="sm">
                  <h3 className="text-sm font-semibold">{skill}</h3>
                  {catalogue.fighters
                    .filter((f) => f.skills.includes(skill))
                    .map((f) => (
                      <p key={f.name} className="text-xs text-muted">
                        Starting skill · {f.name}
                      </p>
                    ))}
                </Card>
              ))}
            </div>
          )}
          {section === 'Campaigns' && (
            <div className="grid gap-3">
              {!campaigns.length && !variants.length && none}
              {campaigns.length > 0 && <SectionHeader title="Campaigns" count={campaigns.length} />}
              {campaigns.map((name) => (
                <Card padding="sm" key={name}>
                  {name}
                </Card>
              ))}
              {variants.length > 0 && (
                <SectionHeader title="Gang variants" count={variants.length} />
              )}
              {variants.map((name) => (
                <Card padding="sm" key={name}>
                  {name}
                </Card>
              ))}
            </div>
          )}
          {gang && trade !== undefined && (
            <Sheet open title={'Trading Post · ' + gang.name} onClose={closeTrade}>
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
      </div>
    </AppLayout>
  );
}
