import { useState } from 'react';
import {
  armyOptions,
  unitOptions,
  type Army,
  type ArmyOption,
  type Unit,
  type UnitOption
} from './army-model';
import { options as choices } from './options.json';

import { labels } from './roster';
import { AosPortrait, aosPhotoFor } from './aos-art';

type Field = ArmyOption | UnitOption;
type Props = { faction: string } & (
  { field: ArmyOption; initial?: Army } | { field: UnitOption; initial?: Unit }
);

export function OptionField({ field, faction, initial }: Props) {
  const saved = initial as
    (Partial<Record<Field, string>> & { costs?: Partial<Record<Field, number>> }) | undefined;
  const [name, setName] = useState(saved?.[field] ?? '');
  const [cost, setCost] = useState(String(saved?.costs?.[field] ?? 0));
  const options = choices.filter(
    (c) => c.field === field && (c.faction === faction || c.faction === '*')
  );
  const label = labels[field];
  return (
    <div className="flex min-w-0 items-end gap-2">
      {name.trim() && (
        <AosPortrait asset={aosPhotoFor('option', faction, name, field)} name={name} />
      )}
      <label className="grid min-w-0 flex-1 gap-1 font-medium">
        {label}
        <input
          className="input-base min-w-0"
          list={field + '-choices'}
          name={field}
          value={name}
          placeholder={options.length ? 'Choose or enter a name' : 'Optional'}
          maxLength={120}
          onChange={(event) => {
            const next = event.target.value;
            setName(next);
            setCost(String(options.find((c) => c.name === next)?.points ?? 0));
          }}
        />
      </label>
      <datalist id={field + '-choices'}>
        {options.map((c) => (
          <option key={c.name} value={c.name}>
            {c.points} pts
          </option>
        ))}
      </datalist>
      {name.trim() && (
        <label className="grid w-20 shrink-0 gap-1 font-medium">
          Points
          <input
            aria-label={label + ' points'}
            name={field + 'Cost'}
            className="input-base"
            type="number"
            min={0}
            max={99999}
            required
            value={cost}
            onChange={(event) => setCost(event.target.value)}
          />
        </label>
      )}
    </div>
  );
}

export function readOptions(data: FormData, kind: 'army'): Pick<Army, ArmyOption | 'costs'>;
export function readOptions(data: FormData, kind: 'unit'): Pick<Unit, UnitOption | 'costs'>;
export function readOptions(data: FormData, kind: 'army' | 'unit') {
  const fields = kind === 'army' ? armyOptions : unitOptions;
  const names = {} as Record<Field, string>;
  const costs: Partial<Record<Field, number>> = {};
  for (const key of fields) {
    names[key] = String(data.get(key) ?? '').trim();
    if (names[key]) costs[key] = Number(data.get(key + 'Cost'));
  }
  return { ...names, costs };
}
