import { Picture } from './photos';
import { useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui';
import type { Item } from './model';
import { EquipmentBrowser } from './equipment-browser';

interface Props {
  label: string;
  options: Item[];
  items: Item[];
  onChange: (items: Item[]) => void;
  skills?: boolean;
  browser?: boolean;
  fighterType?: string;
  tradingPost?: boolean;
}

export function Items({
  label,
  options,
  items,
  onChange,
  skills,
  browser,
  fighterType,
  tradingPost
}: Props) {
  const [selected, select] = useState('');
  const [custom, setCustom] = useState('');
  const name = selected === 'custom' ? custom.trim() : selected;
  const add = () => {
    const cost = options.find((entry) => entry.name === selected)?.cost ?? 0;
    onChange([...items, { name, cost }]);
    select('');
    setCustom('');
  };
  return (
    <div className="flex min-w-0 flex-col gap-2">
      {browser && !skills && (
        <EquipmentBrowser
          key={`${label}-${fighterType ?? ''}`}
          fighterType={fighterType}
          tradingPost={tradingPost}
          capacity={Math.max(0, 200 - items.length)}
          onAdd={(item, quantity) =>
            onChange([...items, ...Array.from({ length: quantity }, () => item)])
          }
        />
      )}
      {(!browser || skills) && (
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
              disabled={!name || (skills && items.some((i) => i.name === name))}
            >
              Add {label.toLowerCase()}
            </Button>
          </div>
          {!skills && selected && <Picture name={selected} size="preview" />}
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
          {items.map((item, index) => (
            <div
              key={index}
              className="flex items-center gap-2 border-b border-border-subtle text-sm"
            >
              {!skills && <Picture name={item.name} size="item" />}
              <span className="min-w-0 flex-1 break-words">{item.name}</span>
              {!skills && (
                <>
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
                </>
              )}
              <button
                type="button"
                aria-label={`Remove ${item.name}`}
                className="focus-ring-primary grid size-10 cursor-pointer place-items-center text-muted hover:text-danger-fg"
                onClick={() => onChange(items.filter((_, i) => i !== index))}
              >
                <X size={16} />
              </button>
            </div>
          ))}
        </>
      )}
      {browser &&
        !skills &&
        items.map((item, index) => (
          <div
            key={`browser-${index}`}
            className="flex items-center gap-2 border-b border-border-subtle text-sm"
          >
            <Picture name={item.name} size="item" />
            <span className="min-w-0 flex-1 break-words">{item.name}</span>
            <input
              aria-label={`${item.name} cost`}
              type="number"
              min={0}
              max={9999999}
              className="input-base h-9 max-w-24 text-right text-sm"
              value={item.cost}
              onChange={(e) =>
                onChange(
                  items.map((v, i) =>
                    i === index
                      ? { ...v, cost: Math.max(0, Math.trunc(Number(e.target.value) || 0)) }
                      : v
                  )
                )
              }
            />
            <span className="type-label">cr</span>
            <button
              type="button"
              aria-label={`Remove ${item.name}`}
              className="focus-ring-primary grid size-10 cursor-pointer place-items-center text-muted hover:text-danger-fg"
              onClick={() => onChange(items.filter((_, i) => i !== index))}
            >
              <X size={16} />
            </button>
          </div>
        ))}
    </div>
  );
}
