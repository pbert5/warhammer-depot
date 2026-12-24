import { Picture } from './photos';
import React, { useMemo, useState } from 'react';

import { Items } from './items';
import { Button } from '@/components/ui';
import catalogue from './catalogue.json';
import { fighterCost, newId, statLabels, statuses, type Fighter } from './model';

type CatalogueFighter = (typeof catalogue.fighters)[number];
type Equipment = Fighter['equipment'][number];

interface Props {
  house: string;
  initial?: Fighter;
  onSave: (fighter: Fighter) => void;
  onCancel: () => void;
  busy: boolean;
}

const emptyStats = () => statLabels.map(() => null as number | null);

const blankFighter = (): Fighter => ({
  id: newId(),
  name: '',
  type: '',
  role: '',
  cost: 0,
  xp: 0,
  status: 'Active',
  stats: emptyStats(),
  equipment: [],
  skills: [],
  notes: ''
});

const clampNumber = (value: string, max: number) => {
  if (value === '') return 0;
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, Math.min(max, Math.trunc(number))) : 0;
};

const labelClass = 'text-[10px] font-bold uppercase tracking-wide text-muted';
const inputClass =
  'h-9 min-w-0 w-full rounded-sm border border-border-subtle bg-surface-base px-2 text-sm text-foreground focus-ring-primary';

const FieldLabel = ({ children, htmlFor }: { children: React.ReactNode; htmlFor: string }) => (
  <label className="flex flex-col gap-1" htmlFor={htmlFor}>
    {children}
  </label>
);

const FieldTitle = ({ children }: { children: React.ReactNode }) => (
  <span className={labelClass}>{children}</span>
);

const optionsForHouse = (house: string) =>
  catalogue.fighters.filter((fighter) => fighter.house === house || fighter.hired);

const copyEquipment = (equipment: string[]): Equipment[] =>
  equipment.map((name) => ({ name, cost: 0 }));

export const FighterEditor = ({ house, initial, onSave, onCancel, busy }: Props) => {
  const [fighter, setFighter] = useState<Fighter>(() => initial ?? blankFighter());
  const [error, setError] = useState('');
  const presets = useMemo(() => optionsForHouse(house), [house]);
  const total = fighterCost(fighter);

  const update = <K extends keyof Fighter>(key: K, value: Fighter[K]) =>
    setFighter((current) => ({ ...current, [key]: value }));

  const applyPreset = (value: string) => {
    if (!value) return update('type', '');
    const preset = presets.find((candidate) => candidate.name === value) as
      CatalogueFighter | undefined;
    if (!preset) return;
    setFighter((current) => ({
      ...current,
      type: preset.name,
      role: preset.role,
      cost: preset.cost,
      stats: preset.stats.map((stat) => stat ?? null),
      equipment: current.equipment.length ? current.equipment : copyEquipment(preset.equipment),
      skills: current.skills.length ? current.skills : [...preset.skills]
    }));
  };

  const save = () => {
    const name = fighter.name.trim();
    if (!name) return setError('Give this fighter a name.');
    if (name.length > 100) return setError('Fighter names are limited to 100 characters.');
    if (!fighter.type.trim()) return setError('Choose a fighter type or enter a custom type.');
    if (fighter.notes.length > 4000) return setError('Notes are limited to 4,000 characters.');
    setError('');
    onSave({ ...fighter, name, type: fighter.type.trim(), role: fighter.role.trim() });
  };

  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="fighter-editor">
      <div className="flex items-center justify-between gap-3">
        <Picture name={fighter.type} house={house} size="portrait" />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
            {house} · 2023 presets
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className={labelClass}>Fighter cost</p>
          <p className="text-xl font-bold tabular-nums text-foreground">{total} cr</p>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-3">
        <FieldLabel htmlFor="fighter-name">
          <FieldTitle>Fighter name</FieldTitle>
          <input
            id="fighter-name"
            className={inputClass}
            maxLength={100}
            value={fighter.name}
            onChange={(event) => update('name', event.target.value)}
          />
        </FieldLabel>
        <FieldLabel htmlFor="fighter-type">
          <FieldTitle>Fighter type</FieldTitle>
          <select
            id="fighter-type"
            className={inputClass}
            value={presets.some((preset) => preset.name === fighter.type) ? fighter.type : ''}
            onChange={(event) => applyPreset(event.target.value)}
          >
            <option value="">Custom fighter…</option>
            {presets.map((preset) => (
              <option key={`${preset.house}-${preset.name}`} value={preset.name}>
                {preset.name}
                {preset.hired ? ' · hired gun' : ''}
              </option>
            ))}
          </select>
        </FieldLabel>
        {!presets.some((p) => p.name === fighter.type) && (
          <FieldLabel htmlFor="fighter-custom-type">
            <FieldTitle>Custom fighter type</FieldTitle>
            <input
              id="fighter-custom-type"
              className={inputClass}
              maxLength={100}
              value={fighter.type}
              onChange={(event) => update('type', event.target.value)}
              placeholder="e.g. Hive Scum"
            />
          </FieldLabel>
        )}
        <FieldLabel htmlFor="fighter-role">
          <FieldTitle>Role</FieldTitle>
          <input
            id="fighter-role"
            className={inputClass}
            maxLength={100}
            value={fighter.role}
            onChange={(event) => update('role', event.target.value)}
            placeholder="Leader, Ganger…"
          />
        </FieldLabel>
        <FieldLabel htmlFor="fighter-cost">
          <FieldTitle>Base cost</FieldTitle>
          <input
            id="fighter-cost"
            className={inputClass}
            type="number"
            min={0}
            max={9999999}
            value={fighter.cost}
            onChange={(event) => update('cost', clampNumber(event.target.value, 9999999))}
          />
        </FieldLabel>
        <FieldLabel htmlFor="fighter-xp">
          <FieldTitle>Experience</FieldTitle>
          <input
            id="fighter-xp"
            className={inputClass}
            type="number"
            min={0}
            max={9999999}
            value={fighter.xp}
            onChange={(event) => update('xp', clampNumber(event.target.value, 9999999))}
          />
        </FieldLabel>
        <FieldLabel htmlFor="fighter-status">
          <FieldTitle>Status</FieldTitle>
          <select
            id="fighter-status"
            className={inputClass}
            value={fighter.status}
            onChange={(event) => update('status', event.target.value as Fighter['status'])}
          >
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </FieldLabel>
      </div>

      <section className="flex flex-col gap-2">
        <h3 className={labelClass}>Profile</h3>
        <div className="grid min-w-0 grid-cols-6 gap-1.5">
          {statLabels.map((label, index) => (
            <label key={label} className="flex flex-col gap-1" htmlFor={`fighter-stat-${index}`}>
              <span className="text-[10px] font-bold text-muted">{label}</span>
              <input
                id={`fighter-stat-${index}`}
                className={`${inputClass} px-1 text-center`}
                type="number"
                min={0}
                max={99}
                placeholder="—"
                value={fighter.stats[index] ?? ''}
                onChange={(event) => {
                  const stats = [...fighter.stats];
                  stats[index] =
                    event.target.value === '' ? null : clampNumber(event.target.value, 99);
                  update('stats', stats);
                }}
              />
            </label>
          ))}
        </div>
      </section>

      <section className="grid gap-2">
        <h3 className={labelClass}>Equipment</h3>
        <Items
          label="Equipment"
          browser
          fighterType={presets.find((p) => p.name === fighter.type)?.name}
          options={catalogue.equipment}
          items={fighter.equipment}
          onChange={(items) => update('equipment', items)}
        />
      </section>
      <section className="grid gap-2">
        <h3 className={labelClass}>Skills</h3>
        <Items
          label="Skill"
          skills
          options={catalogue.skills.map((name) => ({ name, cost: 0 }))}
          items={fighter.skills.map((name) => ({ name, cost: 0 }))}
          onChange={(items) =>
            update(
              'skills',
              items.map((i) => i.name)
            )
          }
        />
      </section>
      <FieldLabel htmlFor="fighter-notes">
        <FieldTitle>Notes</FieldTitle>
        <textarea
          id="fighter-notes"
          className={`${inputClass} h-20 resize-y py-2`}
          maxLength={4000}
          value={fighter.notes}
          onChange={(event) => update('notes', event.target.value)}
          placeholder="Campaign notes, injuries, or reminders"
        />
      </FieldLabel>
      {error ? (
        <p role="alert" className="text-sm text-danger-fg">
          {error}
        </p>
      ) : null}
      <div className="flex flex-col-reverse gap-2 border-t border-border-subtle pt-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button type="button" onClick={save} disabled={busy}>
          {busy ? 'Saving…' : 'Save fighter'}
        </Button>
      </div>
    </div>
  );
};

export default FighterEditor;
