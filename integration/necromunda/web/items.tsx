import { EquipmentBrowser } from './equipment-browser';
import { EquipmentCard } from './equipment-card';
import { SkillButton } from './fighter-context';
import { useState } from 'react';
import { ChevronDown, LayoutGrid, Plus, X } from 'lucide-react';
import { Button, Search } from '@/components/ui';
import { equipmentFor, profilesFor } from './equipment-profile';
import type { Fighter, Item } from './model';

interface Props {
  label: string;
  options: Item[];
  items: Item[];
  onChange: (items: Item[]) => void;
  skills?: boolean;
  browser?: boolean;
  fighterType?: string;
  house?: string;
  edition?: Fighter['edition'];
  vehicle?: boolean;
}

// Use the recruit's actual offers, including their prices and prerequisites.
// The unrestricted Trading Post catalogue would offer a different set of weapons here.
function CompareGear({
  house,
  edition,
  options,
  items,
  onChange
}: Pick<Props, 'house' | 'edition' | 'options' | 'items' | 'onChange'>) {
  const [query, setQuery] = useState('');
  const matches = options.filter((item) => {
    const entry = equipmentFor(item.name, edition, house);
    const traits = entry ? profilesFor(entry).map((p) => p.traits) : [];
    return [item.name, entry?.category, ...traits]
      .join(' ')
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  });
  return (
    <div className="grid min-w-0 gap-2">
      <Search
        label="Filter recruitment gear"
        placeholder="Search by weapon, category or trait"
        value={query}
        onChange={setQuery}
        clearable
      />
      <div
        className="grid max-h-[48dvh] min-w-0 gap-2 overflow-y-auto rounded-sm border border-border-subtle p-1"
        key={query}
      >
        {matches.map((item) => {
          const count = items.filter((gear) => gear.name === item.name).length;
          return (
            <EquipmentCard
              key={item.name}
              item={item}
              house={house}
              edition={edition}
              actions={
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-muted" role="status">
                    {count ? count + ' equipped' : ''}
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={items.length >= 200}
                    aria-label={'Equip ' + item.name}
                    onClick={() => onChange([...items, { name: item.name, cost: item.cost }])}
                  >
                    <Plus size={14} aria-hidden="true" /> Equip
                  </Button>
                </div>
              }
            />
          );
        })}
        {!matches.length && <p className="p-2 text-sm text-muted">No matching equipment.</p>}
      </div>
    </div>
  );
}

export function Items({
  label,
  options,
  items,
  onChange,
  skills,
  browser,
  fighterType,
  house,
  edition,
  vehicle
}: Props) {
  const [compare, setCompare] = useState(false);
  const [selected, select] = useState('');
  const [custom, setCustom] = useState('');
  const name = selected === 'custom' ? custom.trim() : selected;
  const choice =
    selected && selected !== 'custom'
      ? options.find((entry) => entry.name === selected)
      : undefined;
  const add = () => {
    const cost = choice?.cost ?? 0;
    onChange([...items, { name, cost }]);
    select('');
    setCustom('');
  };
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {!browser && !vehicle && !skills && options.length > 0 && (
        <button
          type="button"
          aria-expanded={compare}
          onClick={() => {
            setCompare(!compare);
            select('');
          }}
          className="focus-ring-primary flex min-h-10 items-center gap-2 rounded-sm border border-border-subtle px-3 text-sm font-bold text-accent"
        >
          <LayoutGrid size={16} aria-hidden="true" /> Compare gear
          <span className="type-label">{options.length}</span>
          <ChevronDown
            size={16}
            className={compare ? 'ml-auto rotate-180' : 'ml-auto'}
            aria-hidden="true"
          />
        </button>
      )}
      {compare && options.length > 0 ? (
        <CompareGear
          house={house}
          edition={edition}
          items={items}
          options={options}
          onChange={onChange}
        />
      ) : browser ? (
        <EquipmentBrowser
          key={fighterType + ':' + edition}
          defaultEdition={edition}
          fighterType={fighterType}
          house={house}
          capacity={200 - items.length}
          onAdd={(item, quantity) =>
            onChange([...items, ...Array.from({ length: quantity }, () => ({ ...item }))])
          }
        />
      ) : (
        <>
          <div className="flex items-center gap-2">
            <select
              aria-label={label}
              name={label}
              className="input-base min-w-0 flex-1 text-sm"
              value={selected}
              onChange={(e) => select(e.target.value)}
            >
              <option value="">Choose {label.toLowerCase()}…</option>
              {options.map((item) => (
                <option key={item.name} value={item.name}>
                  {item.name}
                  {skills ? '' : ` · ${item.cost} cr`}
                </option>
              ))}
              <option value="custom">Custom {label.toLowerCase()}…</option>
            </select>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={add}
              disabled={
                !name || items.length >= 200 || (skills && items.some((i) => i.name === name))
              }
            >
              Add {label.toLowerCase()}
            </Button>
          </div>
          {skills && choice && <SkillButton name={choice.name} edition={edition} />}
          {!skills && choice && (
            <EquipmentCard item={choice} house={house} edition={edition} vehicle={vehicle} />
          )}
          {selected === 'custom' && (
            <input
              aria-label={`Custom ${label.toLowerCase()}`}
              name={`custom-${label}`}
              className="input-base"
              maxLength={100}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder={`Custom ${label.toLowerCase()} name`}
            />
          )}
        </>
      )}
      {items.map((item, index) => {
        const remove = (
          <button
            type="button"
            aria-label={`Remove ${item.name}`}
            className="focus-ring-primary grid size-10 shrink-0 cursor-pointer place-items-center rounded-sm text-muted hover:text-danger-fg"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
          >
            <X size={16} />
          </button>
        );
        if (skills)
          return (
            <div
              key={index}
              className="flex items-center justify-between gap-2 border-b border-border-subtle text-sm"
            >
              <SkillButton name={item.name} edition={edition} />
              {remove}
            </div>
          );
        return (
          <EquipmentCard
            key={index}
            item={item}
            edition={edition}
            house={house}
            vehicle={vehicle}
            showCost={false}
            actions={
              <div className="flex items-center gap-2 border-t border-border-subtle pt-1">
                <span className="type-label">Cost</span>
                <input
                  aria-label={`${item.name} cost`}
                  name={`${label}-cost-${index}`}
                  type="number"
                  min={0}
                  max={9999999}
                  className="input-base h-9 max-w-24 text-right text-sm"
                  value={item.cost}
                  onChange={(e) =>
                    onChange(
                      items.map((v, i) =>
                        i === index ? { ...v, cost: Number(e.target.value) } : v
                      )
                    )
                  }
                />
                <span className="type-label">cr</span>
                <span className="ml-auto">{remove}</span>
              </div>
            }
          />
        );
      })}
    </div>
  );
}
