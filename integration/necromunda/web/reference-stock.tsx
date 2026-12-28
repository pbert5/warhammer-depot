import { useEquipment, availabilityLabel, autoExpandLimit, type Source } from './equipment-search';
import { useState } from 'react';
import { EquipmentCard } from './equipment-card';
import catalogue from './catalogue.json';
import {
  EquipmentGroupList,
  EquipmentLayoutToggle,
  type EquipmentLayout
} from './equipment-layout';
import { useShowN23 } from './edition-settings';

const modernStock = catalogue.equipment.filter((item) => item.edition === '2026');
const lists = [
  ...new Set(
    catalogue.equipment
      .filter((item) => item.market === 'House')
      .flatMap((item) => item.fighterTypes)
  )
]
  .sort()
  .filter((name) => !catalogue.fighters.some((f) => f.name === name));

interface Props {
  query: string;
  fighterType: string;
  onFighterChange: (name: string) => void;
  onTrade?: (name: string) => void;
}

export function ReferenceStock({ query, fighterType, onFighterChange, onTrade }: Props) {
  const showN23 = useShowN23();
  const stock = showN23 ? catalogue.equipment : modernStock;
  const gangs = [...new Set(stock.flatMap((item) => item.houses))].sort();
  const [layout, setLayout] = useState<EquipmentLayout>('list');
  const [source, setSource] = useState<Source>(fighterType ? 'fighter' : 'all');
  const [availability, setAvailability] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [edition, setEdition] = useState('');
  const [market, setMarket] = useState('');
  const [gang, setGang] = useState('');
  const normalizedQuery = query.trim().toLowerCase();
  const effectiveEdition = showN23 ? edition : '2026';
  const { filtered: stockFiltered, groups } = useEquipment(
    query,
    source,
    fighterType,
    availability,
    maxPrice,
    effectiveEdition,
    market,
    gang
  );
  const autoExpand = Boolean(
    normalizedQuery ||
    fighterType ||
    source === 'trading' ||
    availability ||
    maxPrice ||
    edition ||
    market ||
    gang
  );
  const groupResults = autoExpand && stockFiltered.length > autoExpandLimit;
  const none = <p className="py-4 text-sm text-muted">No matching equipment.</p>;
  return (
    <div className="grid min-w-0 gap-3">
      <div className="grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4">
        {showN23 && (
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
            <optgroup label="Gang list entries (2017–23)">
              {lists.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </optgroup>
          </select>
        )}
        <select
          aria-label="Gang equipment list"
          className="input-base min-w-0 text-sm col-span-2 sm:col-span-1"
          value={gang}
          onChange={(event) => setGang(event.target.value)}
        >
          <option value="">All gangs</option>
          {gangs.map((house) => (
            <option key={house} value={house}>
              {house}
            </option>
          ))}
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
          {showN23 && (
            <option value="fighter" disabled={!fighterType}>
              Fighter's list
            </option>
          )}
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
          {[...new Set(stock.map(availabilityLabel))].map((value) => (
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
        {showN23 && (
          <select
            aria-label="Edition"
            className="input-base min-w-0 text-sm"
            value={edition}
            onChange={(event) => setEdition(event.target.value)}
          >
            <option value="">All editions</option>
            <option value="2023">2023</option>
            <option value="2026">2026 · N26</option>
          </select>
        )}
        <select
          aria-label="Market"
          className="input-base min-w-0 text-sm"
          value={market}
          onChange={(event) => setMarket(event.target.value)}
        >
          <option value="">All markets · unrestricted</option>
          <option value="General">General</option>
          {showN23 && <option value="Restricted">Restricted</option>}
          {showN23 && <option value="Nomad">Nomad</option>}
          <option value="House">House</option>
        </select>
        <button
          type="button"
          className="text-xs font-semibold text-accent underline"
          onClick={() => {
            setGang('');
            setEdition('');
            setMarket('');
            setAvailability('');
            setMaxPrice('');
            onFighterChange('');
            setSource('all');
          }}
        >
          Reset filters
        </button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-xs text-muted">
          {stockFiltered.length} listings of {stock.length}
          {groupResults && ' · Open a category or narrow your search'}
        </p>
        <EquipmentLayoutToggle layout={layout} onLayout={setLayout} />
      </div>
      {stockFiltered.length === 0 ? (
        none
      ) : (
        <EquipmentGroupList
          key={JSON.stringify([
            fighterType,
            normalizedQuery,
            source,
            availability,
            maxPrice,
            edition,
            market,
            gang
          ])}
          groups={groups}
          layout={layout}
          open={autoExpand}
          expanded={autoExpand && !groupResults}
          render={(item) => {
            const eligible = item.fighterTypes;
            const defaults = (showN23 ? catalogue.fighters : [])
              .filter((fighter) => fighter.equipment.includes(item.name))
              .map((fighter) => fighter.name);
            return (
              <EquipmentCard
                quick={layout === 'quick'}
                key={item.name}
                item={item}
                entry={item}
                compact
                actions={
                  <>
                    {eligible.length > 0 && (
                      <details className="text-xs text-muted">
                        <summary className="focus-ring-primary cursor-pointer py-1 font-semibold text-foreground">
                          Fighter lists ({eligible.length})
                        </summary>
                        {eligible.join(', ')}
                      </details>
                    )}
                    {defaults.length > 0 && (
                      <p className="text-xs text-muted">Starting gear · {defaults.join(', ')}</p>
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
                  </>
                }
              />
            );
          }}
        />
      )}
    </div>
  );
}
