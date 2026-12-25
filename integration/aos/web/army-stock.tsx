import { Check, ExternalLink, TriangleAlert } from 'lucide-react';
import { Card } from '@/components/ui';
import { Link } from '@/lib/navigation';
import { modelCount, type Army } from './army-model';
import { stockBalance, type AosCollection } from './collection-model';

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
          {army.collectionId ? 'The linked collection is unavailable.' : 'No model collection linked.'}
        </p>
      </Card>
    );
  }
  const balances = stockBalance(collection, army.units);
  const shortages = army.units.filter((unit) => {
    const balance = balances.get(unit.name.trim());
    return !balance || balance.owned - balance.used < modelCount(unit);
  });
  return (
    <Card className="grid gap-3 text-sm" data-testid="aos-army-stock">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-bold text-foreground">Model collection</h2>
          <p className="text-muted">{collection.name} · {collection.faction}</p>
        </div>
        <Link className="focus-ring-primary inline-flex items-center gap-1 text-accent underline" to={`/age-of-sigmar/collections/${encodeURIComponent(collection.id)}`}>
          Open collection <ExternalLink size={14} aria-hidden="true" />
        </Link>
      </div>
      {shortages.length ? (
        <div className="flex items-start gap-2 rounded-sm border border-warning-border bg-warning-surface p-3 text-warning-fg" role="status">
          <TriangleAlert size={16} aria-hidden="true" />
          <span>{shortages.length} unit{shortages.length === 1 ? '' : 's'} short on models: {shortages.map((unit) => unit.name).join(', ')}</span>
        </div>
      ) : (
        <p className="flex items-center gap-2 text-success-fg" role="status"><Check size={16} aria-hidden="true" /> All army units have enough models in stock.</p>
      )}
      <ul className="grid gap-1 text-xs text-muted">
        {army.units.map((unit) => {
          const balance = balances.get(unit.name.trim());
          const owned = balance?.owned ?? 0;
          const remaining = owned - (balance?.used ?? 0);
          return <li key={unit.id}>{unit.name}: {owned} owned · {remaining} remaining · {modelCount(unit)} required</li>;
        })}
      </ul>
    </Card>
  );
}

export default ArmyStock;
