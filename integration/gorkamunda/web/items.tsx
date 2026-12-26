import { currency, isMob } from './gork';
import { GearDetail } from './gork-library';
import { FighterDetail } from './fighter-detail';
import { Glyph } from './glyph';
import type { Edition } from './presets';
import { Picture } from './photos';
import { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui';
import type { Item } from './model';
import { gorkGear } from './gork-gear';
import { gorkEquipmentKind, GorkProfile } from './gork-armoury';
import {
  EquipmentLayoutToggle,
  equipmentKindOrder,
  equipmentResultsClass,
  type EquipmentLayout
} from '../necromunda/equipment-layout';

interface Props {
  house?: string;
  edition?: Edition;
  url?: string;
  label: string;
  options: Item[];
  items: Item[];
  onChange: (items: Item[]) => void;
  kind?: 'equipment' | 'skill' | 'vehicle';
}

export function Items({
  house = '',
  edition,
  url,
  label,
  options,
  items,
  onChange,
  kind = 'equipment'
}: Props) {
  const skills = kind === 'skill';
  const [selected, select] = useState('');
  const [custom, setCustom] = useState('');
  const [query, setQuery] = useState('');
  const [layout, setLayout] = useState<EquipmentLayout>('list');
  const name = selected === 'custom' ? custom.trim() : selected;
  const mobEquipment = isMob(house) && kind === 'equipment';
  const gearByName = useMemo(() => new Map(gorkGear(house).map((item) => [item.name, item])), [house]);
  const groupedOptions = useMemo(() => {
    if (!mobEquipment) return [];
    const needle = query.trim().toLowerCase();
    const groups = new Map<string, Item[]>();
    for (const item of [...options].sort((a, b) => a.name.localeCompare(b.name))) {
      const gear = gearByName.get(item.name);
      const group = gorkEquipmentKind(gear?.category);
      const searchable = [item.name, group, gear?.category, gear?.detail, gear?.restriction];
      if (needle && !searchable.join(' ').toLowerCase().includes(needle)) continue;
      const entries = groups.get(group) ?? [];
      entries.push(item);
      groups.set(group, entries);
    }
    return [...groups.entries()].sort(([a], [b]) => equipmentKindOrder(a) - equipmentKindOrder(b));
  }, [gearByName, mobEquipment, options, query]);
  const detail = (value: string) =>
    isMob(house) && kind === 'equipment' ? (
      <GearDetail house={house} name={value} />
    ) : (
      <FighterDetail kind={kind} name={value} edition={edition} url={url} />
    );
  const add = () => {
    const cost = options.find((entry) => entry.name === selected)?.cost ?? 0;
    onChange([...items, { name, cost }]);
    select('');
    setCustom('');
  };
  const equipped = items.map((item, index) => ({ item, index }));
  if (mobEquipment) {
    const order = (item: Item) => equipmentKindOrder(gorkEquipmentKind(gearByName.get(item.name)?.category));
    equipped.sort((a, b) => order(a.item) - order(b.item));
  }
  const customInput = (
    <input
      aria-label={`Custom ${label.toLowerCase()}`}
      name={`custom-${label}`}
      className="input-base min-w-0 flex-1"
      maxLength={100}
      value={custom}
      onChange={(e) => setCustom(e.target.value)}
      placeholder={`Custom ${label.toLowerCase()} name`}
    />
  );
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {mobEquipment && (
        <div className="grid gap-2 rounded-md border border-border-subtle bg-surface-muted p-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              aria-label={`Search ${label}`}
              className="input-base min-w-0 flex-1 basis-48 text-sm"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search weapons, armour, wargear…"
            />
            <EquipmentLayoutToggle layout={layout} onLayout={setLayout} />
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="justify-self-start"
            aria-expanded={selected === 'custom'}
            onClick={() => select(selected === 'custom' ? '' : 'custom')}
          >
            + Add custom equipment
          </Button>
          {selected === 'custom' && (
            <div className="flex min-w-0 items-center gap-2">
              {customInput}
              <Button type="button" variant="secondary" size="sm" onClick={add} disabled={!name}>
                Add custom equipment
              </Button>
            </div>
          )}
          <div className="grid min-w-0 gap-3" data-testid="gork-equipment-results" data-layout={layout}>
            {groupedOptions.map(([group, entries]) => (
              <section key={group} className="grid min-w-0 gap-1" aria-label={group}>
                <h3 className="type-label border-b border-border-subtle pb-1 text-accent">{group}</h3>
                <div className={equipmentResultsClass(layout)}>
                  {entries.map((item) => {
                    const gear = gearByName.get(item.name);
                    return (
                      <article key={item.name} className="grid min-w-0 gap-1 rounded-sm border border-border-subtle bg-surface-card p-2" data-testid="gork-equipment-card">
                        <div className="flex min-w-0 items-start gap-2">
                          <div className="min-w-0 flex-1">
                            <GearDetail house={house} name={item.name} compact />
                            <p className="type-label tabular-nums">{item.cost} {currency(house)}</p>
                          </div>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            aria-label={`Equip ${item.name}`}
                            onClick={() => onChange([...items, { name: item.name, cost: item.cost }])}
                          >
                            Equip
                          </Button>
                        </div>
                        {gear && (
                          <div className="text-xs leading-relaxed text-body [overflow-wrap:anywhere]">
                            <GorkProfile item={gear} />
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
          {!groupedOptions.length && <p className="px-1 text-sm text-muted">No matching equipment.</p>}
        </div>
      )}
      {!mobEquipment && <div className="flex items-center gap-2">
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
              {skills ? '' : ` · ${item.cost} ${currency(house)}`}
            </option>
          ))}
          <option value="custom">Custom {label.toLowerCase()}…</option>
        </select>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={add}
          disabled={!name || (skills && items.some((i) => i.name === name))}
        >
          Add {label.toLowerCase()}
        </Button>
      </div>}
      {selected && selected !== 'custom' && (
        <>
          {detail(selected)}
          {!skills && !isMob(house) && <Picture name={selected} size="preview" />}
        </>
      )}
      {!mobEquipment && selected === 'custom' && (
        <div className="flex min-w-0 items-center gap-2">
          <Glyph kind={kind} name={name} />
          {customInput}
        </div>
      )}
      {equipped.map(({ item, index }) => (
        <div key={index} className="flex items-center gap-2 border-b border-border-subtle text-sm">
          {!skills && !isMob(house) && <Picture name={item.name} size="item" />}
          <div className="min-w-0 flex-1">{detail(item.name)}</div>
          {!skills && (
            <>
              <input
                aria-label={`${item.name} cost`}
                name={`${label}-cost-${index}`}
                type="number"
                min={0}
                max={9999999}
                className="input-base h-9 w-16 shrink-0 text-right text-sm sm:w-24"
                value={item.cost}
                onChange={(e) =>
                  onChange(
                    items.map((v, i) => (i === index ? { ...v, cost: Number(e.target.value) } : v))
                  )
                }
              />
              <span className="type-label">{currency(house)}</span>
            </>
          )}
          <button
            type="button"
            aria-label={`Remove ${item.name}`}
            className="focus-ring-primary grid size-10 shrink-0 cursor-pointer place-items-center text-muted hover:text-danger-fg"
            onClick={() => onChange(items.filter((_, i) => i !== index))}
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
