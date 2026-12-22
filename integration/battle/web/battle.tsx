import { useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, RotateCcw, Skull, Swords, UserRound } from 'lucide-react';
import type { depot } from '@depot/core';
import { Button } from '@/components/ui';
import UnitArt from '@/unit-art/unit-art';
import { UnitViewSwitch } from '@/unit-art/unit-view';
import { attackRows, battleLoadout, type BattleUnit } from './attacks';
import './battle.css';

export type { BattleUnit } from './attacks';

type Losses = Record<string, string[]>;

function readLosses(storageKey: string): Losses {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? '{}');
    return Object.fromEntries(
      Object.entries(saved).filter(
        (entry): entry is [string, string[]] =>
          Array.isArray(entry[1]) && entry[1].every((key) => typeof key === 'string')
      )
    );
  } catch {
    return {};
  }
}

// Keep play state out of roster saves, exports, and the loadout editor.
export function useBattle(storageKey: string, units: depot.RosterUnit[]) {
  const [losses, setLosses] = useState(() => readLosses(storageKey));
  const [temporary, setTemporary] = useState(false);
  const [editing, setEditing] = useState<string>();
  const squads = useMemo(() => units.map(battleLoadout), [units]);
  const current = useMemo(
    () =>
      squads.map((squad) => {
        const { unit, models } = squad;
        const saved = new Set(Object.hasOwn(losses, unit.id) ? losses[unit.id] : []);
        const dead = new Set(models.map((m) => m.key).filter((key) => saved.has(key)));
        return { ...squad, dead };
      }),
    [squads, losses]
  );

  function save(next: Losses) {
    setLosses(next);
    try {
      if (Object.keys(next).length) localStorage.setItem(storageKey, JSON.stringify(next));
      else localStorage.removeItem(storageKey);
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }

  const selected = current.find(({ unit }) => unit.id === editing);
  const destroyed = useMemo(
    () => current.filter(({ models, dead }) => dead.size && dead.size === models.length),
    [current]
  );
  const lost = current.reduce((sum, squad) => sum + squad.dead.size, 0);
  const controls = (
    <div className="flex flex-wrap items-center gap-2">
      {lost > 0 && (
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            if (window.confirm('Restore all models in this roster for a new game?')) save({});
          }}
        >
          <RotateCcw size={16} aria-hidden /> Reset game
        </Button>
      )}
      <UnitViewSwitch />
      {temporary && (
        <p role="alert" className="w-full text-sm text-danger-fg">
          Browser storage unavailable. Changes will be lost when you leave this tab.
        </p>
      )}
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
          update={(dead) => {
            const next = Object.fromEntries(
              current
                .filter((s) => s.dead.size && s !== selected)
                .map((s) => [s.unit.id, [...s.dead]])
            );
            if (dead.size) next[selected.unit.id] = [...dead];
            save(next);
          }}
        />
      )}
    </div>
  );
  return { current, destroyed, controls, edit: setEditing };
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
  update: (dead: Set<string>) => void;
}) {
  const { unit, models, dead } = squad;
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
      onClose={dismiss}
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
        <Button type="button" onClick={() => ref.current?.close()}>
          Done
        </Button>
      </div>
      <div className="battle-grid">
        {models.map(({ key, equipment }) => {
          const removed = dead.has(key);
          return (
            <button
              key={key}
              type="button"
              data-testid="battle-model"
              className="battle-model focus-ring-primary"
              aria-pressed={removed}
              aria-label={`${key}, ${removed ? 'dead' : 'alive'}. ${equipment.join(', ')}`}
              onClick={() => {
                const next = new Set(dead);
                if (removed) next.delete(key);
                else next.add(key);
                update(next);
              }}
            >
              <span className="battle-photo">
                <UserRound size={32} aria-hidden />
                <UnitArt sheet={unit.datasheet} variant="cover" interactive={false} />
                {removed && (
                  <span className="battle-skull">
                    <Skull size={32} aria-hidden />
                  </span>
                )}
              </span>
              <strong>{key}</strong>
              {equipment.length > 0 && (
                <span className="text-xs text-muted">
                  {equipment.map((item, i) => (
                    <span key={i}>
                      {i > 0 && ' · '}
                      {uncommon.has(item) && !removed ? (
                        <b className="text-accent">{item}</b>
                      ) : (
                        item
                      )}
                    </span>
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 p-3">
        <Button
          type="button"
          variant="secondary"
          disabled={!dead.size}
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
      </div>
    </dialog>
  );
}

export function AttackSummary({ squad }: { squad: BattleUnit }) {
  const rows = attackRows(squad);
  if (!rows.length) return null;
  return (
    <div className="attack-summary" data-testid="attack-summary">
      {(['Ranged', 'Melee'] as const).map((type) => {
        const group = rows.filter((row) => row.type === type);
        if (!group.length) return null;
        const Icon = type === 'Ranged' ? Crosshair : Swords;
        const mixedShooting =
          type === 'Ranged' &&
          group.some((row) => row.closeQuarters) &&
          group.some((row) => !row.closeQuarters) &&
          !squad.unit.datasheet.keywords.some(({ keyword }) =>
            /^(monster|vehicle)$/i.test(keyword)
          );
        const chooseMelee = type === 'Melee' && group.filter((row) => !row.extra).length > 1;
        return (
          <div key={type} className="attack-group">
            <div className="attack-row type-label">
              <span className="flex items-center gap-1">
                <Icon size={14} aria-hidden />
                {type}
              </span>
              <span>Base attacks</span>
              <span>Hit</span>
            </div>
            {group.map(({ name, attacks, skill, note }, index) => (
              <div key={index} className="attack-row">
                <span>{name}</span>
                <strong className="font-mono text-accent">{attacks}</strong>
                <span className="font-mono">{skill}</span>
                {note && <span className="col-span-full text-xs text-muted">{note}</span>}
              </div>
            ))}
            {chooseMelee ? (
              <p className="col-span-full text-xs text-muted">
                Choose one melee weapon and profile per model
                {group.some((row) => row.extra) ? ', plus Extra Attacks' : ''}.
              </p>
            ) : (
              group.some((row) => row.alternate) && (
                <p className="col-span-full text-xs text-muted">Choose one profile per weapon.</p>
              )
            )}
            {mixedShooting && (
              <p className="col-span-full text-xs text-muted">
                Each model fires close-quarters or other ranged weapons.
              </p>
            )}
          </div>
        );
      })}
    </div>
  );
}
