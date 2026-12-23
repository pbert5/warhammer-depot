import type { ReactNode } from 'react';
import type { depot } from '@depot/core';
import QuantityStepper from '@/components/ui/quantity-stepper';
import { WeaponIcon } from '@/weapon-icons/weapon-icon';

type Gear = depot.WargearRef[];

export function Kit({ items, faction }: { items: Gear; faction: string }) {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.id, (counts.get(item.id) ?? 0) + 1);
  return (
    <span className="flex flex-wrap gap-x-3 gap-y-1 text-sm font-normal text-body">
      {Array.from(new Map(items.map((item) => [item.id, item.name])), ([id, name]) => (
        <span className="min-w-0 break-words" key={id}>
          {!id.startsWith('ability:') && <WeaponIcon name={name} faction={faction} />}
          {counts.get(id)! > 1 && counts.get(id) + '× '}
          {name}
        </span>
      ))}
    </span>
  );
}

export function Choice({
  group,
  label,
  checked,
  select,
  children
}: {
  group: string;
  label: string;
  checked: boolean;
  select: () => void;
  children?: ReactNode;
}) {
  return (
    <label
      className={
        'flex min-h-11 min-w-0 cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm font-semibold focus-within:ring-2 focus-within:ring-accent ' +
        (checked
          ? 'border-border-accent bg-surface-accent'
          : 'border-border-strong bg-surface-muted hover:bg-surface-soft')
      }
    >
      <input
        type="radio"
        name={group}
        aria-label={label}
        className="size-4 shrink-0 accent-accent-500"
        checked={checked}
        onChange={select}
      />
      <span className="min-w-0 break-words">{children ?? label}</span>
    </label>
  );
}

export function CustomEquipment({
  catalogue,
  items,
  faction,
  change
}: {
  catalogue: Gear;
  items: Gear;
  faction: string;
  change: (next: Gear) => void;
}) {
  return (
    <div className="divide-y divide-border-subtle">
      <p className="pb-2 text-sm text-muted">
        Equipment per model. Check custom combinations against the datasheet.
      </p>
      {Array.from(
        new Map([...catalogue, ...items].map((item) => [item.id, item])),
        ([id, item]) => (
          <div key={id} className="flex items-center justify-between gap-2 py-1">
            <Kit items={[item]} faction={faction} />
            <QuantityStepper
              value={items.filter((w) => w.id === id).length}
              decreaseLabel={'Decrease ' + item.name}
              increaseLabel={'Increase ' + item.name}
              onDecrease={() =>
                change(items.filter((_, index) => index !== items.findIndex((w) => w.id === id)))
              }
              onIncrease={() => change([...items, item])}
            />
          </div>
        )
      )}
    </div>
  );
}
