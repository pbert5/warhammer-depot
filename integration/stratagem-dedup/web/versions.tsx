import type { depot } from '@depot/core';
import type { Entry } from './group';

export function Versions({ rule }: { rule: depot.Stratagem }) {
  const { alternatives, sources } = rule as Entry;
  if (!alternatives?.length && !(sources?.length > 1)) return null;
  return (
    <div className="flex flex-col gap-1 text-sm">
      <span className="text-muted">{sources.join(' · ')}</span>
      {alternatives.map(other => {
        // Mission packs can repeat the entire rule with just one extra restriction.
        const base = rule.description.replace(/(<br>)+$/, '');
        const extra = base && other.description.startsWith(base)
          ? other.description.slice(base.length).replace(/^(<br>)+/, '')
          : '';
        return (
          <details key={other.id} className="border-t border-border-subtle">
            <summary className="focus-ring-primary cursor-pointer py-3 font-semibold">
              {other.sources.join(' · ')}{extra ? ' · Additional restriction' : ' · Alternate rule'}
            </summary>
            <p className="text-muted">
              {[other.type, other.cpCost && other.cpCost + ' CP', other.turn, other.phase].filter(Boolean).join(' · ')}
            </p>
            {other.legend && other.legend.toLowerCase() !== rule.legend?.toLowerCase() &&
              <p className="ShowFluff italic">{other.legend}</p>}
            <div dangerouslySetInnerHTML={{ __html: extra || other.description }} />
            {!!other.units.length && <p>Available to: {other.units.join(', ')}</p>}
          </details>
        );
      })}
    </div>
  );
}
