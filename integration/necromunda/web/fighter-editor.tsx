import { recruitmentGear, updateGoliathGear } from './goliath-equipment';
import { goliathFighters, goliathVariant } from './goliath-fighters';
import { currency, isMob } from './gork';
import { startingChoices, promotion, promote, eligibleOwners } from './gork-recruit';
import { gorkGear } from './gork-gear';
import { skillSets } from './skills-2026';
import { Dice5, ArrowLeft } from 'lucide-react';
import { PresetPicker } from './preset-picker';
import { presetsFor, randomName, type Edition, type Preset } from './presets';
import { FighterDetail } from './fighter-detail';
import { Glyph } from './glyph';
import { Profile } from './reference';
import { FighterPhotoEditor, Picture } from './photos';
import React, { useState } from 'react';

import { Items } from './items';
import { Button } from '@/components/ui';
import catalogue from './catalogue.json';
import { fighterCost, newId, statLabels, statuses, type Fighter } from './model';
import { guideFor } from './gang-guide-data';
import { guideGear } from './guide-armoury';
import { defaultEdition } from './gang-model';

type Equipment = Fighter['equipment'][number];

interface Props {
  house: string;
  variant?: string;
  roster?: Fighter[];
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
  <span className={`${labelClass} flex items-center gap-1`}>{children}</span>
);

const copyEquipment = (equipment: string[]): Equipment[] =>
  equipment.map((name) => ({ name, cost: 0 }));

export const FighterEditor = ({
  house,
  variant,
  roster = [],
  initial,
  onSave,
  onCancel,
  busy
}: Props) => {
  const mob = isMob(house);
  const [starting, chooseSkill] = useState('');
  const [fighter, setFighter] = useState<Fighter>(() => initial ?? blankFighter());
  const [error, setError] = useState('');
  const edition = mob ? defaultEdition : (fighter.edition ?? (initial ? '2023' : defaultEdition));
  const [presetEdition, setPresetEdition] = useState<Edition>(edition);
  const [choosing, setChoosing] = useState(!initial);
  const [pendingPreset, setPendingPreset] = useState<Preset>();
  const [processing, setProcessing] = useState(false);
  const [preset, setPreset] = useState<Preset | undefined>(() => {
    const profiles =
      house === 'House Goliath' && edition === '2026'
        ? goliathFighters
        : presetsFor(house, edition, variant);
    return profiles.find((p) => p.name === initial?.type);
  });
  const choices = mob && !initial ? startingChoices(preset) : [];
  const goliath = edition === '2026' && house === 'House Goliath' && !!preset;
  const guide = edition === '2026' ? guideFor(house) : undefined;
  const guided = !!guide && !!preset;
  const target = initial && promotion(house, fighter);
  const promotionCard =
    target && presetsFor(house, edition, variant).find((p) => p.name === target);
  const kan = mob && preset?.name === 'Killa Kan';
  const owners = mob && preset?.role.includes('Beast') ? eligibleOwners(house, roster) : undefined;
  const owner = owners?.find((candidate) => candidate.id === fighter.ownerId);
  const availableSkills =
    mob && preset
      ? [...(preset.primary ?? []), ...(preset.secondary ?? [])].flatMap((set) =>
          Object.keys(skillSets[set] ?? {})
        )
      : edition === '2026'
        ? Object.entries(skillSets)
            .filter(
              ([set]) =>
                ['Agility', 'Brawn', 'Combat', 'Cunning', 'Savant', 'Shooting'].includes(set) ||
                preset?.primary?.includes(set)
            )
            .sort(
              ([a], [b]) =>
                Number(!!preset?.primary?.includes(b)) - Number(!!preset?.primary?.includes(a))
            )
            .flatMap(([, skills]) => Object.keys(skills))
        : catalogue.skills;
  const total = fighterCost(fighter);

  const draftHasChanges = () => {
    if (fighter.name.trim() || fighter.photo || starting) return true;
    if (!preset) {
      return Boolean(
        fighter.type.trim() ||
          fighter.role.trim() ||
          fighter.cost ||
          fighter.xp ||
          fighter.save ||
          fighter.stats.some((value) => value !== null) ||
          fighter.equipment.length ||
          fighter.skills.length
      );
    }
    const expectedEquipment =
      preset.name === 'Killa Kan' ? ['Big Shoota', 'Powerklaw'] : preset.equipment;
    return (
      fighter.type !== preset.name ||
      fighter.role !== preset.role ||
      fighter.cost !== preset.cost ||
      fighter.xp !== (preset.xp ?? 0) ||
      fighter.save !== preset.save ||
      JSON.stringify(fighter.stats) !== JSON.stringify(preset.stats) ||
      JSON.stringify(fighter.equipment.map((item) => item.name)) !==
        JSON.stringify(expectedEquipment) ||
      JSON.stringify(fighter.skills) !== JSON.stringify(preset.skills)
    );
  };

  const applyPreset = (next?: Preset) => {
    chooseSkill('');
    setFighter({
      ...blankFighter(),
      edition: presetEdition,
      name: fighter.name,
      photo: fighter.photo,
      ...(next && {
        type: next.name,
        role: next.role,
        cost: next.cost,
        xp: next.xp ?? 0,
        stats: [...next.stats],
        save: next.save,
        equipment: copyEquipment(
          next.name === 'Killa Kan' ? ['Big Shoota', 'Powerklaw'] : next.equipment
        ),
        skills: [...next.skills]
      })
    });
    setPreset(next);
    setPendingPreset(undefined);
    setError('');
    setChoosing(false);
  };

  const update = <K extends keyof Fighter>(key: K, value: Fighter[K]) =>
    setFighter((current) => ({ ...current, [key]: value }));

  if (choosing)
    return (
      <PresetPicker
        variant={variant}
        house={house}
        edition={presetEdition}
        onEdition={setPresetEdition}
        onPick={(next?: Preset) => {
          if (next && (next.name !== preset?.name || presetEdition !== edition) && draftHasChanges()) {
            setPendingPreset(next);
            setChoosing(false);
            return;
          }
          applyPreset(next);
        }}
      />
    );

  const save = () => {
    const name = fighter.name.trim();
    if (!name) return setError('Give this fighter a name.');
    if (name.length > 100) return setError('Fighter names are limited to 100 characters.');
    if (!fighter.type.trim()) return setError('Choose a fighter type or enter a custom type.');
    if (fighter.notes.length > 4000) return setError('Notes are limited to 4,000 characters.');
    setError('');
    if (choices.length && !starting) return setError('Choose a free starting skill before saving.');
    onSave({
      ...fighter,
      skills: starting ? [...new Set([...fighter.skills, starting])] : fighter.skills,
      edition,
      name,
      type: fighter.type.trim(),
      role: fighter.role.trim()
    });
  };

  return (
    <div className="flex min-w-0 flex-col gap-4" data-testid="fighter-editor">
      {pendingPreset && (
        <section
          className="grid gap-3 rounded-sm border border-border-accent bg-surface-accent p-3"
          role="alertdialog"
          aria-labelledby="replace-fighter-title"
          aria-describedby="replace-fighter-description"
        >
          <div>
            <h2 id="replace-fighter-title" className="font-bold text-foreground">
              Replace this fighter preset?
            </h2>
            <p id="replace-fighter-description" className="mt-1 text-sm text-muted">
              Your unsaved edits stay intact until you confirm this change.
            </p>
          </div>
          <div className="grid gap-3 rounded-sm border border-border-subtle bg-surface-card p-3 sm:grid-cols-[1fr_auto] sm:items-center">
            <div>
              <p className="type-label">New preset preview</p>
              <p className="font-bold text-foreground">
                <Glyph kind="fighter" name={pendingPreset.name} role={pendingPreset.role} />{' '}
                {pendingPreset.name} · {pendingPreset.role}
              </p>
              <p className="text-sm text-muted">
                <Glyph kind="cost" name={currency(house)} /> {pendingPreset.cost} {currency(house)} ·{' '}
                <Glyph kind="equipment" name="Starting gear" />{' '}
                {pendingPreset.equipment.length || 'No'} starting gear
              </p>
              <Profile
                stats={pendingPreset.stats}
                edition={presetEdition}
                save={pendingPreset.save}
              />
            </div>
            <div className="flex flex-col gap-2 sm:min-w-44">
              <Button type="button" onClick={() => applyPreset(pendingPreset)}>
                Replace with {pendingPreset.name}
              </Button>
              <Button type="button" variant="ghost" onClick={() => setPendingPreset(undefined)}>
                Keep editing
              </Button>
            </div>
          </div>
        </section>
      )}
      {!initial && (
        <button
          type="button"
          disabled={busy || processing}
          className="focus-ring-primary flex w-fit items-center gap-1 text-sm font-bold text-accent"
          onClick={() => setChoosing(true)}
        >
          <ArrowLeft size={16} /> Back to presets
        </button>
      )}
      <div className="flex items-center justify-between gap-3">
        <Picture
          name={fighter.type || 'Custom fighter'}
          customPhoto={fighter.photo}
          house={house}
          size="portrait"
        />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-accent">
            <Glyph kind="gang" name={house} className="mr-1 size-4" />
            {house} · {edition}
          </p>
        </div>
        <div className="shrink-0 text-right">
          <p className={labelClass}>Fighter cost</p>
          <p className="text-xl font-bold tabular-nums text-foreground">
            <Glyph kind="cost" name={currency(house)} className="mr-1 size-4" />
            {total} {currency(house)}
          </p>
        </div>
      </div>

      <div className="grid min-w-0 grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className={labelClass} htmlFor="fighter-name">
            Fighter name
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="fighter-name"
              autoFocus
              className={inputClass}
              maxLength={100}
              value={fighter.name}
              onChange={(event) => update('name', event.target.value)}
            />
            <Button
              type="button"
              variant="secondary"
              aria-label="Randomize name"
              title="Randomize name"
              onClick={() => update('name', randomName(fighter.name))}
            >
              <Dice5 size={19} />
            </Button>
          </div>
        </div>
        <div className="col-span-2">
          <FighterPhotoEditor
            fighter={fighter}
            setWorking={setProcessing}
            onChange={(value) => update('photo', value)}
          />
        </div>
        <FieldLabel htmlFor="fighter-type">
          <FieldTitle>Fighter type</FieldTitle>
          <input
            id="fighter-type"
            className={inputClass}
            maxLength={100}
            value={fighter.type}
            onChange={(event) => update('type', event.target.value)}
            placeholder="e.g. Hive Scum"
          />
        </FieldLabel>
        <FieldLabel htmlFor="fighter-role">
          <FieldTitle>
            <Glyph kind="fighter" name={fighter.type} role={fighter.role} />
            Role
          </FieldTitle>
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
          <FieldTitle>
            <Glyph kind="cost" name={currency(house)} />
            Base cost
          </FieldTitle>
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
          <FieldTitle>{mob ? 'Skars' : 'Experience'}</FieldTitle>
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
          <FieldTitle>
            <Glyph kind="status" name={fighter.status} />
            Status
          </FieldTitle>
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
        {edition === '2026' && (
          <FieldLabel htmlFor="fighter-save">
            <FieldTitle>
              <Glyph kind="stat" name="Sv" />
              Armour save (Sv)
            </FieldTitle>
            <input
              id="fighter-save"
              type="number"
              min={0}
              max={99}
              className={inputClass}
              value={fighter.save ?? ''}
              onChange={(e) =>
                update('save', e.target.value ? clampNumber(e.target.value, 99) : undefined)
              }
            />
          </FieldLabel>
        )}
      </div>

      {owners && (
        <label className="grid gap-1 text-sm font-bold">
          <span className="flex items-center gap-1">
            <Glyph kind="fighter" name={owner?.type ?? ''} role={owner?.role} />
            Squig owner
          </span>
          <select
            className="input-base"
            value={fighter.ownerId ?? ''}
            onChange={(e) => update('ownerId', e.target.value || undefined)}
          >
            <option value="">Unassigned</option>
            {owners.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name} · {o.type}
              </option>
            ))}
          </select>
        </label>
      )}
      {promotionCard && (
        <label className="grid gap-1 rounded-sm bg-surface-accent p-3 text-sm font-bold">
          <span className="flex items-center gap-1">
            <Glyph kind="fighter" name={promotionCard.name} role={promotionCard.role} />
            <span>Promote to {promotionCard.name} · +15 Teef</span>
          </span>
          <select
            className="input-base"
            value=""
            onChange={(e) => {
              if (!e.target.value) return;
              setFighter(promote(fighter, promotionCard, e.target.value));
              setPreset(promotionCard);
            }}
          >
            <option value="">Choose a specialisation…</option>
            {startingChoices(promotionCard).map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
          <span className="text-xs font-normal">
            Keep the current stats, Skars and equipment. Save fighter to confirm.
          </span>
        </label>
      )}
      <section className="flex flex-col gap-2">
        <h3 className={labelClass}>Profile</h3>
        <div className="grid min-w-0 grid-cols-6 gap-1.5">
          {statLabels.map((label, index) => (
            <label key={label} className="flex flex-col gap-1" htmlFor={`fighter-stat-${index}`}>
              <span className="flex items-center gap-0.5 text-[10px] font-bold text-muted">
                <Glyph kind="stat" name={label} className="size-3 shrink-0" />
                {label}
              </span>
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
        {!mob && !goliath && !guided && edition === '2026' && (
          <p className="text-xs text-muted">
            Add custom equipment using prices from the N26 Trading Post.
          </p>
        )}
        {guided && <p className="text-xs text-muted">N26 · Check specialist restrictions and record campaign upgrades manually. Add pets as separate fighters.</p>}
        {goliath && (
          <p className="text-xs text-muted">
            N26 · {goliathVariant(variant) ?? house} recruitment prices. Recruit Sumpkrocs as
            separate fighters.
          </p>
        )}
        {(mob || goliath || guided) && preset?.guidance && (
          <p className="text-sm text-muted">{preset.guidance}</p>
        )}
        {kan ? (
          <div className="grid gap-2">
            {[
              [
                { name: 'Big Shoota', cost: 0 },
                { name: 'Burna', cost: 20 },
                { name: 'Rokkit Launcha', cost: 25 }
              ],
              [
                { name: 'Powerklaw', cost: 0 },
                { name: 'Killsaw', cost: 0 }
              ]
            ].map((options, i) => (
              <label key={i} className="grid gap-1 text-sm">
                <span className="flex items-center gap-1">
                  <Glyph
                    kind="weapon"
                    name={fighter.equipment[i]?.name ?? ''}
                    category={i ? 'melee' : 'ranged'}
                  />
                  Built-in {i ? 'melee' : 'ranged'} weapon
                </span>
                <select
                  className="input-base"
                  value={fighter.equipment[i]?.name}
                  onChange={(e) => {
                    const equipment = [...fighter.equipment];
                    equipment[i] = options.find((o) => o.name === e.target.value)!;
                    update('equipment', equipment);
                  }}
                >
                  {options.map((o) => (
                    <option value={o.name} key={o.name}>
                      {o.name} · {o.cost ? '+' + o.cost + ' Teef' : 'included'}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        ) : (
          <Items
            edition={edition}
            url={preset?.url}
            house={house}
            label="Equipment"
            options={
              mob
                ? gorkGear(house, preset?.name ?? fighter.type)
                : goliath
                  ? recruitmentGear(fighter.type, goliathVariant(variant), fighter.equipment)
                  : guided
                    ? guideGear(guide, variant, fighter.type)
                    : edition === '2023'
                      ? catalogue.equipment
                      : []
            }
            items={fighter.equipment}
            onChange={(items) =>
              update('equipment', goliath ? updateGoliathGear(fighter.type, items) : items)
            }
          />
        )}
      </section>
      <section className="grid gap-2">
        <h3 className={labelClass}>Skills &amp; rules</h3>
        {choices.length > 0 && (
          <label className="grid gap-1 text-sm font-bold">
            <span className="flex items-center gap-1">
              <Glyph kind="skill" name={starting} />
              Free starting skill
            </span>
            <select
              className="input-base"
              value={starting}
              onChange={(e) => chooseSkill(e.target.value)}
            >
              <option value="">Choose one…</option>
              {choices.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
        )}
        {!mob && preset?.freeSkill && (
          <p className="text-sm text-muted">
            Choose a starting skill. Use Custom skill for one outside the list.
          </p>
        )}
        {preset?.primary?.length ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            Primary skill sets{' '}
            {preset.primary.map((set) => (
              <FighterDetail key={set} name={set} kind="skill" edition={edition} />
            ))}
          </div>
        ) : null}
        {preset?.secondary?.length ? (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            Secondary skill sets{' '}
            {preset.secondary.map((set) => (
              <FighterDetail key={set} name={set} kind="skill" edition={edition} />
            ))}
          </div>
        ) : null}
        {preset?.rules?.map((name) => (
          <FighterDetail key={name} name={name} url={preset.url} edition={edition} />
        ))}
        {preset?.url && (
          <a
            className="text-sm text-accent underline"
            href={preset.url}
            target="_blank"
            rel="noreferrer"
          >
            View fighter rules ↗
          </a>
        )}
        <Items
          edition={edition}
          url={preset?.url}
          label="Skill"
          kind="skill"
          options={availableSkills.filter((s) => s !== starting).map((name) => ({ name, cost: 0 }))}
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
        <Button type="button" onClick={save} disabled={busy || processing}>
          {busy ? 'Saving…' : 'Save fighter'}
        </Button>
      </div>
    </div>
  );
};

export default FighterEditor;
