import { useState } from 'react';
import { Alert, Button, SelectField, Sheet } from '@/components/ui';
import { Link } from '@/lib/navigation';
import useAsync from '@/hooks/use-async';

export interface CollectionPointsRow {
  key: string;
  name: string;
  owned: number;
  groups: { quantity: number; label: string; pointsEach: number }[];
  uncounted: number;
  note?: string;
  href?: string;
}

interface EstimateProps {
  load: (state: string) => Promise<CollectionPointsRow[]>;
  states: { value: string; label: string }[];
  description: string;
  className?: string;
}

const modelCount = (count: number) =>
  `${count.toLocaleString()} ${count === 1 ? 'model' : 'models'}`;
const points = (count: number) => `${count.toLocaleString()} pts`;
const rowPoints = (row: CollectionPointsRow) =>
  row.groups.reduce((sum, group) => sum + group.quantity * group.pointsEach, 0);

function EstimateBreakdown({ load, states, description }: EstimateProps) {
  const [state, setState] = useState('all');
  const { data: rows = [], loading, error, refresh } = useAsync(() => load(state), [load, state]);
  const priced = rows.some((row) => row.groups.length);
  const total = rows.reduce((sum, row) => sum + rowPoints(row), 0);

  return (
    <div className="flex min-w-0 flex-col gap-4 text-sm [overflow-wrap:anywhere]">
      <p className="text-muted">{description}</p>
      <SelectField
        id="collection-estimate-build-state"
        label="Build state"
        options={[{ value: 'all', label: 'All' }, ...states]}
        value={state}
        onChange={(event) => setState(event.target.value)}
      />
      {error ? (
        <Alert title="Could not calculate the estimate" variant="error" role="alert">
          <Button type="button" variant="secondary" onClick={() => void refresh()}>
            Try again
          </Button>
        </Alert>
      ) : (
        <>
          <div className="rounded-md border border-border-subtle bg-surface-card p-3" role="status">
            <p className="font-medium text-muted">Estimated total</p>
            <p
              className="text-xl font-bold tabular-nums text-foreground"
              data-testid="collection-point-total"
            >
              {loading ? 'Calculating…' : priced ? points(total) : 'No points available'}
            </p>
          </div>
          {!loading &&
            (rows.length ? (
              <ul className="divide-y divide-border-subtle" aria-label="Points breakdown">
                {rows.map((row) => (
                  <li key={row.key} className="grid gap-1 py-3 first:pt-0">
                    <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3">
                      <h3 className="min-w-0 font-bold text-foreground">
                        {row.href ? (
                          <Link
                            to={row.href}
                            target="_blank"
                            rel="noopener"
                            className="focus-ring-primary underline decoration-border-strong underline-offset-4 hover:text-accent"
                          >
                            {row.name}
                            <span className="sr-only"> (opens in a new tab)</span>
                          </Link>
                        ) : (
                          row.name
                        )}
                      </h3>
                      {row.groups.length > 0 && (
                        <span className="font-semibold tabular-nums text-foreground">
                          {points(rowPoints(row))}
                        </span>
                      )}
                    </div>
                    <p className="tabular-nums text-muted">{modelCount(row.owned)} owned</p>
                    {row.groups.map(({ quantity, label, pointsEach }) => (
                      <p key={`${label}/${pointsEach}`} className="tabular-nums text-body">
                        {quantity.toLocaleString()} × {label} · {points(pointsEach)} each
                      </p>
                    ))}
                    {row.uncounted > 0 && (
                      <p className="font-medium tabular-nums text-warning-fg">
                        {modelCount(row.uncounted)} excluded
                      </p>
                    )}
                    {row.note && <p className="text-muted">{row.note}</p>}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-muted">
                {state === 'all'
                  ? 'Add models to estimate their points.'
                  : 'No models in this build state.'}
              </p>
            ))}
        </>
      )}
    </div>
  );
}

export function CollectionPointEstimate({ className, ...props }: EstimateProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="secondary" className={className} onClick={() => setOpen(true)}>
        Estimate points
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Collection points estimate"
        data-testid="collection-point-estimate"
      >
        {open && <EstimateBreakdown {...props} />}
      </Sheet>
    </>
  );
}
