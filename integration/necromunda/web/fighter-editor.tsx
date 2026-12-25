import { Picture } from './photos';
import { FighterPhotoEditor } from './fighter-photo-editor';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import { Items } from './items';
import { PresetPicker } from './preset-picker';
import { presetsFor, type Edition, type Preset as RecruitmentPreset } from './presets';
import { ContextButton } from './context';
import { characteristic, SkillButton } from './fighter-context';
import { Button } from '@/components/ui';
import catalogue from './catalogue.json';
import { fighterCost, itemCost, newId, statLabels, statuses, type Fighter } from './model';
import { recruitmentGear, updateGoliathGear } from './goliath-equipment';
import { skillSets } from './skills-2026';
import {
  goliathFighters,
  fighterRules,
  goliathFor,
  goliathVariant,
  variantLists,
  shortName,
  type GoliathFighter
} from './goliath-fighters';

type CatalogueFighter = (typeof catalogue.fighters)[number];
type Equipment = Fighter['equipment'][number];

interface Props {
  house: string;
  variant?: string;
  initial?: Fighter;
  equip?: boolean;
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

type Preset = CatalogueFighter | GoliathFighter;
const isGoliath = (house: string) => house === 'House Goliath';

export const FighterEditor = ({
  house,
  variant,
  initial,
  equip,
  onSave,
  onCancel,
  busy
}: Props) => {
  const equipment = useRef<HTMLElement>(null);
  useEffect(() => {
    if (!equip) return;
    const frame = requestAnimationFrame(() => {
      equipment.current
        ?.querySelector<HTMLElement>('input, select')
        ?.focus({ preventScroll: true });
      equipment.current?.scrollIntoView({ block: 'start' });
    });
    return () => cancelAnimationFrame(frame);
  }, [equip]);
  const [fighter, setFighter] = useState<Fighter>(() => initial ?? blankFighter());
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [choosing, setChoosing] = useState(!initial);
  const [confirmSwitch, setConfirmSwitch] = useState(false);
  const [edition, setEdition] = useState<Edition>(initial?.edition ?? '2023');
  const list = goliathVariant(variant);
  const goliaths = useMemo(() => {
    if (!isGoliath(house)) return [];
    const available = goliathFor(list);
    // A gang may have changed variant since this fighter was recruited.
    const existing = goliathFighters.find((p) => p.name === initial?.type);
    return existing && !available.includes(existing) ? [...available, existing] : available;
  }, [house, list, initial?.type]);
  const classic = optionsForHouse(house);
  const presets: Preset[] = [...goliaths, ...classic];
  const total = fighterCost(fighter);

  const choosePreset = (preset?: RecruitmentPreset) => {
    setFighter((current) => {
      if (!preset)
        return {
          ...current,
          edition: undefined,
          type: '',
          role: '',
          cost: 0,
          stats: emptyStats(),
          equipment: [],
          skills: [],
          save: undefined
        };
      const previous = [
        ...presetsFor(house, '2023', variant),
        ...presetsFor(house, '2026', variant)
      ].find(
        (candidate) => candidate.name === current.type
      );
      const oldGear = previous ? copyEquipment(previous.equipment) : [];
      const oldSkills = previous?.skills ?? [];
      const keepGear =
        !current.equipment.length || JSON.stringify(current.equipment) === JSON.stringify(oldGear);
      const keepSkills =
        !current.skills.length || JSON.stringify(current.skills) === JSON.stringify(oldSkills);
      return {
        ...current,
        type: preset.name,
        role: preset.role,
        cost: preset.cost,
        xp: preset.xp ?? 0,
        stats: [...preset.stats],
        edition,
        save: edition === '2026' ? preset.save : undefined,
        equipment: keepGear ? copyEquipment(preset.equipment) : current.equipment,
        skills: keepSkills ? [...preset.skills] : current.skills
      };
    });
    setError('');
    setChoosing(false);
  };

  if (choosing)
    return (
      <PresetPicker
        house={house}
        variant={variant}
        edition={edition}
        onEdition={setEdition}
        onPick={choosePreset}
      />
    );

  const update = <K extends keyof Fighter>(key: K, value: Fighter[K]) =>
    setFighter((current) => ({ ...current, [key]: value }));

  const applyPreset = (value: string) => {
    if (!value)
      return setFighter((current) => ({
        ...current,
        type: '',
        edition: undefined,
        save: undefined
      }));
    const preset = presets.find((candidate) => candidate.name === value);
    if (!preset) return;
    setFighter((current) => {
      // Look up the old profile in both editions as well as the current house
      // list. This lets an editor move between lists without losing deliberate
      // kit or skills, while still replacing untouched defaults.
      const previous = [
        ...presets,
        ...presetsFor(house, '2023', variant),
        ...presetsFor(house, '2026', variant)
      ].find((candidate) => candidate.name === current.type);
      const n26 = 'save' in preset;
      // Replace untouched starting kit and skills on any preset switch. In
      // particular, never let an N26 default leak into a 2023 recruit.
      const replaceGear =
        !current.equipment.length ||
        (previous &&
          JSON.stringify(current.equipment) === JSON.stringify(copyEquipment(previous.equipment)));
      const replaceSkills =
        !current.skills.length ||
        (previous && JSON.stringify(current.skills) === JSON.stringify(previous.skills));
      return {
        ...current,
        type: preset.name,
        role: preset.role,
        cost: preset.cost,
        stats: [...preset.stats],
        edition: n26 ? '2026' : undefined,
        save: n26 ? preset.save : undefined,
        xp: n26 ? preset.xp : current.edition === '2026' ? 0 : current.xp,
        equipment: replaceGear ? copyEquipment(preset.equipment) : current.equipment,
        skills: replaceSkills ? [...preset.skills] : current.skills
      };
    });
  };

  const selectedPreset = presets.find((preset) => preset.name === fighter.type);
  const selectedGoliath =
    selectedPreset && 'guidance' in selectedPreset ? selectedPreset : undefined;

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
      {!initial && (
        confirmSwitch ? (
          <div className="grid gap-2 rounded-sm border border-warning-border bg-warning-surface p-3 text-sm">
            <p>Changing the preset replaces profile defaults. Your custom equipment, skills, notes and identity stay intact.</p>
            <div className="flex gap-2">
              <Button type="button" size="sm" onClick={() => { setChoosing(true); setConfirmSwitch(false); }}>
                Continue to presets
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmSwitch(false)}>
                Keep editing
              </Button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="focus-ring-primary w-fit text-sm font-bold text-accent underline"
            onClick={() => setConfirmSwitch(true)}
            disabled={busy}
          >
            Change fighter preset
          </button>
        )
      )}
      <div className="flex items-center justify-between gap-3">
        <Picture name={fighter.type} house={house} size="portrait" customPhoto={fighter.photo} />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
            {house} ·{' '}
            {fighter.edition === '2026'
              ? 'N26'
              : isGoliath(house) && !fighter.type
                ? 'N26 and 2023'
                : '2023'}{' '}
            presets
          </p>
        </div>
        <ContextButton
          className="grid shrink-0 text-right"
          info={{
            title: 'Fighter cost',
            subject: fighter.name,
            value: total + ' cr',
            details:
              fighter.cost +
              ' cr base cost + ' +
              itemCost(fighter.equipment) +
              ' cr equipped gear. Saving this fighter updates the roster cost.'
          }}
        >
          <span className={labelClass}>Fighter cost</span>
          <span className="text-xl font-bold tabular-nums text-foreground">{total} cr</span>
        </ContextButton>
      </div>

      <FighterPhotoEditor
        fighter={fighter}
        setWorking={setProcessingPhoto}
        onChange={(photo) => update('photo', photo)}
      />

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
            {isGoliath(house) && (
              <optgroup label={'N26 · ' + (list ?? 'House Goliath')}>
                {goliaths.map((preset) => (
                  <option key={`2026-${preset.name}`} value={preset.name}>
                    {preset.name}
                    {preset.variant ? ' · ' + preset.variant : ''}
                    {list &&
                      variantLists[list][shortName(preset.name)] &&
                      ' · ' + variantLists[list][shortName(preset.name)]}
                  </option>
                ))}
              </optgroup>
            )}
            <optgroup label="2023 fighter types">
              {classic.map((preset) => (
                <option key={`2023-${preset.house}-${preset.name}`} value={preset.name}>
                  {preset.name}
                  {preset.hired ? ' · hired gun' : ''}
                </option>
              ))}
            </optgroup>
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
        {fighter.edition === '2026' && (
          <FieldLabel htmlFor="fighter-save">
            <FieldTitle>Armour save</FieldTitle>
            <input
              id="fighter-save"
              className={inputClass}
              type="number"
              min={0}
              max={99}
              value={fighter.save ?? ''}
              onChange={(event) =>
                update(
                  'save',
                  event.target.value === '' ? undefined : clampNumber(event.target.value, 99)
                )
              }
            />
          </FieldLabel>
        )}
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

      {selectedGoliath && fighter.edition === '2026' && (
        <div className="rounded-sm border border-border-subtle bg-surface-raised px-3 py-2 text-xs text-muted">
          <p>{selectedGoliath.guidance}</p>
          {selectedGoliath.rules.length > 0 && (
            <p className="mt-1 flex flex-wrap items-center gap-1">
              Rules ·{' '}
              {selectedGoliath.rules.map((name) => (
                <ContextButton
                  key={name}
                  className="min-h-7 font-semibold text-accent underline decoration-dotted underline-offset-2"
                  info={{ title: name, subject: selectedGoliath.name, details: fighterRules[name] }}
                >
                  {name}
                </ContextButton>
              ))}
            </p>
          )}
          {selectedGoliath.skills.length > 0 && (
            <p className="mt-1 flex flex-wrap items-center gap-1">
              Starting skills ·{' '}
              {selectedGoliath.skills.map((name) => (
                <SkillButton key={name} name={name} edition="2026" />
              ))}
            </p>
          )}
          {selectedGoliath.freeSkill && (
            <p className="mt-1">
              You may choose one additional skill from{' '}
              {selectedGoliath.primary.map((name) => (
                <SkillButton key={name} name={name} edition="2026" />
              ))}
            </p>
          )}
          <a
            className="mt-1 inline-block underline"
            href="/necromunda/reference?guide=goliath"
            target="_blank"
            rel="noreferrer"
          >
            Goliath reference guide
          </a>
        </div>
      )}

      <section className="flex flex-col gap-2">
        <h3 className={labelClass}>Profile</h3>
        <div className="grid min-w-0 grid-cols-6 gap-1.5">
          {statLabels.map((label, index) => (
            <div key={label} className="flex flex-col gap-1">
              <ContextButton
                info={characteristic(label, fighter)}
                label={'About ' + label}
                className="min-h-6 text-[11px] font-bold text-muted underline decoration-dotted underline-offset-2"
              >
                {label}
              </ContextButton>
              <input
                id={`fighter-stat-${index}`}
                aria-label={label}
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
            </div>
          ))}
        </div>
      </section>

      <section ref={equipment} className="grid min-w-0 scroll-mt-2 gap-2">
        <h3 className={labelClass}>Equipment</h3>
        {selectedGoliath && (
          <p className="text-xs text-muted">
            N26 · {list ?? house} recruitment prices.{' '}
            {fighter.type === 'Sumpkroc'
              ? 'Sumpkrocs carry only their jaws.'
              : 'Recruit Sumpkrocs as separate fighters.'}
          </p>
        )}
        <Items
          key={fighter.type}
          label="Equipment"
          edition={fighter.edition}
          house={house}
          browser={!selectedGoliath}
          fighterType={selectedPreset?.name}
          options={
            selectedGoliath
              ? recruitmentGear(fighter.type, list, fighter.equipment)
              : catalogue.equipment
          }
          items={fighter.equipment}
          onChange={(items) =>
            update('equipment', selectedGoliath ? updateGoliathGear(fighter.type, items) : items)
          }
        />
      </section>
      <section className="grid gap-2">
        <h3 className={labelClass}>Skills</h3>
        {selectedGoliath && list === 'Unborn' && fighter.type !== 'Sumpkroc' && (
          <p className="text-xs text-muted">
            Outsiders · Choose an extra secondary skill set and record it in Notes.
          </p>
        )}
        <Items
          key={fighter.type}
          label="Skill"
          edition={fighter.edition}
          skills
          options={(selectedGoliath
            ? selectedGoliath.primary.flatMap((set) => Object.keys(skillSets[set] ?? {}))
            : catalogue.skills
          ).map((name) => ({ name, cost: 0 }))}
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
        <Button type="button" variant="ghost" onClick={onCancel} disabled={busy || processingPhoto}>
          Cancel
        </Button>
        <Button type="button" onClick={save} disabled={busy || processingPhoto}>
          {busy ? 'Saving…' : 'Save fighter'}
        </Button>
      </div>
    </div>
  );
};

export default FighterEditor;
