import { useMemo, useState } from 'react';
import { ExternalLink, Filter, Plus, Search as SearchIcon, Shield, Sparkles } from 'lucide-react';
import AppLayout from '@/components/layout';
import { Button, Card, SectionHeader } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { useLocation } from 'react-router-dom';
import { date, edition, factions, source, normalize } from './catalogue';
import { AosPortrait, aosPhotoFor } from './aos-art';
import { AosCoverageChip, AosFactChip, AosTypeGlyph, aosFact } from './aos-info';

export function Resource({ url, title, detail }: { url: string; title: string; detail: string }) {
  return (
    <a
      className="surface-card focus-ring-primary flex min-h-16 items-center justify-between gap-3 p-3 hover:border-border-accent"
      href={url}
      target="_blank"
      rel="noopener noreferrer"
    >
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-foreground">{title}</h3>
        <p className="mt-0.5 text-xs text-muted">{detail}</p>
      </div>
      <ExternalLink size={16} className="shrink-0 text-accent" aria-hidden="true" />
    </a>
  );
}

export default function Reference() {
  const location = useLocation();
  const requested = new URLSearchParams(location.search);
  const requestedFaction = requested.get('faction') ?? '';
  const requestedUnit = requested.get('unit') ?? '';
  const all = useMemo(
    () =>
      factions.flatMap((entry) =>
        entry.units.map((unit) => ({ ...unit, faction: entry.name, alliance: entry.alliance }))
      ),
    []
  );
  const directUnit = all.find(
    (unit) => unit.faction === requestedFaction && unit.name === requestedUnit
  );
  const directUnitRequest = Boolean(requestedUnit);
  const [exactLink, setExactLink] = useState(directUnitRequest);
  const [query, setQuery] = useState(requestedUnit);
  const [faction, setFaction] = useState(() =>
    factions.some((entry) => entry.name === requestedFaction) ? requestedFaction : ''
  );
  const [category, setCategory] = useState('all');
  const [includeLegends, setIncludeLegends] = useState(
    () =>
      Boolean(directUnit?.legends) ||
      (factions.find((f) => f.name === faction)?.units.every((u) => u.legends) ?? false)
  );
  const [sort, setSort] = useState<'name' | 'points'>('name');
  const factionNames = factions.map((entry) => entry.name);
  const matches = query.trim().toLowerCase();
  const filteredUnits = all
    .filter((unit) => !faction || unit.faction === faction)
    .filter(
      (unit) =>
        !exactLink ||
        (directUnit && unit.name === directUnit.name && unit.faction === directUnit.faction)
    )
    .filter((unit) => !exactLink || includeLegends || !unit.legends)
    .filter((unit) => category === 'all' || (category === 'heroes' ? unit.hero : !unit.hero))
    .filter(
      (unit) =>
        exactLink
          ? Boolean(directUnit && unit.name === directUnit.name)
          : !matches ||
            normalize(`${unit.name} ${unit.faction} ${unit.alliance} ${unit.keywords}`).includes(
              normalize(matches)
            )
    )
    .sort((a, b) =>
      sort === 'points'
        ? a.points - b.points || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name)
    );
  const [visibleCount, setVisibleCount] = useState(80);
  const units = filteredUnits.slice(0, visibleCount);

  return (
    <AppLayout
      title="Age of Sigmar reference"
      heading={{ title: 'Reference', subtitle: 'Age of Sigmar · 4th edition' }}
    >
      <div className="grid gap-4">
        <div className="grid gap-2 sm:grid-cols-2">
          <Resource
            url="https://www.warhammer-community.com/en-gb/downloads/warhammer-age-of-sigmar/"
            title="Warhammer Community"
            detail="Official rules, battle profiles, warscrolls and FAQs"
          />
          <Resource
            url="https://wahapedia.ru/aos4/the-rules/quick-start-guide/"
            title="Wahapedia · 4th edition"
            detail="Rules, faction reference and warscrolls"
          />
        </div>

        <Card className="grid gap-3 bg-surface-muted" padding="sm">
          <div className="flex items-start gap-3">
            <div className="grid size-9 shrink-0 place-items-center rounded-sm bg-surface-accent text-accent">
              <Shield size={18} />
            </div>
            <div className="min-w-0">
              <h2 className="font-bold text-foreground">Battle profiles at a glance</h2>
              <p className="mt-1 text-sm text-muted">
                Choose a unit to start an army. Check the official downloads for warscroll rules,
                restrictions and updates.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            <span>{factions.length} factions</span>
            <span>{all.length} units</span>
            <span>{date}</span>
          </div>
        </Card>

        <div className="grid gap-2">
          <SectionHeader title="Units" count={filteredUnits.length} />
          <label className="relative block">
            <span className="sr-only">Search units</span>
            <SearchIcon
              size={16}
              className="pointer-events-none absolute top-3 left-3 text-muted"
              aria-hidden="true"
            />
            <input
              aria-label="Search units"
              className="input-base w-full pl-9"
              placeholder="Search units, factions or keywords"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setExactLink(false);
                setVisibleCount(80);
              }}
            />
          </label>
          <div className="grid gap-2 sm:grid-cols-3">
            <label className="grid gap-1 text-xs font-bold text-muted">
              <span>Faction</span>
              <select
                aria-label="Faction"
                className="input-base text-sm"
                value={faction}
                onChange={(event) => {
                  setFaction(event.target.value);
                  setQuery('');
                  setExactLink(false);
                  if (
                    factions
                      .find((f) => f.name === event.target.value)
                      ?.units.every((u) => u.legends)
                  )
                    setIncludeLegends(true);
                  setVisibleCount(80);
                }}
              >
                <option value="">All factions</option>
                {factionNames.map((name) => (
                  <option key={name}>{name}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-1 text-xs font-bold text-muted">
              <span>Unit type</span>
              <select
                aria-label="Unit type"
                className="input-base text-sm"
                value={category}
                onChange={(event) => {
                  setCategory(event.target.value);
                  setExactLink(false);
                  setVisibleCount(80);
                }}
              >
                <option value="all">All units</option>
                <option value="heroes">Heroes</option>
                <option value="units">Non-Hero units</option>
              </select>
            </label>
            <label className="grid gap-1 text-xs font-bold text-muted">
              <span>Sort by</span>
              <select
                aria-label="Sort units"
                className="input-base text-sm"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as 'name' | 'points');
                  setExactLink(false);
                  setVisibleCount(80);
                }}
              >
                <option value="name">Name</option>
                <option value="points">Points</option>
              </select>
            </label>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-body">
            <input
              type="checkbox"
              className="size-4 accent-accent-600"
              checked={includeLegends}
              onChange={(event) => {
                setIncludeLegends(event.target.checked);
                setExactLink(false);
                setVisibleCount(80);
              }}
            />{' '}
            Include Legends units
          </label>
        </div>

        {units.length === 0 ? (
          <Card padding="sm">
            <p className="text-sm text-muted">
              No units match those filters. Try clearing the search or including Legends.
            </p>
          </Card>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {units.map((unit) => {
              const params = new URLSearchParams({ faction: unit.faction, unit: unit.name });
              return (
                <Card
                  key={`${unit.faction}/${unit.name}`}
                  padding="sm"
                  className="grid min-w-0 gap-2"
                >
                  <div className="flex items-start gap-3">
                    {aosPhotoFor('unit', unit.faction, unit.name) ? (
                      <AosPortrait
                        asset={aosPhotoFor('unit', unit.faction, unit.name)}
                        name={unit.name}
                        className="size-16 sm:size-20"
                      />
                    ) : (
                      <div className="grid size-9 shrink-0 place-items-center rounded-sm bg-surface-muted text-accent">
                        <Sparkles size={17} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="font-bold text-foreground [overflow-wrap:anywhere]">
                        {unit.name}
                      </h3>
                      <p className="text-xs text-muted">
                        {unit.faction} · {unit.alliance}
                      </p>
                    </div>
                    <AosFactChip
                      {...aosFact.points(unit.points, unit.name)}
                      variant="primary"
                    >
                      <span className="font-mono text-sm font-bold">{unit.points} pts</span>
                    </AosFactChip>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {unit.hero && (
                      <AosFactChip
                        title="Hero"
                        subtitle={unit.name}
                        details="This catalogue entry is marked as a Hero. Hero status is source data. Regiment options and command abilities come from the faction rules, warscroll and battlepack, not from the keyword string shown on this card."
                        variant="primary"
                      >
                        <span className="inline-flex items-center gap-1"><AosTypeGlyph type="hero" />Hero</span>
                      </AosFactChip>
                    )}
                    {unit.unique && (
                      <AosFactChip
                        title="Unique"
                        subtitle={unit.name}
                        details="This entry is marked Unique in the source catalogue. It is a source flag, not an inferred keyword rule. Check the current battlepack for duplicate limits and exceptions."
                      >
                        Unique
                      </AosFactChip>
                    )}
                    {unit.legends && (
                      <AosFactChip
                        title="Legends"
                        subtitle={unit.name}
                        details="This entry is marked Legends in the catalogue. Legends availability and restrictions depend on the battlepack or event. Check the current official rules before including it."
                        variant="warning"
                      >
                        Legends
                      </AosFactChip>
                    )}
                    {unit.reinforceable && (
                      <AosFactChip
                        title="Reinforceable"
                        subtitle={unit.name}
                        details="The battle-profile data marks this unit as reinforceable. Reinforcing doubles its listed model count and points in the army editor. Confirm the current battlepack limits before use."
                      >
                        Reinforceable
                      </AosFactChip>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-1 text-xs text-body">
                    <AosFactChip {...aosFact.models(unit.size, unit.name)}>
                      {unit.size} model{unit.size === 1 ? '' : 's'}
                    </AosFactChip>
                    {unit.base && <span>· Base {unit.base}</span>}
                    {unit.keywords && (
                      <AosFactChip
                        {...(unit.hero
                          ? aosFact.regimentOptions(unit.keywords, unit.name)
                          : aosFact.keywords(unit.keywords, unit.name))}
                      >
                        <span className="max-w-full [overflow-wrap:anywhere]">{unit.keywords}</span>
                      </AosFactChip>
                    )}
                    <AosCoverageChip subject={unit.name} sourceUrl={source} />
                  </div>
                  <Link
                    aria-label={`Start army with ${unit.name}`}
                    to={`/age-of-sigmar?${params.toString()}`}
                    className="focus-ring-primary mt-1 inline-flex items-center justify-center gap-1 rounded-sm border border-border-strong px-2 py-1.5 text-xs font-bold text-accent hover:border-border-accent"
                  >
                    <Plus size={14} /> Start army
                  </Link>
                </Card>
              );
            })}
          </div>
        )}

        {filteredUnits.length > visibleCount && (
          <Button
            variant="secondary"
            className="mx-auto"
            onClick={() => setVisibleCount((count) => count + 80)}
          >
            Show more units
          </Button>
        )}
        <div className="flex items-center gap-2 border-t border-border-subtle pt-3 text-xs text-muted">
          <Filter size={14} aria-hidden="true" /> Data source{' '}
          <a
            className="text-accent underline"
            href={source}
            target="_blank"
            rel="noopener noreferrer"
          >
            official battle profiles
          </a>{' '}
          · {edition}
        </div>
      </div>
    </AppLayout>
  );
}
