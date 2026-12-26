import { EquipmentBrowser } from './equipment-browser';
import { EquipmentCard } from './equipment-card';
import { SkillButton } from './fighter-context';
import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { Button, Search } from '@/components/ui';
import { gearGroup, profilesFor } from './equipment-profile';
import type { Fighter, Item } from './model';
import {
  EquipmentGroupList,
  EquipmentLayoutToggle,
  equipmentKind,
  equipmentKindOrder,
  type EquipmentLayout
} from './equipment-layout';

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
  fighter?: Pick<Fighter, 'stats'>;
}

// Use the recruit's actual offers, including their prices and prerequisites.
// The unrestricted Trading Post catalogue would offer a different set of weapons here.
function RecruitmentGear({
  house,
  edition,
  options,
  items,
  fighter,
  onChange
}: Pick<Props, 'house' | 'edition' | 'options' | 'items' | 'fighter' | 'onChange'>) {
  const [query, setQuery] = useState('');
  const [layout, setLayout] = useState<EquipmentLayout>('list');
  const [custom, setCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customCost, setCustomCost] = useState('0');
  const groups = new Map<string, Map<string, Item[]>>();
  const search = query.trim().toLowerCase();
  for (const item of options) {
    const { entry, itemClass, category } = gearGroup(item.name, edition, house);
    const kind = equipmentKind(itemClass, category);
    const profiles = entry ? profilesFor(entry) : [];
    const terms = [item.name, kind, category, ...profiles.flatMap((p) => [p.name, p.traits])];
    if (search && !terms.join(' ').toLowerCase().includes(search)) continue;
    const categories = groups.get(kind) ?? new Map<string, Item[]>();
    const entries = categories.get(category) ?? [];
    entries.push(item);
    categories.set(category, entries);
    groups.set(kind, categories);
  }
  return (
    <div className="grid min-w-0 gap-2">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <Search
          className="min-w-0 flex-1 basis-48"
          label="Filter recruitment gear"
          placeholder="Search by weapon, category or trait"
          value={query}
          onChange={setQuery}
          clearable
        />
        <EquipmentLayoutToggle layout={layout} onLayout={setLayout} />
      </div>
      <div className="grid min-w-0 gap-2">
        <EquipmentGroupList
          key={query}
          groups={groups}
          expanded={Boolean(search)}
          preview
          layout={layout}
          render={(item) => {
            const count = items.filter((gear) => gear.name === item.name).length;
            return (
              <EquipmentCard
                quick={layout === 'quick'}
                key={item.name}
                compact
                item={item}
                house={house}
                edition={edition}
                fighter={fighter}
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
          }}
        />
        {!groups.size && <p className="p-2 text-sm text-muted">No matching equipment.</p>}
      </div>
      <button
        type="button"
        className="focus-ring-primary min-h-8 text-left text-xs font-semibold text-accent hover:underline"
        aria-expanded={custom}
        onClick={() => setCustom(!custom)}
      >
        + Add custom equipment
      </button>
      {custom && (
        <div className="grid min-w-0 grid-cols-2 items-center gap-2 rounded-sm border border-border-subtle bg-surface-muted p-2">
          <input
            aria-label="Custom equipment"
            className="input-base col-span-2 min-w-0"
            maxLength={100}
            placeholder="Equipment name"
            value={customName}
            onChange={(event) => setCustomName(event.target.value)}
          />
          <label className="flex items-center gap-1 text-xs text-muted">
            Cost
            <input
              aria-label="Custom equipment cost"
              className="input-base h-9 min-w-0"
              inputMode="numeric"
              maxLength={7}
              value={customCost}
              onChange={(event) => setCustomCost(event.target.value)}
            />
            cr
          </label>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={!customName.trim() || !/^\d{1,7}$/.test(customCost) || items.length >= 200}
            onClick={() => {
              onChange([...items, { name: customName.trim(), cost: Number(customCost) }]);
              setCustom(false);
              setCustomName('');
              setCustomCost('0');
            }}
          >
            Equip
          </Button>
        </div>
      )}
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
  vehicle,
  fighter
}: Props) {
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
  const equipped = items.map((item, index) => ({ item, index }));
  if (!skills && !vehicle) {
    const order = (item: Item) => {
      const { itemClass, category } = gearGroup(item.name, edition, house);
      return equipmentKindOrder(equipmentKind(itemClass, category));
    };
    equipped.sort((a, b) => order(a.item) - order(b.item));
  }
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {!browser && !vehicle && !skills ? (
        <RecruitmentGear
          house={house}
          edition={edition}
          items={items}
          options={options}
          fighter={fighter}
          onChange={onChange}
        />
      ) : browser ? (
        <EquipmentBrowser
          key={fighterType + ':' + edition}
          defaultEdition={edition}
          fighterType={fighterType}
          fighter={fighter}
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
      {equipped.map(({ item, index }) => {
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
            compact={!vehicle}
            item={item}
            edition={edition}
            house={house}
            fighter={fighter}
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
