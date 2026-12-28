import { RuleText } from './rule-text';
import { Picture } from './photos';
import { Glyph } from './glyph';
import { FighterPhotoEditor } from './fighter-photo-editor';
import React, { useEffect, useMemo, useRef, useState } from 'react';

import { Items } from './items';
import { PresetPicker } from './preset-picker';
import { applyProfile, hasCustomEquipment, presetsFor, type Edition, type Preset } from './presets';
import type { Loadout } from './preset-loadouts';
import { ContextButton } from './context';
import { characteristic, SkillButton } from './fighter-context';
import { Button } from '@/components/ui';
import catalogue from './catalogue.json';
import { fighterCost, itemCost, newId, statLabels, statuses, type Fighter } from './model';
import { defaultEdition } from './gang-model';
import { useShowN23 } from './edition-settings';
import { recruitmentGear, updateGoliathGear } from './goliath-equipment';
import { skillSets } from './skills-2026';
import { goliathFighters, goliathVariant, variantLists, shortName } from './goliath-fighters';
import { guideFor } from './gang-guide-data';
import { guideGear } from './guide-armoury';

import { ProfileNotes } from './fighter-detail';

interface Props {
  profileId: string;
  roster: Fighter[];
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

const isGoliath = (house: string) => house === 'House Goliath';

export const FighterEditor = ({
  profileId,
  roster,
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
      const section = equipment.current;
      if (!section) return;
      section.querySelector<HTMLElement>('input, select')?.focus({ preventScroll: true });
      section.scrollIntoView({ block: 'start' });
      // The browser can also scroll the outer dialog, hiding its title and Close button.
      section.closest('dialog')?.scrollTo({ top: 0 });
    });
    return () => cancelAnimationFrame(frame);
  }, [equip]);
  const [fighter, setFighter] = useState<Fighter>(() => initial ?? blankFighter());
  const [processingPhoto, setProcessingPhoto] = useState(false);
  const [error, setError] = useState('');
  const [choosing, setChoosing] = useState(!initial);
  const [confirmSwitch, setConfirmSwitch] = useState(false);
  const [includeLoadouts, setIncludeLoadouts] = useState(true);
  const [loadout, setLoadout] = useState<Loadout>();
  const legacyHouse = catalogue.houses.includes(house);
  // Fighters saved before the edition field was introduced use the 2023 rules.
  const showN23 = useShowN23();
  const allowClassic = showN23 || (!!initial && initial.edition !== '2026');
  const [pickerEdition, setEdition] = useState<Edition>(
    initial ? initial.edition ?? '2023' : defaultEdition
  );
  const edition = allowClassic ? pickerEdition : defaultEdition;
  const list = goliathVariant(variant);
  const modern = useMemo(() => {
    const available = presetsFor(house, '2026', variant);
    // A gang may have changed variant since this fighter was recruited.
    if (isGoliath(house) && initial?.edition === '2026') {
      const existing = goliathFighters.find((p) => p.name === initial.type);
      if (existing && !available.includes(existing)) return [...available, existing];
    }
    return available;
  }, [house, variant, initial?.type, initial?.edition]);
  const classic = allowClassic ? presetsFor(house, '2023') : [];
  const selectedPreset = (fighter.edition === '2026' ? modern : classic).find(
    (preset) => preset.name === fighter.type
  );
  const selectedGoliath = isGoliath(house) && fighter.edition === '2026' && selectedPreset;
  const guide = fighter.edition === '2026' ? guideFor(house) : undefined;
  const guided = !!guide && !!selectedPreset;
  const [showMarket, setShowMarket] = useState(!variant && legacyHouse);
  const total = fighterCost(fighter);

  const previous = selectedPreset && { ...selectedPreset, loadout };
  const preserveEquipment = hasCustomEquipment(fighter.equipment, previous);
  const choosePreset = (preset?: Preset, nextEdition = edition, suggestion?: Loadout) => {
    setFighter((current) =>
      preset
        ? applyProfile(current, { ...preset, loadout: suggestion }, nextEdition, previous)
        : {
            ...current,
            type: '',
            equipment: preserveEquipment ? current.equipment : [],
            edition: nextEdition,
            save: nextEdition === '2026' ? current.save : undefined
          }
    );
    setLoadout(suggestion);
    setEdition(nextEdition);
    setError('');
    setChoosing(false);
  };

  if (choosing)
    return (
      <PresetPicker
        profileId={profileId}
        roster={roster}
        house={house}
        variant={variant}
        edition={edition}
        onEdition={showN23 ? setEdition : undefined}
        includeLoadouts={includeLoadouts}
        onIncludeLoadouts={setIncludeLoadouts}
        preserveEquipment={preserveEquipment}
        onPick={(preset, suggestion) => choosePreset(preset, edition, suggestion)}
      />
    );

  const update = <K extends keyof Fighter>(key: K, value: Fighter[K]) =>
    setFighter((current) => ({ ...current, [key]: value }));

  const changeType = (value: string) => {
    const n26 = modern.find((candidate) => candidate.name === value);
    if (n26) choosePreset(n26, '2026');
    else
      choosePreset(
        classic.find((candidate) => candidate.name === value),
        value ? '2023' : edition
      );
  };

  const statFields = (labels: string[]) => (
    <div className="grid min-w-0 grid-cols-4 gap-1.5">
      {labels.map((label) => {
        const index = statLabels.indexOf(label);
        return (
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
        );
      })}
    </div>
  );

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
      {!initial &&
        (confirmSwitch ? (
          <div className="grid gap-2 rounded-sm border border-warning-border bg-warning-surface p-3 text-sm">
            <p>
              Changing the preset replaces the profile and its unedited starting skills.
              {preserveEquipment
                ? ' Your edited equipment stays as it is.'
                : ' The new preset replaces the starting equipment and suggested loadout.'}{' '}
              Your name, notes and custom skills stay intact.
            </p>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setChoosing(true);
                  setConfirmSwitch(false);
                }}
              >
                Continue to presets
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setConfirmSwitch(false)}
              >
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
        ))}
      <div className="flex items-center justify-between gap-3">
        <Picture name={fighter.type} house={house} size="portrait" customPhoto={fighter.photo} />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
            <Glyph kind="gang" name={house} className="mr-1 size-3" />
            {house} · {fighter.edition === '2026' ? 'N26' : '2023'}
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
          <span className={labelClass}>
            <Glyph kind="cost" name="Credits" className="mr-1 size-3" /> Fighter cost
          </span>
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
            autoFocus={!initial}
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
            value={selectedPreset?.name ?? ''}
            onChange={(event) => changeType(event.target.value)}
          >
            <option value="">Custom fighter…</option>
            {modern.length > 0 && (
              <optgroup label={'N26 · ' + (list ?? house)}>
                {modern.map((preset) => (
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
            {classic.length > 0 && (
              <optgroup label="2023 fighter types">
                {classic.map((preset) => (
                  <option key={`2023-${preset.house}-${preset.name}`} value={preset.name}>
                    {preset.name}
                    {preset.hired ? ' · hired gun' : ''}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </FieldLabel>
        {!selectedPreset && (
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

      {selectedPreset && (
        <ProfileNotes preset={selectedPreset} edition={fighter.edition ?? '2023'} />
      )}

      <section className="flex flex-col gap-2">
        <h3 className={labelClass}>Profile</h3>
        <div className="grid min-w-0 gap-2 sm:grid-cols-2">
          <div>
            <p className="text-xs text-muted">Movement &amp; defence</p>
            {statFields(['M', 'I', 'T', 'W'])}
          </div>
          <div>
            <p className="text-xs text-muted">Attacks</p>
            {statFields(['A', 'WS', 'BS', 'S'])}
          </div>
        </div>
        <details>
          <summary className="focus-ring-primary cursor-pointer py-2 text-xs font-semibold text-accent">
            Mental stats
          </summary>
          {statFields(['Ld', 'Cl', 'Wil', 'Int'])}
        </details>
      </section>

      <section ref={equipment} className="grid min-w-0 scroll-mt-2 gap-2">
        <h3 className={labelClass}>Equipment</h3>
        {guided && (
          <>
            <p className="text-xs text-muted">
              {selectedPreset?.guidance && <RuleText text={selectedPreset.guidance} edition="2026" />} Check specialist restrictions and record campaign upgrades
              manually. Add pets as separate fighters.
            </p>
            <button
              type="button"
              className="focus-ring-primary min-h-11 text-left text-sm font-bold text-accent underline"
              onClick={() => setShowMarket((current) => !current)}
            >
              {showMarket ? 'Use N26 recruitment prices' : 'Browse all equipment and Trading Post'}
            </button>
          </>
        )}
        {selectedGoliath && (
          <p className="text-xs text-muted">
            N26 · {list ?? house} recruitment prices.{' '}
            {fighter.type === 'Sumpkroc'
              ? 'Sumpkrocs carry only their jaws.'
              : 'Recruit Sumpkrocs as separate fighters.'}
          </p>
        )}
        <Items
          key={fighter.type + String(showMarket)}
          label="Equipment"
          edition={fighter.edition ?? '2023'}
          house={house}
          browser={!selectedGoliath && (!guided || showMarket)}
          fighterType={selectedPreset?.name}
          fighter={fighter}
          options={
            selectedGoliath
              ? recruitmentGear(fighter.type, list, fighter.equipment)
              : guided
                ? guideGear(guide, variant, fighter.type)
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
          options={(fighter.edition !== '2026'
            ? catalogue.skills
            : selectedPreset?.primary?.length
              ? selectedPreset.primary.flatMap((set) => Object.keys(skillSets[set] ?? {}))
              : [...new Set(Object.values(skillSets).flatMap(Object.keys))]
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
