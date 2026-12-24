import { useEquipment, availabilityLabel, type Source } from './equipment-search';
import { useEffect, useMemo, useState } from 'react';
import { Card } from '@/components/ui';
import { Picture } from './photos';
import catalogue from './catalogue.json';

interface Props {
  query: string;
  fighterType: string;
  onFighterChange: (name: string) => void;
  onTrade?: (name: string) => void;
}

export function ReferenceStock({ query, fighterType, onFighterChange, onTrade }: Props) {
  const [source, setSource] = useState<Source>(fighterType ? 'fighter' : 'all');
  const [availability, setAvailability] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [edition, setEdition] = useState('');
  const [market, setMarket] = useState('');
  const [gang, setGang] = useState('');
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set());
  const [openCategories, setOpenCategories] = useState<Set<string>>(new Set());
  const normalizedQuery = query.trim().toLowerCase();
  const { filtered } = useEquipment(query, source, fighterType, availability, maxPrice, edition, market);
  const stockFiltered = useMemo(() => filtered.filter((entry) => !gang || entry.houses.includes(gang)), [filtered, gang]);
  const groups = useMemo(() => {
    const output = new Map<string, Map<string, typeof catalogue.equipment>>();
    stockFiltered.forEach((entry) => {
      const kind = entry.itemClass || 'Equipment';
      const category = entry.category || 'General';
      if (!output.has(kind)) output.set(kind, new Map());
      const categories = output.get(kind)!;
      if (!categories.has(category)) categories.set(category, []);
      categories.get(category)!.push(entry);
    });
    return output;
  }, [stockFiltered]);
  const autoExpand = Boolean(normalizedQuery || fighterType || source === 'trading' || availability || maxPrice || edition || market || gang);
  useEffect(() => {
    if (!autoExpand) {
      setOpenGroups(new Set());
      setOpenCategories(new Set());
      return;
    }
    setOpenGroups(new Set(groups.keys()));
    setOpenCategories(new Set([...groups.entries()].flatMap(([kind, categories]) => [...categories.keys()].map((category) => `${kind}/${category}`))));
  }, [autoExpand, groups]);
  const none = <p className="py-4 text-sm text-muted">No matching equipment.</p>;
  return (
    <div className="grid min-w-0 gap-3">
      <div className="grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4">
        <select
          aria-label="Fighter equipment list"
          className="input-base min-w-0 text-sm col-span-2 sm:col-span-1"
          value={fighterType}
          onChange={(event) => {
            onFighterChange(event.target.value);
            setSource(event.target.value ? 'fighter' : 'all');
          }}
        >
          <option value="">All fighters</option>
          {catalogue.fighters.map((fighter) => (
            <option key={`${fighter.house}-${fighter.name}`} value={fighter.name}>
              {fighter.name} · {fighter.house}
            </option>
          ))}
        </select>
        <select aria-label="Gang equipment list" className="input-base min-w-0 text-sm col-span-2 sm:col-span-1" value={gang} onChange={(event) => setGang(event.target.value)}>
          <option value="">All gangs</option>
          {catalogue.houses.map((house) => <option key={house} value={house}>{house}</option>)}
        </select>
        <select
          aria-label="Equipment source"
          className="input-base min-w-0 text-sm col-span-2 sm:col-span-1"
          value={source}
          onChange={(event) => {
            setSource(event.target.value as Source);
            if (event.target.value !== 'fighter') onFighterChange('');
          }}
        >
          <option value="fighter" disabled={!fighterType}>
            Fighter's list
          </option>
          <option value="trading">Trading Post</option>
          <option value="all">Unrestricted</option>
        </select>
        <select
          aria-label="Filter by availability"
          className="input-base min-w-0 text-sm"
          value={availability}
          onChange={(event) => setAvailability(event.target.value)}
        >
          <option value="">All availability</option>
          {[...new Set(catalogue.equipment.map(availabilityLabel))].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        <input
          aria-label="Maximum price"
          className="input-base min-w-0 text-sm"
          type="text"
          inputMode="numeric"
          placeholder="Max price (cr)"
          value={maxPrice}
          onChange={(event) => setMaxPrice(event.target.value.replace(/\D/g, ''))}
        />
        <select aria-label="Edition" className="input-base min-w-0 text-sm" value={edition} onChange={(event) => setEdition(event.target.value)}><option value="">All editions</option><option value="2023">2023</option><option value="2026">2026 · N26</option></select>
        <select aria-label="Market" className="input-base min-w-0 text-sm" value={market} onChange={(event) => setMarket(event.target.value)}><option value="">All markets · unrestricted</option><option value="General">General</option><option value="Restricted">Restricted</option><option value="Nomad">Nomad</option><option value="House">House</option></select>
        <button type="button" className="text-xs font-semibold text-accent underline" onClick={() => { setEdition(''); setMarket(''); setAvailability(''); setMaxPrice(''); setSource(fighterType ? 'fighter' : 'all'); }}>Reset filters</button>
      </div>
      <p role="status" className="text-xs text-muted">
        {stockFiltered.length} listings of {catalogue.equipment.length}
      </p>
      {stockFiltered.length === 0
        ? none
        : [...groups.entries()].map(([kind, categories]) => (
            <details
              key={`${kind}-${fighterType}-${normalizedQuery}-${source}-${availability}-${maxPrice}-${edition}-${market}`}
              open={openGroups.has(kind)}
              onToggle={(event) => setOpenGroups((current) => { const next = new Set(current); if (event.currentTarget.open) next.add(kind); else next.delete(kind); return next; })}
            >
              <summary className="cursor-pointer py-2 text-xs font-bold uppercase tracking-wide text-accent">
                {kind}
              </summary>
              {[...categories.entries()].map(([category, items]) => (
                <details key={category} open={openCategories.has(`${kind}/${category}`)} onToggle={(event) => setOpenCategories((current) => { const next = new Set(current); const key = `${kind}/${category}`; if (event.currentTarget.open) next.add(key); else next.delete(key); return next; })} className="ml-2">
                  <summary className="cursor-pointer py-2 text-sm font-semibold text-foreground">
                    {category}{' '}
                    <span className="text-xs font-normal text-muted">({items.length})</span>
                  </summary>
                  {openCategories.has(`${kind}/${category}`) && <div className="grid gap-2 pb-2 lg:grid-cols-2">
                    {items.map((item) => {
                      const eligible = item.fighterTypes;
                      const defaults = catalogue.fighters
                        .filter((fighter) => fighter.equipment.includes(item.name))
                        .map((fighter) => fighter.name);
                      return (
                        <Card key={item.name} padding="sm" className="grid min-w-0 gap-2">
                          <div className="flex min-w-0 items-center gap-3">
                            <Picture name={item.name} />
                            <div className="min-w-0 flex-1">
                              <h3 className="break-words font-bold text-foreground">{item.name}</h3>
                              <p className="text-xs text-muted">
                                {availabilityLabel(item)} · {item.edition} · {item.market}{item.restriction ? ` · ${item.restriction}` : ''}
                              </p>
                            </div>
                            <span className="shrink-0 font-mono text-sm font-bold text-accent">
                              {item.priceText || (item.variable ? 'Variable' : `${item.cost} cr`)}
                            </span>
                          </div>
                          {item.profiles.map((profile, profileIndex) => (
                            <div key={`${item.name}-${profile.name}-${profileIndex}`} className="space-y-0.5 text-xs text-body">
                              <p className="font-semibold">{profile.name}</p>
                              <p>
                                Range {profile.short} / {profile.long} · Accuracy{' '}
                                {profile.accuracyShort} / {profile.accuracyLong}
                              </p>
                              <p>{[profile.priceText && `Price ${profile.priceText}`, profile.availability && `Availability ${profile.availability}`, profile.strength && `S ${profile.strength}`, profile.ap && `AP ${profile.ap}`, profile.damage && `D ${profile.damage}`, profile.ammo && `Ammo ${profile.ammo}`, profile.lethality && `Lethality ${profile.lethality}`].filter(Boolean).join(' · ')}</p>
                              {profile.traits !== '-' && (
                                <p className="font-bold">{profile.traits}</p>
                              )}
                            </div>
                          ))}
                          {eligible.length > 0 && (
                            <details className="text-xs text-muted">
                              <summary className="cursor-pointer py-1 font-semibold text-foreground">
                                Fighter lists ({eligible.length})
                              </summary>
                              {eligible.join(', ')}
                            </details>
                          )}
                          {defaults.length > 0 && (
                            <p className="text-xs text-muted">
                              Starting gear · {defaults.join(', ')}
                            </p>
                          )}
                          {onTrade && (
                            <button
                              type="button"
                              className="focus-ring-primary min-h-10 justify-self-start text-sm font-bold text-accent hover:underline"
                              onClick={() => onTrade(item.name)}
                            >
                              Trade {item.name}
                            </button>
                          )}
                          {item.source && <a className="text-xs text-accent underline" href={item.source} target="_blank" rel="noreferrer">Source</a>}
                        </Card>
                      );
                    })}
                  </div>}
                </details>
              ))}
            </details>
          ))}
    </div>
  );
}
