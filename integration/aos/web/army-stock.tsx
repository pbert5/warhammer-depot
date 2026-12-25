import { Check, ExternalLink, TriangleAlert } from 'lucide-react';
import { Card } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { stockBalance } from './collection-model';
import { type Army, type AosCollection } from './army-model';

export interface ArmyStockProps {
  army: Army;
  collection?: AosCollection;
}

export function ArmyStock({ army, collection }: ArmyStockProps) {
  if (!collection) {
    return (
      <Card className="grid gap-2 text-sm" data-testid="aos-army-stock">
        <h2 className="font-bold text-foreground">Model collection</h2>
        <p className="text-muted">
          {army.collectionId
            ? 'The linked collection is unavailable.'
            : 'No model collection linked.'}
        </p>
      </Card>
    );
  }
  const balances = stockBalance(collection, army.units);
  const rows = [...balances.entries()].filter(([, balance]) => balance.used > 0);
  const shortages = rows.filter(([, balance]) => balance.used > balance.owned);
  const shortageModels = shortages.reduce(
    (total, [, balance]) => total + balance.used - balance.owned,
    0
  );
  return (
    <Card className="grid gap-3 text-sm" data-testid="aos-army-stock">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-bold text-foreground">Model collection</h2>
          <p className="text-muted">
            {collection.name} · {collection.faction}
          </p>
        </div>
        <Link
          className="focus-ring-primary inline-flex items-center gap-1 text-accent underline"
          to={`/age-of-sigmar/collections/${encodeURIComponent(collection.id)}`}
        >
          Open collection <ExternalLink size={14} aria-hidden="true" />
        </Link>
      </div>
      {shortages.length ? (
        <div
          className="flex items-start gap-2 rounded-sm border border-warning-border bg-warning-surface p-3 text-warning-fg"
          role="status"
        >
          <TriangleAlert size={16} aria-hidden="true" />
          <span>
            {shortageModels} model{shortageModels === 1 ? '' : 's'} short ·{' '}
            {shortages
              .map(([name, { used, owned }]) => name + ' (need ' + (used - owned) + ' more)')
              .join(', ')}
          </span>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-success-fg" role="status">
          <Check size={16} aria-hidden="true" />{' '}
          {rows.length
            ? 'Enough models for all units.'
            : 'Add a unit to check your available models.'}
        </p>
      )}
      <ul className="grid gap-1 text-xs text-muted">
        {rows.map(([name, balance]) => (
          <li key={name}>
            {name}: {balance.owned} owned · {balance.used} used ·{' '}
            {Math.max(0, balance.owned - balance.used)} available
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted">
        Counts include every collection state. Models match by exact unit name. Loadouts and
        variants remain a manual check.
      </p>
    </Card>
  );
}
