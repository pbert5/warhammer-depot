import { modelRole, modelWounds, type BattleUnit } from './attacks';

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
  return (
    <details className="battle-history">
      <summary className="focus-ring-primary">Damage history ({history.length})
        {history.length > 0 && <span> · Last change {history[0].summary}</span>}
      </summary>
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
    </details>
  );
}
