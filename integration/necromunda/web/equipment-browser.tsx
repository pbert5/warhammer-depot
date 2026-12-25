import { useEquipment, availabilityLabel, autoExpandLimit, type Source } from './equipment-search';
import { useState, type ReactNode } from 'react';
import { Button, Search } from '@/components/ui';
import type { Fighter, Item } from './model';
import catalogue from './catalogue.json';
import { EquipmentCard } from './equipment-card';
import { StockCategory } from './reference-stock';

type CatalogueEquipment = (typeof catalogue.equipment)[number];
export function EquipmentGroupList<T>({
  groups,
  expanded,
  render
}: {
  groups: Map<string, Map<string, T[]>>;
  expanded: boolean;
  render: (entry: T) => ReactNode;
}) {
  const ordered = [...groups].sort(([a], [b]) => Number(b === 'Weapons') - Number(a === 'Weapons'));
  return (
    <div className="grid min-w-0 items-start gap-2 @min-[36rem]:grid-cols-2">
      {ordered.map(([kind, categories]) => (
        <details
          key={kind}
          open
          className="min-w-0 only:col-span-full"
          data-testid={'equipment-kind-' + kind.toLowerCase()}
        >
          <summary className="focus-ring-primary cursor-pointer rounded-sm bg-surface-muted px-2 py-2.5 text-xs font-bold uppercase tracking-wide text-accent">
            {kind} · {[...categories.values()].reduce((total, rows) => total + rows.length, 0)}
          </summary>
          {[...categories].map(([category, entries]) => (
            <StockCategory
              key={category}
              category={category}
              count={entries.length}
              expanded={expanded}
            >
              {() => <div className="grid min-w-0 gap-2 pb-2">{entries.map(render)}</div>}
            </StockCategory>
          ))}
        </details>
      ))}
    </div>
  );
}

interface Props {
  onAdd: (item: Item, quantity: number) => void;
  credits?: number;
  action?: string;
  tradingPost?: boolean;
  fighterType?: string;
  defaultEdition?: Fighter['edition'];
  house?: string;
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
  defaultEdition = '2023',
  house,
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
  const [edition, setEdition] = useState(initialEntry?.edition ?? defaultEdition);
  const [market, setMarket] = useState(initialEntry?.market ?? (fighterType ? '' : 'General'));
  const [source, setSource] = useState<Source>(fighterType && !initialItem ? 'fighter' : 'all');
  // N26 stock is sourced by house. Only 2023 offers list eligible fighter types.
  const houseList = source === 'fighter' && edition === '2026';
  const { filtered, groups } = useEquipment(
    query,
    houseList ? 'all' : source,
    fighterType,
    availability,
    maxPrice,
    edition,
    market,
    source === 'fighter' ? house : ''
  );
  const cost = custom
    ? Number(customCost)
    : Number(selected?.variable ? selectedPrice : (selected?.cost ?? 0));
  const variablePrice = Boolean(selected?.variable) && !selectedPrice;
  const expand = Boolean(
    query.trim() ||
    availability ||
    maxPrice ||
    edition !== '2023' ||
    (market && market !== 'General')
  );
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
            {fighterType && (
              <option value="fighter">
                {edition === '2026' ? 'House list' : "Fighter's list"}
              </option>
            )}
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
            setEdition(defaultEdition);
            setMarket(fighterType ? '' : 'General');
            setSelected(null);
          }}
        >
          Reset filters
        </button>
      </div>
      {houseList && (
        <p className="text-xs text-muted">
          {house} offers · Check the fighter’s profile for eligibility before adding gear.
        </p>
      )}
      <div className="@container max-h-[min(48dvh,24rem)] min-w-0 overflow-y-auto rounded-sm border border-border-subtle p-1">
        <EquipmentGroupList
          key={JSON.stringify([query, availability, maxPrice, source, edition, market])}
          groups={groups}
          expanded={expand && filtered.length <= autoExpandLimit}
          render={(entry) => (
            <EquipmentCard
              key={entry.name}
              item={entry}
              entry={entry}
              choice={{
                selected: selected === entry,
                select: () => {
                  setSelected(entry);
                  setSelectedPrice(entry.variable ? '' : String(entry.cost));
                  setCustom(false);
                }
              }}
            />
          )}
        />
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
          <div className="col-span-2 min-w-0">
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
              selected && (
                <EquipmentCard item={selected} entry={selected} showCost={!selected.variable} />
              )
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
