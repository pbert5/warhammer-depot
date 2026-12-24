import { useMemo, useState } from 'react';
import { Card } from '@/components/ui';
import { Picture } from './photos';
import catalogue from './catalogue.json';

type Equipment = (typeof catalogue.equipment)[number];
interface Props {
  query: string;
  fighterType: string;
  onFighterChange: (name: string) => void;
  onTrade?: (name: string) => void;
}

const availabilityLabel = (entry: Equipment) => entry.availability === 'C' ? 'Common' : entry.rarity ? `Rare ${entry.rarity}` : entry.availability;
const searchable = (entry: Equipment) => [entry.name, entry.category, entry.itemClass, availabilityLabel(entry), ...(entry.houses ?? []), ...(entry.fighterTypes ?? []), ...(entry.profiles ?? []).flatMap((p) => [p.name, p.traits])].filter(Boolean).join(' ').toLowerCase();

export function ReferenceStock({ query, fighterType, onFighterChange, onTrade }: Props) {
  const [source, setSource] = useState<'fighter' | 'trading' | 'all'>('all');
  const [availability, setAvailability] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const filtered = useMemo(() => catalogue.equipment.filter((entry) => {
    if (source === 'trading' && !entry.tradingPost) return false;
    if (source === 'fighter' && fighterType && !entry.fighterTypes.includes(fighterType)) return false;
    if (availability && availabilityLabel(entry) !== availability) return false;
    if (maxPrice && entry.cost > Number(maxPrice)) return false;
    return !normalizedQuery || searchable(entry).includes(normalizedQuery);
  }), [availability, fighterType, maxPrice, normalizedQuery, source]);
  const groups = useMemo(() => {
    const output = new Map<string, Map<string, Equipment[]>>();
    filtered.forEach((entry) => {
      const kind = entry.itemClass || 'Equipment';
      const category = entry.category || 'General';
      if (!output.has(kind)) output.set(kind, new Map());
      const categories = output.get(kind)!;
      if (!categories.has(category)) categories.set(category, []);
      categories.get(category)!.push(entry);
    });
    return output;
  }, [filtered]);
  const none = <p className="py-4 text-sm text-muted">No matching equipment.</p>;
  return <div className="grid min-w-0 gap-3">
    <div className="grid min-w-0 grid-cols-2 gap-2">
      <select aria-label="Fighter equipment list" className="input-base min-w-0 text-sm" value={fighterType} onChange={(event) => onFighterChange(event.target.value)}>
        <option value="">All fighters</option>
        {catalogue.fighters.map((fighter) => <option key={`${fighter.house}-${fighter.name}`} value={fighter.name}>{fighter.name} · {fighter.house}</option>)}
      </select>
      <select aria-label="Equipment source" className="input-base min-w-0 text-sm" value={source} onChange={(event) => setSource(event.target.value as typeof source)}>
        <option value="fighter">Fighter's list</option><option value="trading">Trading Post</option><option value="all">Unrestricted</option>
      </select>
      <select aria-label="Filter by availability" className="input-base min-w-0 text-sm" value={availability} onChange={(event) => setAvailability(event.target.value)}>
        <option value="">All availability</option>
        {[...new Set(catalogue.equipment.map(availabilityLabel))].map((value) => <option key={value}>{value}</option>)}
      </select>
      <input aria-label="Maximum price" className="input-base min-w-0 text-sm" type="text" inputMode="numeric" placeholder="Max price (cr)" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value.replace(/\D/g, ''))} />
    </div>
    {filtered.length === 0 ? none : [...groups.entries()].map(([kind, categories]) => <details key={`${kind}-${normalizedQuery}-${source}-${availability}-${maxPrice}`} open>
      <summary className="cursor-pointer py-2 text-xs font-bold uppercase tracking-wide text-accent">{kind}</summary>
      {[...categories.entries()].map(([category, items]) => <details key={category} open className="ml-2">
        <summary className="cursor-pointer py-2 text-sm font-semibold text-foreground">{category} <span className="text-xs font-normal text-muted">({items.length})</span></summary>
        <div className="grid gap-2 pb-2">
          {items.map((item) => {
            const eligible = item.fighterTypes?.length ? item.fighterTypes : catalogue.fighters.filter((fighter) => fighter.equipment.includes(item.name)).map((fighter) => fighter.name);
            return <Card key={item.name} padding="sm" className="grid min-w-0 gap-2">
              <div className="flex min-w-0 items-center gap-3"><Picture name={item.name} /><div className="min-w-0 flex-1"><h3 className="truncate font-bold text-foreground">{item.name}</h3><p className="text-xs text-muted">{availabilityLabel(item)}{item.category ? ` · ${item.category}` : ''}</p></div><span className="shrink-0 font-mono text-sm font-bold text-accent">{item.cost} cr</span></div>
              {item.profiles.map((profile) => <div key={profile.name} className="space-y-0.5 text-xs text-body"><p>Range {profile.short} / {profile.long} · Accuracy {profile.accuracyShort} / {profile.accuracyLong}</p><p>S {profile.strength} · AP {profile.ap} · D {profile.damage} · Ammo {profile.ammo}</p>{profile.traits !== '-' && <p className="font-bold">{profile.traits}</p>}</div>)}
              {eligible.length > 0 && <p className="text-xs text-muted"><span className="font-semibold text-foreground">Eligible fighters</span> · {eligible.join(', ')}</p>}
              {onTrade && <button type="button" className="focus-ring-primary justify-self-start text-xs font-bold text-accent hover:underline" onClick={() => onTrade(item.name)}>Trade {item.name}</button>}
            </Card>;
          })}
        </div>
      </details>)}
    </details>)}
  </div>;
}
