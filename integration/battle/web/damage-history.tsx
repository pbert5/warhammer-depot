import { useId, useRef } from 'react';
import { Clock3, X } from 'lucide-react';
import { modelRole, modelWounds, type BattleUnit } from './attacks';
import './damage-history.css';

export type DamageEntry = { at: number; summary: string; details: string };
const limit = 100;

export function readHistory(data: unknown): DamageEntry[] {
  if (!Array.isArray(data)) return [];
  return data.filter((entry) => entry && Number.isSafeInteger(entry.at) &&
    Math.abs(entry.at) <= 8.64e15 && typeof entry.summary === 'string' &&
    typeof entry.details === 'string').slice(0, limit);
}

export function recordDamage(squad: BattleUnit, dead: Set<string>, wounds: Record<string, number>) {
  const details: string[] = [];
  let delta = 0;
  for (const { key } of squad.models) {
    const max = modelWounds(squad.unit.datasheet.models ?? [], modelRole(key));
    const before = squad.dead.has(key) ? 0 : (squad.wounds?.[key] ?? max);
    const after = dead.has(key) ? 0 : (wounds[key] ?? max);
    if (before === after) continue;
    if (before !== undefined && after !== undefined) delta += after - before;
    details.push(`${key} ${before ?? 'alive'} → ${after ?? 'alive'}${dead.has(key) ? ' (dead)' : before === 0 ? ' (revived)' : ''}`);
  }
  const history = squad.history ?? [];
  if (!details.length) return history;
  const casualties = dead.size - squad.dead.size;
  const summary = [
    delta && `${delta > 0 ? '+' : '−'}${Math.abs(delta)} W`,
    casualties && `${Math.abs(casualties)} ${casualties > 0 ? 'killed' : 'revived'}`
  ].filter(Boolean).join(' · ');
  return [{ at: Date.now(), summary, details: details.join(', ') }, ...history].slice(0, limit);
}

export function DamageHistory({ history = [] }: { history?: DamageEntry[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();

  function openHistory() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) return;
    dialog.showModal();
  }

  function closeHistory() {
    if (dialogRef.current?.open) dialogRef.current.close();
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className="battle-history-trigger focus-ring-primary"
        aria-label="Damage history"
        aria-haspopup="dialog"
        onClick={openHistory}
      >
        <Clock3 size={18} aria-hidden />
      </button>
      <dialog
        ref={dialogRef}
        className="battle-history"
        aria-labelledby={titleId}
        onClose={() => triggerRef.current?.focus({ preventScroll: true })}
        onClick={(event) => {
          event.stopPropagation();
          if (event.target === event.currentTarget) closeHistory();
        }}
      >
        <div className="battle-history-panel">
          <header>
            <h2 id={titleId}>Damage history</h2>
            <button
              type="button"
              className="battle-history-close focus-ring-primary"
              aria-label="Close damage history"
              onClick={closeHistory}
            >
              <X size={18} aria-hidden />
            </button>
          </header>
          <p className="battle-history-count">{history.length} {history.length === 1 ? 'change' : 'changes'}</p>
          {history.length ? (
            <ol>
              {history.map(({ at, summary, details }, index) => (
                <li key={`${at}-${history.length - index}`}>
                  <time dateTime={new Date(at).toISOString()}>{new Date(at).toLocaleTimeString()}</time>
                  <strong>{summary}</strong>
                  <span>{details}</span>
                </li>
              ))}
            </ol>
          ) : <p>No changes this game.</p>}
        </div>
      </dialog>
    </>
  );
}
