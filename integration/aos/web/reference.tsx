import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Filter,
  Plus,
  Search as SearchIcon,
  Shield,
  Sparkles
} from 'lucide-react';
import AppLayout from '@/components/layout';
import { Button, Card, SectionHeader } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { useLocation } from 'react-router-dom';
import { date, edition, factions, source, normalize } from './catalogue';
import { AosPortrait, aosPhotoFor } from './aos-art';
import { AosCoverageChip, AosFactChip, AosTypeGlyph, aosFact } from './aos-info';
import { FilterChoices } from '@/configuration/FilterChoices';
import { AllianceBanner, alliances } from './alliance-banner';

const path = '/age-of-sigmar/reference';
const referenceUrl = (params: Record<string, string>) => `${path}?${new URLSearchParams(params)}`;
const allUnits = factions.flatMap((entry) =>
  entry.units.map((unit) => ({ ...unit, faction: entry.name, alliance: entry.alliance }))
);
const pageSize = 80;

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
  const { search } = useLocation();
  const browseHeading = useRef<HTMLDivElement>(null);
  const previousSearch = useRef(search);
  useEffect(() => {
    if (previousSearch.current !== search) browseHeading.current?.focus();
    previousSearch.current = search;
  }, [search]);

  return <ReferenceBrowser key={search} search={search} browseHeading={browseHeading} />;
}

function ReferenceBrowser({
  search,
  browseHeading
}: {
  search: string;
  browseHeading: RefObject<HTMLDivElement | null>;
}) {
  const requested = new URLSearchParams(search);
  const selectedFaction = factions.find((entry) => entry.name === requested.get('faction'));
  const requestedUnit = requested.get('unit') ?? '';
  const selectedAlliance = alliances.find(
    (entry) => entry.name === requested.get('alliance')
  )?.name;
  const browseAll = requested.get('browse') === 'all';
  const [exactLink, setExactLink] = useState(Boolean(requestedUnit));
  const [query, setQuery] = useState(requestedUnit);
  const [factionFilter, setFactionFilter] = useState<string[]>([]);
  const [category, setCategory] = useState<string[]>([]);
  const [includeLegends, setIncludeLegends] = useState(
    () =>
      selectedFaction?.units.some((unit) => unit.name === requestedUnit && unit.legends) ||
      selectedFaction?.units.every((unit) => unit.legends) ||
      false
  );
  const [sort, setSort] = useState<'name' | 'points'>('name');
  const [visibleCount, setVisibleCount] = useState(pageSize);
  const matches = normalize(query);
  const showUnits = Boolean(
    selectedFaction || requestedUnit || browseAll || matches || factionFilter.length
  );
  const filteredUnits = (showUnits ? allUnits : [])
    .filter((unit) =>
      selectedFaction
        ? unit.faction === selectedFaction.name
        : !factionFilter.length || factionFilter.includes(unit.faction)
    )
    .filter((unit) => includeLegends || !unit.legends)
    .filter(
      (unit) =>
        category.length === 0 ||
        category.some((value) => (value === 'heroes' ? unit.hero : !unit.hero))
    )
    .filter((unit) =>
      exactLink
        ? Boolean(selectedFaction && unit.name === requestedUnit)
        : !matches ||
          normalize(`${unit.name} ${unit.faction} ${unit.alliance} ${unit.keywords}`).includes(
            matches
          )
    )
    .sort((a, b) =>
      sort === 'points'
        ? a.points - b.points || a.name.localeCompare(b.name)
        : a.name.localeCompare(b.name)
    );
  const units = filteredUnits.slice(0, visibleCount);
  const allianceFactions = factions.filter((entry) => entry.alliance === selectedAlliance);
  const allianceHref = selectedFaction
    ? referenceUrl({ alliance: selectedFaction.alliance })
    : path;
  const backToFaction = Boolean(selectedFaction && exactLink);
  const backHref =
    selectedFaction && backToFaction
      ? referenceUrl({ faction: selectedFaction.name })
      : selectedFaction
        ? allianceHref
        : selectedAlliance
          ? referenceUrl({ alliance: selectedAlliance })
          : path;
  const backLabel = backToFaction
    ? 'Back to faction units'
    : selectedFaction || selectedAlliance
      ? 'Back to factions'
      : 'Browse alliances';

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
            <span>{allUnits.length} units</span>
            <span>{date}</span>
          </div>
        </Card>

        <div className="grid gap-2">
          <div tabIndex={-1} ref={browseHeading}>
            <SectionHeader
              title={showUnits ? 'Units' : 'Browse reference'}
              count={showUnits ? filteredUnits.length : factions.length}
            />
          </div>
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
                setVisibleCount(pageSize);
              }}
            />
          </label>
          {!showUnits && (
            <div className="grid gap-3">
              <SectionHeader title="Browse by Grand Alliance" />
              <div
                className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                role="group"
                aria-label="Grand Alliance"
              >
                {alliances.map((entry) => (
                  <Link
                    key={entry.name}
                    to={referenceUrl({ alliance: entry.name })}
                    aria-current={selectedAlliance === entry.name ? 'page' : undefined}
                    className="focus-ring-primary flex items-center gap-2 rounded-sm border border-border-subtle bg-surface-card p-1.5 text-xs font-bold text-foreground hover:border-border-accent aria-[current=page]:border-accent-500 aria-[current=page]:bg-surface-accent sm:text-sm"
                  >
                    <AllianceBanner alliance={entry.name} />
                    {entry.name}
                  </Link>
                ))}
              </div>
              {selectedAlliance && (
                <div
                  className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3"
                  role="group"
                  aria-label={`${selectedAlliance} factions`}
                >
                  {allianceFactions.map((entry) => (
                    <div
                      key={entry.name}
                      className="surface-card flex min-w-0 items-center gap-2 p-3 hover:border-border-accent"
                    >
                      <AosPortrait
                        asset={aosPhotoFor('faction', entry.name)}
                        name={entry.name}
                        className="size-16"
                      />
                      <Link
                        to={referenceUrl({ faction: entry.name })}
                        aria-label={entry.name}
                        className="focus-ring-primary flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className="grid min-w-0 flex-1 gap-1">
                          <span className="text-sm font-bold text-foreground [overflow-wrap:anywhere]">
                            {entry.name}
                          </span>
                          <span className="type-label">
                            {entry.units.length}{' '}
                            {entry.units.every((unit) => unit.legends) ? 'Legends ' : ''}
                            {entry.units.length === 1 ? 'profile' : 'profiles'}
                          </span>
                        </span>
                        <ArrowRight className="shrink-0 text-accent" size={16} aria-hidden="true" />
                      </Link>
                    </div>
                  ))}
                </div>
              )}
              {!selectedAlliance && (
                <Link
                  to={referenceUrl({ browse: 'all' })}
                  className="focus-ring-primary inline-flex w-fit items-center gap-1 rounded-sm border border-border-strong px-3 py-2 text-sm font-bold text-accent hover:border-border-accent"
                >
                  Browse all units
                </Link>
              )}
            </div>
          )}
          {showUnits && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border-subtle bg-surface-muted px-3 py-2 text-sm">
              <span className="font-bold text-foreground">
                {selectedFaction?.name ?? (browseAll ? 'All units' : 'Search results')}
                {selectedFaction && (
                  <>
                    <span className="ml-1 font-normal text-muted">·</span>{' '}
                    <Link
                      to={allianceHref}
                      className="focus-ring-primary font-normal text-accent underline"
                    >
                      {selectedFaction.alliance}
                    </Link>
                  </>
                )}
              </span>
              <Link
                to={backHref}
                className="focus-ring-primary inline-flex items-center gap-1 font-bold text-accent"
              >
                <ArrowLeft size={15} aria-hidden="true" />
                {backLabel}
              </Link>
            </div>
          )}
          {showUnits && (
            <div className="grid gap-2 sm:grid-cols-3">
              {!selectedFaction && (
                <FilterChoices
                  label="Faction"
                  options={factions.map(({ name }) => ({ value: name, label: name }))}
                  selected={factionFilter}
                  onChange={(next) => {
                    setFactionFilter(next);
                    setExactLink(false);
                    if (
                      factions.some((f) => next.includes(f.name) && f.units.every((u) => u.legends))
                    )
                      setIncludeLegends(true);
                    setVisibleCount(pageSize);
                  }}
                />
              )}
              <FilterChoices
                label="Unit type"
                options={[
                  { value: 'heroes', label: 'Heroes' },
                  { value: 'units', label: 'Non-Hero units' }
                ]}
                selected={category}
                onChange={(next) => {
                  setCategory(next);
                  setVisibleCount(pageSize);
                }}
              />
              <label className="grid gap-1 text-xs font-bold text-muted">
                <span>Sort by</span>
                <select
                  aria-label="Sort units"
                  className="input-base text-sm"
                  value={sort}
                  onChange={(event) => {
                    setSort(event.target.value as 'name' | 'points');
                    setVisibleCount(pageSize);
                  }}
                >
                  <option value="name">Name</option>
                  <option value="points">Points</option>
                </select>
              </label>
            </div>
          )}
          {showUnits && (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-body">
              <input
                type="checkbox"
                className="size-4 accent-accent-600"
                checked={includeLegends}
                onChange={(event) => {
                  setIncludeLegends(event.target.checked);
                  setVisibleCount(pageSize);
                }}
              />{' '}
              Include Legends units
            </label>
          )}
        </div>

        {showUnits && units.length === 0 ? (
          <Card padding="sm">
            <p className="text-sm text-muted">
              No units match those filters. Try clearing the search or including Legends.
            </p>
          </Card>
        ) : showUnits ? (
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
                      {exactLink ? (
                        <h3 className="font-bold text-foreground [overflow-wrap:anywhere]">
                          {unit.name}
                        </h3>
                      ) : (
                        <h3 className="font-bold [overflow-wrap:anywhere]">
                          <Link
                            to={`${path}?${params}`}
                            className="focus-ring-primary text-foreground underline decoration-border-accent underline-offset-2"
                          >
                            {unit.name}
                          </Link>
                        </h3>
                      )}
                      <p className="text-xs text-muted">
                        {unit.faction} · {unit.alliance}
                      </p>
                    </div>
                    <AosFactChip {...aosFact.points(unit.points, unit.name)} variant="primary">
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
                        <span className="inline-flex items-center gap-1">
                          <AosTypeGlyph type="hero" />
                          Hero
                        </span>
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
        ) : null}

        {showUnits && filteredUnits.length > visibleCount && (
          <Button
            variant="secondary"
            className="mx-auto"
            onClick={() => setVisibleCount((count) => count + pageSize)}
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
