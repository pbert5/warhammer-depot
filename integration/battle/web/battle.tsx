import { useEffect, useMemo, useRef, useState } from 'react';
import { RotateCcw, Skull } from 'lucide-react';
import type { depot } from '@depot/core';
import { Button } from '@/components/ui';
import { useConfiguration } from '@/configuration/Provider';
import { ModelGlyph, ModelPortrait } from '@/unit-art/model-glyph';
import { UnitViewSwitch } from '@/unit-art/unit-view';
import { WeaponIcon } from '@/weapon-icons/weapon-icon';
import { battleLoadout, modelRole, modelWounds, type BattleUnit } from './attacks';
import { WeaponKey } from './attack-summary';
import { useQuickNav } from './quick-nav';
import { DamageHistory, readHistory, recordDamage, type DamageEntry } from './damage-history';
import './battle.css';

export type { BattleUnit } from './attacks';

type LossState = { history?: DamageEntry[]; dead: string[]; wounds: Record<string, number> };
type Losses = Record<string, LossState>;

function readLosses(storageKey: string): Losses {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return Object.fromEntries(Object.entries(saved).flatMap(([id, value]) => {
      // Migrate the original casualty-only format in place.
      if (Array.isArray(value) && value.every((key) => typeof key === 'string')) {
        return [[id, { dead: value, wounds: {} }]] as const;
      }
      if (!value || typeof value !== 'object') return [];
      const record = value as { dead?: unknown; wounds?: unknown; history?: unknown };
      const dead = Array.isArray(record.dead) ? record.dead.filter((key): key is string => typeof key === 'string') : [];
      const wounds = record.wounds && typeof record.wounds === 'object'
        ? Object.fromEntries(Object.entries(record.wounds).filter(([, n]) => typeof n === 'number' && Number.isFinite(n)))
        : {};
      const history = readHistory(record.history);
      return dead.length || Object.keys(wounds).length || history.length
        ? [[id, { dead, wounds, history }]] as const : [];
    }));
  } catch {
    return {};
  }
}

function applyLosses(squad: ReturnType<typeof battleLoadout>, losses: Losses): BattleUnit {
  const { unit, models } = squad;
  const saved = Object.hasOwn(losses, unit.id) ? losses[unit.id] : { dead: [], wounds: {} };
  const wounds: Record<string, number> = {};
  const dead = new Set<string>();
  for (const m of models) {
    const maximum = modelWounds(unit.datasheet.models ?? [], modelRole(m.key)) ?? 1;
    const value = saved.wounds[m.key] ?? (m.legacyKey ? saved.wounds[m.legacyKey] : undefined);
    if (value !== undefined && Number.isFinite(value) && value >= 0 && value < maximum) wounds[m.key] = Math.floor(value);
    if (saved.dead.includes(m.key) || (m.legacyKey && saved.dead.includes(m.legacyKey)) || wounds[m.key] === 0) dead.add(m.key);
  }
  return { ...squad, dead, wounds, history: saved.history };
}

/** Read the battle tab's local damage tracker for a guide opened elsewhere. */
export function savedBattleUnit(storageKey: string, unit: depot.RosterUnit): BattleUnit {
  return applyLosses(battleLoadout(unit), readLosses(storageKey));
}

// Keep play state out of roster saves, exports, and the loadout editor.
export function useBattle(storageKey: string, units: depot.RosterUnit[], detachmentSummaryOption = false) {
  const quickNav = useQuickNav();
  const [losses, setLosses] = useState(() => readLosses(storageKey));
  const [storageWarning, setStorageWarning] = useState('');
  const [editing, setEditing] = useState<string>();
  const squads = useMemo(() => units.map(battleLoadout), [units]);
  const current = useMemo(
    () => squads.map((squad) => applyLosses(squad, losses)),
    [squads, losses]
  );

  function save(next: Losses) {
    setLosses(next);
    try {
      if (Object.keys(next).length) localStorage.setItem(storageKey, JSON.stringify(next));
      else localStorage.removeItem(storageKey);
      setStorageWarning('');
    } catch {
      // Preserve the playable state even if the history exceeds browser storage.
      try {
        const compact = Object.fromEntries(Object.entries(next).map(([id, { dead, wounds }]) =>
          [id, { dead, wounds }]));
        localStorage.setItem(storageKey, JSON.stringify(compact));
        setStorageWarning('Models saved. Damage history is only available in this tab.');
      } catch {
        setStorageWarning('Browser storage unavailable. Changes will be lost when you leave this tab.');
      }
    }
  }

  function update(squad: BattleUnit, dead: Set<string>, wounds?: Record<string, number>) {
    const woundState = wounds ?? {};
    const history = recordDamage(squad, dead, woundState);
    const next = Object.fromEntries(
      current.filter((s) => (s.dead.size || s.history?.length || Object.keys(s.wounds ?? {}).length) && s !== squad)
        .map((s) => [s.unit.id, { dead: [...s.dead], wounds: s.wounds ?? {}, history: s.history }])
    );
    if (history.length || dead.size || Object.keys(woundState).length) {
      next[squad.unit.id] = { dead: [...dead], wounds: woundState, history };
    }
    save(next);
  }

  const selected = current.find(({ unit }) => unit.id === editing);
  const destroyed = useMemo(
    () => current.filter(({ models, dead }) => dead.size && dead.size === models.length),
    [current]
  );
  const lost = current.reduce((sum, squad) => sum + squad.dead.size, 0);
  const damaged = current.some((squad) => squad.history?.length || Object.keys(squad.wounds ?? {}).length > 0);
  const resetLabel = <><RotateCcw size={16} aria-hidden /> Reset game</>;
  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      {(lost > 0 || damaged) && (
        <Button
          type="button"
          variant="secondary"
          className="battle-reset"
          onClick={() => {
            if (window.confirm('Restore all models and clear damage history for a new game?')) save({});
          }}
        >
          {resetLabel}
          <span className="battle-reset-cover" aria-hidden>{resetLabel}</span>
        </Button>
      )}
      <WeaponKey squad={current[0]} />
      <UnitViewSwitch quickNav={quickNav} detachmentSummaryOption={detachmentSummaryOption} />
      {storageWarning && <p role="alert" className="w-full text-sm text-danger-fg">{storageWarning}</p>}
      {selected && (
        <CasualtyDialog
          squad={selected}
          dismiss={() => {
            setEditing(undefined);
            // The trigger may have moved to another section while the dialog was open.
            document
              .getElementById('unit-' + selected.unit.id)
              ?.querySelector<HTMLButtonElement>('[data-testid="casualties"]')
              ?.focus({ preventScroll: true });
          }}
          update={(dead, wounds) => update(selected, dead, wounds)}
        />
      )}
    </div>
  );
  return { current, destroyed, controls, edit: setEditing, update, quickNav };
}


export function setModelWounds(squad: BattleUnit, key: string, remaining: number) {
  const role = modelRole(key);
  const maximum = modelWounds(squad.unit.datasheet.models ?? [], role) ?? 1;
  const value = Math.max(0, Math.min(maximum, Math.floor(remaining)));
  const wounds = { ...(squad.wounds ?? {}) };
  if (value === maximum) delete wounds[key];
  else wounds[key] = value;
  const dead = new Set(squad.dead);
  if (wounds[key] === 0) dead.add(key);
  else dead.delete(key);
  return { dead, wounds };
}

export function toggleModelCasualty(squad: BattleUnit, key: string) {
  const dead = new Set(squad.dead);
  const wounds = { ...(squad.wounds ?? {}) };
  if (!dead.delete(key)) dead.add(key);
  delete wounds[key];
  return { dead, wounds };
}

// Allocate a pool of wounds, not an individual attack's damage characteristic.
export function allocateWounds(squad: BattleUnit, amount: number, heal = false) {
  const profiles = squad.unit.datasheet.models ?? [];
  const targets = [];
  for (const { key } of squad.models) {
    if (squad.dead.has(key)) continue;
    const max = modelWounds(profiles, modelRole(key));
    if (!max) return null;
    const current = squad.wounds?.[key] ?? max;
    targets.push({ key, max, current, injured: current < max });
  }

  // Finish injured models first. Break ties by wound capacity, then roster order.
  targets.sort((a, b) => Number(b.injured) - Number(a.injured) || a.max - b.max);
  let state = { dead: squad.dead, wounds: squad.wounds ?? {} };
  let left = amount;
  const changed: string[] = [];
  for (const { key, max, current } of targets) {
    if (!left) break;
    const delta = Math.min(left, heal ? max - current : current);
    if (!delta) continue;
    state = setModelWounds({ ...squad, ...state }, key, current + (heal ? delta : -delta));
    changed.push(key);
    left -= delta;
  }
  return { ...state, changed, applied: amount - left };
}

type DamageProps = {
  squad: BattleUnit;
  update: (dead: Set<string>, wounds?: Record<string, number>) => void;
};

export function unitHealth(squad: BattleUnit) {
  let maximum = 0;
  let remaining = 0;
  for (const { key } of squad.models) {
    const max = modelWounds(squad.unit.datasheet.models ?? [], modelRole(key));
    if (!max) return null;
    maximum += max;
    if (!squad.dead.has(key)) remaining += squad.wounds?.[key] ?? max;
  }
  return maximum ? { maximum, remaining } : null;
}

export function OverviewHealth({ squad, update }: DamageProps) {
  const { values } = useConfiguration();
  const [tray, setTray] = useState<'above' | 'below' | null>(null);
  const adjust = useRef<HTMLButtonElement>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(hideTimer.current), []);
  const health = unitHealth(squad);
  if (!health) return null;
  const { maximum, remaining } = health;
  const label = `${squad.unit.datasheet.name} HP`;
  const canAdjust = values.visualTheme === 'Test' && remaining > 0;
  function reveal() {
    window.clearTimeout(hideTimer.current);
    const button = adjust.current;
    if (!button?.offsetWidth) return;
    const top = button.closest('#app-content')?.getBoundingClientRect().top ?? 0;
    setTray(button.getBoundingClientRect().top - top > 145 ? 'above' : 'below');
  }
  return (
    <div className="battle-overview-hp" role="group" aria-label={label}
      data-tray={canAdjust ? tray ?? 'closed' : undefined}
      onPointerEnter={canAdjust ? reveal : undefined}
      onPointerLeave={event => {
        if (!tray) return;
        const group = event.currentTarget;
        hideTimer.current = window.setTimeout(() => {
          if (!group.matches(':hover') && !group.querySelector(':focus-visible')) setTray(null);
        }, 140);
      }}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget) && !event.currentTarget.matches(':hover')) setTray(null);
      }}
      onKeyDown={event => {
        if (tray && event.key === 'Escape' && !(event.target as Element).closest('dialog.battle-history')) {
          event.stopPropagation();
          adjust.current?.focus();
          setTray(null);
        }
      }}
      onClick={(event) => event.stopPropagation()}>
      <div className="battle-hp-summary">
        <strong aria-live="polite">{remaining}/{maximum} HP</strong>
        {maximum > 10 && values.lifeBars !== 'false' ? (
          <span className="battle-life-track" role="meter" aria-label={label}
            aria-valuemin={0} aria-valuemax={maximum} aria-valuenow={remaining}>
            <span className="battle-life-fill" style={{ width: `${100 * remaining / maximum}%` }} />
          </span>
        ) : (
          <span className="battle-hp-hearts" aria-hidden="true">
            {Array.from({ length: maximum }, (_, i) => <span key={i}>{i < remaining ? '♥' : '♡'}</span>)}
          </span>
        )}
        {canAdjust && (
          <button type="button" ref={adjust} className="wound-trigger" aria-label="Adjust wounds"
            aria-expanded={!!tray} onClick={() => {
              reveal();
              adjust.current?.focus();
            }}>±</button>
        )}
        <DamageHistory history={squad.history} />
      </div>
      {remaining > 0 && <DamageControls compact squad={squad} update={update} />}
    </div>
  );
}

export function UnitDamage(props: DamageProps) {
  return (
    <>
      <DamageControls {...props} />
      <div className="battle-casualty-actions">
        <CasualtyActions {...props} />
      </div>
    </>
  );
}

function DamageControls({ squad, update, compact = false }: DamageProps & { compact?: boolean }) {
  const [draft, setDraft] = useState('1');
  const amount = /^\d+$/.test(draft) && Number.isSafeInteger(Number(draft)) ? Number(draft) : 0;
  const damage = allocateWounds(squad, amount);
  const healing = allocateWounds(squad, amount, true);
  if (!damage || !healing) return <small className="p-2">Unknown wounds. Mark casualties individually.</small>;

  function commit(next: NonNullable<typeof damage>) {
    if (!next.applied) return;
    update(next.dead, next.wounds);
    setDraft('1');
  }

  const killed = damage.dead.size - squad.dead.size;
  return (
    <div className="battle-adjust">
      <small className={compact && amount ? 'sr-only' : undefined} aria-live="polite">
        {!amount ? 'Enter a positive whole number.' : !damage.applied ? 'No living models.' : [
          damage.applied && `Preview: −${damage.applied} W from ${damage.changed[0]}${damage.changed.length > 1 ? ' onward' : ''} · ${killed} killed`,
          healing.applied && `Heal: +${healing.applied} W on living models`
        ].filter(Boolean).join(' / ')}
      </small>
      <span className="battle-wound-stepper">
        <button type="button" className="focus-ring-primary" aria-label="Decrease amount"
          disabled={amount <= 1} onClick={() => setDraft(String(amount - 1))}>−</button>
        <label>
          {!compact && 'Amount'}
          <input type="text" inputMode="numeric" className="focus-ring-primary"
            aria-label="Damage or healing amount" value={draft}
            onFocus={(event) => event.currentTarget.select()}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                event.currentTarget.blur();
              }
            }}
          />
        </label>
        <button type="button" className="focus-ring-primary" aria-label="Increase amount"
          disabled={amount >= Number.MAX_SAFE_INTEGER} onClick={() => setDraft(String(amount + 1))}>+</button>
      </span>
      <Button type="button" variant="error" disabled={!damage.applied}
        onClick={() => commit(damage)}>Apply damage</Button>
      <Button type="button" variant="secondary" disabled={!healing.applied}
        onClick={() => commit(healing)}>Heal</Button>
    </div>
  );
}

export function WoundControls({ squad, modelKey, update }: {
  squad: BattleUnit;
  modelKey: string;
  update: (dead: Set<string>, wounds?: Record<string, number>) => void;
}) {
  const maximum = modelWounds(squad.unit.datasheet.models ?? [], modelRole(modelKey)) ?? 1;
  const { values } = useConfiguration();
  if (maximum <= 1) return null;
  const remaining = squad.dead.has(modelKey) ? 0 : (squad.wounds?.[modelKey] ?? maximum);
  if (maximum > 10 && values.lifeBars !== 'false') {
    return (
      <span className="battle-life" role="meter" aria-label={`${modelKey} wounds remaining`}
        aria-valuemin={0} aria-valuemax={maximum} aria-valuenow={remaining}>
        <strong aria-live="polite">{remaining}/{maximum} W</strong>
        <span className="battle-life-track">
          <span className="battle-life-fill" style={{ width: `${100 * remaining / maximum}%` }} />
        </span>
      </span>
    );
  }

  function apply(value: number) {
    const next = setModelWounds(squad, modelKey, value);
    update(next.dead, next.wounds);
  }

  return (
    <span className="battle-hearts" role="group" aria-label={`${modelKey} wounds remaining`}>
      <strong aria-live="polite">{remaining}/{maximum} W</strong>
      {Array.from({ length: maximum }, (_, index) => {
        const alive = index < remaining;
        return (
          <button key={index} type="button" className="battle-heart focus-ring-primary"
            aria-label={`${modelKey} wound ${index + 1} ${alive ? 'remaining' : 'lost'}`}
            aria-pressed={alive}
            onClick={() => apply(index + 1)}>
            {alive ? '♥' : '♡'}
          </button>
        );
      })}
    </span>
  );
}

export function CasualtyButton({ squad, edit }: { squad: BattleUnit; edit: () => void }) {
  const { unit, models, dead } = squad;
  const label = `${models.length - dead.size}/${models.length} alive`;
  return (
    <button
      type="button"
      className="battle-trigger focus-ring-primary"
      data-testid="casualties"
      aria-label={`Casualties for ${unit.datasheet.name}, ${label}`}
      aria-haspopup="dialog"
      onClick={(event) => {
        event.stopPropagation();
        edit();
      }}
    >
      <Skull size={19} aria-hidden />
      {label}
    </button>
  );
}

function CasualtyDialog({
  squad,
  dismiss,
  update
}: {
  squad: BattleUnit;
  dismiss: () => void;
  update: (dead: Set<string>, wounds?: Record<string, number>) => void;
}) {
  const { unit, models, dead, roles, weapons } = squad;
  const ref = useRef<HTMLDialogElement>(null);
  const uncommon = new Set(
    models
      .flatMap((m) => m.equipment)
      .filter((item) => models.filter((m) => m.equipment.includes(item)).length < models.length / 2)
  );
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="casualty-heading"
      className="battle-dialog fixed inset-0 m-auto rounded-lg border border-border-subtle bg-surface-elevated text-foreground shadow-xl backdrop:bg-black/70"
      onClose={(event) => { if (event.target === event.currentTarget) dismiss(); }}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className="flex items-center gap-2 p-3">
        <div className="min-w-0 flex-1">
          <h2 id="casualty-heading" className="font-bold leading-tight">
            {unit.datasheet.name}
          </h2>
          <p role="status" className="text-sm text-muted">
            {models.length - dead.size}/{models.length} alive
          </p>
        </div>
        <DamageHistory history={squad.history} />
        <Button type="button" onClick={() => ref.current?.close()}>
          Done
        </Button>
      </div>
      <div className="battle-grid">
        {models.map(({ key, equipment }) => {
          const removed = dead.has(key);
          const role = modelRole(key);
          const wounds = modelWounds(unit.datasheet.models ?? [], role);
          const multiWound = wounds !== undefined && wounds > 1;
          const remaining = removed ? 0 : (squad.wounds?.[key] ?? wounds ?? 1);
          return (
            <div
              key={key}
              className="battle-model-shell"
            >
              <button type="button" className="battle-model focus-ring-primary" data-testid="battle-model" aria-pressed={removed}
                aria-label={`${key}, ${removed ? 'dead' : 'alive'}${multiWound ? `, ${remaining} of ${wounds} wounds remaining` : ''}. ${equipment.join(', ')}`}
                onClick={() => { const next = toggleModelCasualty(squad, key); update(next.dead, next.wounds); }}>
              <span className="battle-photo">
                <ModelPortrait
                  sheet={unit.datasheet}
                  modelKey={key}
                  role={role}
                  roles={roles}
                />
                {multiWound && (
                  <span className="battle-wounds" aria-hidden="true">{wounds}W</span>
                )}
                {removed && (
                  <span className="battle-skull">
                    <Skull size={19} aria-hidden />
                  </span>
                )}
              </span>
              <strong className="inline-flex items-center gap-1">
                <ModelGlyph
                  faction={unit.datasheet.factionSlug}
                  unitName={unit.datasheet.name}
                  role={role}
                  roles={roles}
                  size={22}
                />
                {key}
              </strong>
              {equipment.length > 0 && (
                <span className="battle-equipment text-xs text-muted">
                  {equipment.map((item, i) => {
                    const name = item.replace(/ ×\d+$/, '');
                    const weapon = weapons.find((entry) => entry.name === name);
                    return (
                      <span key={i} className={uncommon.has(item) && !removed ? 'font-bold text-accent' : undefined}>
                        {weapon && (
                          <WeaponIcon
                            name={name}
                            faction={unit.datasheet.factionSlug}
                            kind={weapon.profiles?.[0]?.type === 'Melee' ? 'melee' : 'ranged'}
                          />
                        )}
                        <span>{item}</span>
                      </span>
                    );
                  })}
                </span>
              )}
              </button>
              {multiWound && <WoundControls squad={squad} modelKey={key} update={update} />}
            </div>
          );
        })}
      </div>
      <UnitDamage squad={squad} update={update} />
    </dialog>
  );
}

function CasualtyActions({
  squad,
  update
}: {
  squad: BattleUnit;
  update: (dead: Set<string>, wounds?: Record<string, number>) => void;
}) {
  const { models, dead } = squad;
  return (
    <>
      <Button
        type="button"
        variant="secondary"
        disabled={!dead.size && !Object.keys(squad.wounds ?? {}).length}
        onClick={() => update(new Set())}
      >
        All alive
      </Button>
      <Button
        type="button"
        variant="error"
        disabled={dead.size === models.length}
        onClick={() => update(new Set(models.map((m) => m.key)))}
      >
        <Skull size={17} aria-hidden />
        All dead
      </Button>
    </>
  );
}
