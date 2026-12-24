import { useMemo, useState } from 'react';
import { Button, Search } from '@/components/ui';
import type { Item } from './model';
import catalogue from './catalogue.json';
import { Picture } from './photos';

type CatalogueEquipment = (typeof catalogue.equipment)[number] & {
  itemClass?: string;
  fighterTypes?: string[];
  tradingPost?: boolean;
  rarity?: number;
};

interface Props {
  onAdd: (item: Item, quantity: number) => void;
  credits?: number;
  action?: string;
  tradingPost?: boolean;
  fighterType?: string;
  capacity: number;
}

const entries = catalogue.equipment as CatalogueEquipment[];
const text = (entry: CatalogueEquipment) =>
  [entry.name, entry.category, entry.itemClass, entry.availability, ...(entry.houses ?? []), ...(entry.profiles ?? []).flatMap((p) => [p.name, p.traits])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

export function EquipmentBrowser({ onAdd, credits, action = 'Add', tradingPost, fighterType, capacity }: Props) {
  const [query, setQuery] = useState('');
  const [availability, setAvailability] = useState('');
  const [selected, setSelected] = useState<CatalogueEquipment | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [custom, setCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCost, setCustomCost] = useState(0);
  const [maxPrice, setMaxPrice] = useState('');
  const [source, setSource] = useState<'fighter' | 'trading' | 'all'>(fighterType ? 'fighter' : tradingPost === true ? 'trading' : 'all');
  const filtered = useMemo(() => entries.filter((entry) => {
    const fighterMatch = source !== 'fighter' || !fighterType || Boolean(entry.fighterTypes?.includes(fighterType));
    const marketMatch = source !== 'trading' || Boolean(entry.tradingPost);
    const explicitMatch = tradingPost === undefined || Boolean(entry.tradingPost) === tradingPost;
    const normalizedAvailability = (entry.availability ?? '').toLowerCase() === 'common' ? 'c' : (entry.availability ?? '').toLowerCase();
    const availabilityMatch = !availability || normalizedAvailability === availability.toLowerCase();
    const priceMatch = !maxPrice || entry.cost <= Number(maxPrice);
    return fighterMatch && marketMatch && explicitMatch && availabilityMatch && priceMatch && (!query.trim() || text(entry).includes(query.trim().toLowerCase()));
  }), [availability, fighterType, maxPrice, query, source, tradingPost]);
  const groups = useMemo(() => {
    const grouped = new Map<string, Map<string, CatalogueEquipment[]>>();
    filtered.forEach((entry) => {
      const kind = entry.itemClass || 'Equipment';
      const category = entry.category || 'General';
      if (!grouped.has(kind)) grouped.set(kind, new Map());
      const categories = grouped.get(kind)!;
      if (!categories.has(category)) categories.set(category, []);
      categories.get(category)!.push(entry);
    });
    return grouped;
  }, [filtered]);
  const cost = custom ? customCost : (selected?.cost ?? 0);
  const canAdd = capacity > 0 && Number.isSafeInteger(cost) && Number.isSafeInteger(quantity) && Boolean(custom ? customName.trim() : selected) && quantity > 0 && quantity <= capacity && (credits === undefined || cost * quantity <= credits);
  const add = () => {
    if (!canAdd) return;
    onAdd({ name: custom ? customName.trim() : selected!.name, cost }, Math.min(quantity, capacity));
    setSelected(null);
    setCustom(false);
    setCustomName('');
    setCustomCost(0);
    setQuantity(1);
  };
  return (
    <div className="grid min-w-0 gap-2" data-testid="equipment-browser" onKeyDown={(event) => { if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.preventDefault(); }}>
      <div className="grid min-w-0 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Search clearable label="Search equipment" placeholder="Search by name, class, trait or house" value={query} onChange={setQuery} />
        {!tradingPost && <select aria-label="Equipment source" className="input-base text-sm" value={source} onChange={(event) => setSource(event.target.value as typeof source)}>
          {fighterType && <option value="fighter">Fighter's list</option>}<option value="trading">Trading Post</option><option value="all">Unrestricted</option>
        </select>}
        <select aria-label="Filter by availability" className="input-base text-sm" value={availability} onChange={(event) => setAvailability(event.target.value)}>
          <option value="">All availability</option>
          {[...new Set(entries.map((entry) => entry.availability).filter(Boolean))].map((value) => <option key={value}>{value}</option>)}
        </select>
        <input aria-label="Maximum price" className="input-base" type="number" min={0} max={9999999} placeholder="Max price" value={maxPrice} onChange={(event) => setMaxPrice(event.target.value.replace(/\D/g, ''))} />
      </div>
      <div className="max-h-72 overflow-y-auto rounded-sm border border-border-subtle p-1">
        {[...groups.entries()].map(([kind, categories]) => (
          <details key={kind} open={Boolean(query.trim())}>
            <summary className="cursor-pointer px-2 py-1 text-xs font-bold uppercase tracking-wide text-accent">{kind}</summary>
            {[...categories.entries()].map(([category, categoryEntries]) => (
              <details key={category} className="ml-2" open={Boolean(query.trim())}>
                <summary className="cursor-pointer px-2 py-1 text-sm font-semibold text-foreground">{category} <span className="text-xs font-normal text-muted">({categoryEntries.length})</span></summary>
                <div className="grid gap-1 pb-1 pl-2">
                  {categoryEntries.map((entry) => (
                    <button key={entry.name} type="button" className={`flex min-w-0 items-center justify-between gap-2 rounded-sm border px-2 py-1.5 text-left text-sm ${selected?.name === entry.name ? 'border-border-accent bg-surface-muted' : 'border-transparent hover:border-border-subtle'}`} onClick={() => { setSelected(entry); setCustom(false); }}>
                      <span className="min-w-0"><span className="block truncate">{entry.name}</span><span className="text-xs text-muted">{entry.availability || 'Trading post'}{entry.profiles?.length ? ` · ${entry.profiles.map((p) => p.traits).filter(Boolean).join(', ')}` : ''}</span></span>
                      <span className="shrink-0 tabular-nums">{entry.cost} cr</span>
                    </button>
                  ))}
                </div>
              </details>
            ))}
          </details>
        ))}
        {!filtered.length && <p className="p-3 text-sm text-muted">No matching equipment.</p>}
      </div>
      <button type="button" className="text-left text-xs font-semibold text-accent hover:underline" onClick={() => { setCustom(true); setSelected(null); }}>+ Add custom equipment</button>
      {(selected || custom) && <div className="grid min-w-0 gap-2 rounded-sm border border-border-subtle bg-surface-muted p-2 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
        {selected && <Picture name={selected.name} size="item" />}
        {custom ? <input aria-label="Custom equipment" className="input-base" maxLength={100} placeholder="Equipment name" value={customName} onChange={(event) => setCustomName(event.target.value)} /> : <div className="self-center text-sm font-semibold">{selected?.name}</div>}
        {custom && <label className="flex items-center gap-1 text-xs text-muted">Cost <input aria-label="Custom equipment cost" className="input-base h-9 w-24" type="number" min={0} max={9999999} value={customCost} onChange={(event) => setCustomCost(Math.max(0, Number(event.target.value) || 0))} /> cr</label>}
        <label className="flex items-center gap-1 text-xs text-muted">Qty <input aria-label="Equipment quantity" className="input-base h-9 w-16" type="number" min={1} max={99} value={quantity} onChange={(event) => setQuantity(Math.max(1, Math.min(99, Number(event.target.value) || 1)))} /></label>
        <Button type="button" variant="secondary" size="sm" disabled={!canAdd} onClick={add}>{action}{cost ? ` · ${cost * quantity} cr` : ''}</Button>
      </div>}
      {selected?.profiles?.length ? <div className="grid gap-1 text-xs text-muted">{selected.profiles.map((profile) => <div key={profile.name}><span className="font-semibold text-foreground">{profile.name}</span>{profile.traits ? ` · ${profile.traits}` : ''}{Object.entries(profile).filter(([key, value]) => key !== 'name' && key !== 'traits' && value).map(([key, value]) => ` · ${key} ${value}`).join('')}</div>)}</div> : null}
      {!capacity && <p className="text-xs text-danger-fg">This roster is full.</p>}
      {capacity > 0 && quantity > capacity && <p className="text-xs text-danger-fg">Choose {capacity} or fewer.</p>}
      {credits !== undefined && <p className="text-xs text-muted">Available credits {credits} cr</p>}
    </div>
  );
}
