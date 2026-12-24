import { useEquipment, availabilityLabel, type Source } from './equipment-search';
import { useState } from 'react';
import { Button, Search } from '@/components/ui';
import type { Item } from './model';
import catalogue from './catalogue.json';
import { Picture } from './photos';

type CatalogueEquipment = (typeof catalogue.equipment)[number];

interface Props {
  onAdd: (item: Item, quantity: number) => void;
  credits?: number;
  action?: string;
  tradingPost?: boolean;
  fighterType?: string;
  capacity: number;
  initialItem?: string;
}

const entries = catalogue.equipment;
export function EquipmentBrowser({
  onAdd,
  credits,
  action = 'Add',
  tradingPost,
  fighterType,
  capacity,
  initialItem
}: Props) {
  const initialEntry = initialItem
    ? entries.find((entry) => entry.name === initialItem)
    : undefined;
  const [query, setQuery] = useState(initialItem ?? '');
  const [availability, setAvailability] = useState('');
  const [selected, setSelected] = useState<CatalogueEquipment | null>(initialEntry ?? null);
  const [quantityText, setQuantity] = useState('1');
  const quantity = Number(quantityText);
  const [custom, setCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCost, setCustomCost] = useState('0');
  const [selectedPrice, setSelectedPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [edition, setEdition] = useState(initialEntry?.edition ?? '2023');
  const [market, setMarket] = useState(initialEntry?.market ?? (fighterType ? '' : 'General'));
  const [source, setSource] = useState<Source>(fighterType && !initialItem ? 'fighter' : 'all');
  const { filtered, groups } = useEquipment(
    query,
    source,
    fighterType,
    availability,
    maxPrice,
    edition,
    market
  );
  const cost = custom
    ? Number(customCost)
    : Number(selected?.variable ? selectedPrice : (selected?.cost ?? 0));
  const variablePrice = Boolean(selected?.variable) && !selectedPrice;
  const canAdd =
    capacity > 0 &&
    Number.isSafeInteger(cost) &&
    cost >= 0 &&
    cost <= 9999999 &&
    Number.isSafeInteger(quantity) &&
    Boolean(
      custom
        ? customName.trim() && customCost
        : selected && filtered.includes(selected) && !variablePrice
    ) &&
    quantity > 0 &&
    quantity <= capacity &&
    (credits === undefined || cost * quantity <= credits);
  const add = () => {
    if (!canAdd) return;
    onAdd(
      { name: custom ? customName.trim() : selected!.name, cost },
      Math.min(quantity, capacity)
    );
    setSelected(null);
    setCustom(false);
    setCustomName('');
    setCustomCost('0');
    setQuantity('1');
  };
  return (
    <div
      className="grid min-w-0 gap-2"
      data-testid="equipment-browser"
      onKeyDown={(event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement)
          event.preventDefault();
      }}
    >
      <div className="grid min-w-0 gap-2 grid-cols-2">
        <Search
          className="col-span-2 min-w-0"
          clearable
          label="Search equipment"
          placeholder="Search by name, class, trait or house"
          value={query}
          onChange={(value) => {
            setSelected(null);
            setQuery(value);
          }}
        />
        {!tradingPost && (
          <select
            aria-label="Equipment source"
            className="input-base col-span-2 text-sm"
            value={source}
            onChange={(event) => {
              setSelected(null);
              setSource(event.target.value as typeof source);
              setMarket('');
            }}
          >
            {fighterType && <option value="fighter">Fighter's list</option>}
            <option value="trading">Trading Post</option>
            <option value="all">Unrestricted</option>
          </select>
        )}
        <select
          aria-label="Edition"
          className="input-base min-w-0 text-sm"
          value={edition}
          onChange={(event) => {
            setSelected(null);
            setEdition(event.target.value);
          }}
        >
          <option value="2023">2023</option>
          <option value="2026">2026 · N26</option>
        </select>
        <select
          aria-label="Market"
          className="input-base min-w-0 text-sm"
          value={market}
          onChange={(event) => {
            setSelected(null);
            setMarket(event.target.value);
            if (event.target.value === 'House' && source === 'trading') setSource('all');
          }}
        >
          <option value="">All markets</option>
          <option value="General">General</option>
          <option value="Restricted">Restricted</option>
          <option value="Nomad">Nomad</option>
          <option value="House">House</option>
        </select>
        <select
          aria-label="Filter by availability"
          className="input-base min-w-0 text-sm"
          value={availability}
          onChange={(event) => {
            setSelected(null);
            setAvailability(event.target.value);
          }}
        >
          <option value="">All availability</option>
          {[...new Set(entries.map(availabilityLabel))].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
        <input
          aria-label="Maximum price"
          className="input-base min-w-0 text-sm"
          type="text"
          inputMode="numeric"
          maxLength={7}
          placeholder="Max price (cr)"
          value={maxPrice}
          onChange={(event) => {
            setSelected(null);
            setMaxPrice(event.target.value.replace(/\D/g, ''));
          }}
        />
        <button
          type="button"
          className="text-xs font-semibold text-accent underline"
          onClick={() => {
            setQuery('');
            setAvailability('');
            setMaxPrice('');
            setEdition('2023');
            setMarket(fighterType ? '' : 'General');
            setSelected(null);
          }}
        >
          Reset filters
        </button>
      </div>
      <div className="max-h-72 overflow-y-auto rounded-sm border border-border-subtle p-1">
        {[...groups.entries()].map(([kind, categories]) => (
          <details
            key={kind + query + availability + maxPrice + source + edition + market}
            open={Boolean(
              query.trim() ||
              availability ||
              maxPrice ||
              edition !== '2023' ||
              (market && market !== 'General')
            )}
          >
            <summary className="cursor-pointer px-2 py-1 text-xs font-bold uppercase tracking-wide text-accent">
              {kind}
            </summary>
            {[...categories.entries()].map(([category, categoryEntries]) => (
              <details
                key={category}
                className="ml-2"
                open={Boolean(
                  query.trim() ||
                  availability ||
                  maxPrice ||
                  edition !== '2023' ||
                  (market && market !== 'General')
                )}
              >
                <summary className="cursor-pointer px-2 py-2 text-sm font-semibold text-foreground">
                  {category}{' '}
                  <span className="text-xs font-normal text-muted">({categoryEntries.length})</span>
                </summary>
                <div className="grid gap-1 pb-1 pl-2">
                  {categoryEntries.map((entry) => (
                    <button
                      key={entry.name}
                      aria-pressed={selected === entry}
                      type="button"
                      className={`flex min-w-0 items-center justify-between gap-2 rounded-sm border px-2 py-1.5 text-left text-sm ${selected?.name === entry.name ? 'border-border-accent bg-surface-muted' : 'border-transparent hover:border-border-subtle'}`}
                      onClick={() => {
                        setSelected(entry);
                        setSelectedPrice(entry.variable ? '' : String(entry.cost));
                        setCustom(false);
                      }}
                    >
                      <span className="min-w-0">
                        <span className="block break-words">{entry.name}</span>
                        <span className="text-xs text-muted">
                          {availabilityLabel(entry)}
                          {entry.profiles?.length
                            ? ` · ${entry.profiles
                                .map((p) => p.traits)
                                .filter(Boolean)
                                .join(', ')}`
                            : ''}
                        </span>
                        {entry.restriction && (
                          <span className="text-xs text-muted"> · {entry.restriction}</span>
                        )}
                      </span>
                      <span className="shrink-0 tabular-nums">
                        {entry.priceText || (entry.variable ? 'Variable' : `${entry.cost} cr`)}
                      </span>
                    </button>
                  ))}
                </div>
              </details>
            ))}
          </details>
        ))}
        {!filtered.length && <p className="p-3 text-sm text-muted">No matching equipment.</p>}
      </div>
      <button
        type="button"
        className="text-left text-xs font-semibold text-accent hover:underline"
        onClick={() => {
          setCustom(true);
          setSelected(null);
        }}
      >
        + Add custom equipment
      </button>
      {(selected || custom) && (
        <div className="grid min-w-0 grid-cols-2 items-center gap-2 rounded-sm border border-border-subtle bg-surface-muted p-2">
          <div className="col-span-2 flex min-w-0 items-center gap-2">
            {selected && <Picture name={selected.name} size="item" />}
            {custom ? (
              <input
                aria-label="Custom equipment"
                className="input-base"
                maxLength={100}
                placeholder="Equipment name"
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
              />
            ) : (
              <div className="min-w-0 self-center text-sm font-semibold">
                {selected?.name}
                <span className="ml-2 text-xs text-muted">{selected?.priceText}</span>
              </div>
            )}
          </div>
          {selected?.variable && (
            <label className="col-span-2 flex items-center gap-2 text-xs text-muted">
              Price required{' '}
              <input
                aria-label="Equipment price"
                className="input-base h-9 w-28"
                type="number"
                min={0}
                max={9999999}
                value={selectedPrice}
                onChange={(event) => setSelectedPrice(event.target.value.replace(/\D/g, ''))}
              />{' '}
              cr
            </label>
          )}
          {custom && (
            <label className="col-span-2 flex items-center gap-1 text-xs text-muted">
              Cost{' '}
              <input
                aria-label="Custom equipment cost"
                className="input-base h-9 w-24"
                type="number"
                min={0}
                max={9999999}
                value={customCost}
                onChange={(event) => setCustomCost(event.target.value)}
              />{' '}
              cr
            </label>
          )}
          <label className="flex items-center gap-1 text-xs text-muted">
            Qty{' '}
            <input
              aria-label="Equipment quantity"
              className="input-base h-9 w-16"
              type="number"
              min={1}
              max={capacity}
              value={quantityText}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </label>
          <Button type="button" variant="secondary" size="sm" disabled={!canAdd} onClick={add}>
            {action}
            {cost ? ` · ${cost * quantity} cr` : ''}
          </Button>
        </div>
      )}
      {selected?.profiles.map((profile) => (
        <div key={profile.name} className="text-xs text-muted">
          <strong>{profile.name}</strong> · Range {profile.short} / {profile.long} · Accuracy{' '}
          {profile.accuracyShort} / {profile.accuracyLong}
          <p>
            {[
              profile.strength && `S ${profile.strength}`,
              profile.ap && `AP ${profile.ap}`,
              profile.damage && `D ${profile.damage}`,
              profile.ammo && `Ammo ${profile.ammo}`,
              profile.lethality && `Lethality ${profile.lethality}`
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {profile.traits}
          {profile.lethality ? ` · Lethality ${profile.lethality}` : ''}
        </div>
      ))}
      {selected?.source && (
        <a
          className="text-xs text-accent underline"
          href={selected.source}
          target="_blank"
          rel="noreferrer"
        >
          Source
        </a>
      )}
      {credits !== undefined && cost * quantity > credits && (
        <p role="status" className="text-xs text-danger-fg">
          Short by {cost * quantity - credits} cr
        </p>
      )}
      {!capacity && <p className="text-xs text-danger-fg">This roster is full.</p>}
      {capacity > 0 && quantity > capacity && (
        <p className="text-xs text-danger-fg">Choose {capacity} or fewer.</p>
      )}
      {credits === undefined && (
        <p className="text-xs text-muted">Roster edits leave credits on hand unchanged.</p>
      )}
    </div>
  );
}
