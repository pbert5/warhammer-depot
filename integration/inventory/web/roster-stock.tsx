import { useMemo } from 'react';
import type { depot } from '@depot/core';
import { useRoster } from '@/contexts/roster/context';
import { useToast } from '@/contexts/toast/context';
import { Link } from '@/lib/navigation';
import { isRosterCollectionCompatible } from '@/routes/rosters/_components/roster-collection';
import useCollection from '@/hooks/use-collection';
import { collectionFit } from './collection-fit';

export function DefineFromCollection({
  checked,
  disabled,
  onChange
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (enabled: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 items-start gap-3 text-sm text-body">
      <input
        type="checkbox"
        className="mt-0.5 size-5 shrink-0 accent-accent-500 focus-ring-primary"
        checked={checked}
        disabled={disabled}
        aria-describedby="collection-limit-help"
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>
        <span className="block font-bold">Define from collection</span>
        <span id="collection-limit-help" className="mt-1 block text-xs text-muted">
          Each model can fill one place in this roster. Add or change units only when their models
          and complete loadouts are available. Existing units stay in the list for review.
        </span>
      </span>
    </label>
  );
}

export function useRosterCollection(roster: depot.Roster) {
  const { collection, loading, error, refresh } = useCollection(roster.collectionId ?? undefined);
  const source =
    !error &&
    collection &&
    collection.id === roster.collectionId &&
    isRosterCollectionCompatible(roster, collection)
      ? collection
      : null;
  return { source, loading: Boolean(roster.collectionId && loading), refresh };
}

export const unavailable =
  'Collection unavailable. Choose another collection in roster details or turn off Define from collection.';

// Keep the editor and preview on the same inventory and duplication path.
export function useDuplicateUnit(source: depot.Collection | null | undefined, loading: boolean) {
  const { state: roster, duplicateUnit } = useRoster();
  const { showToast } = useToast();
  return (unit: depot.RosterUnit) => {
    if (roster._sharing?.access === 'view') return;
    if (roster.defineFromCollection) {
      const problem =
        loading || !source || source.id !== roster.collectionId || !isRosterCollectionCompatible(roster, source)
          ? unavailable
          : collectionFit(source, [...roster.units, unit]).issues[0]?.message;
      if (problem) {
        showToast({ type: 'warning', title: 'Cannot duplicate unit', message: problem });
        return;
      }
    }
    duplicateUnit(unit);
    showToast({ type: 'success', title: `${unit.datasheet.name} duplicated` });
  };
}

export function CollectionValidation({
  roster,
  collection,
  loading,
  canEdit
}: {
  roster: depot.Roster;
  collection?: depot.Collection | null;
  loading: boolean;
  canEdit: boolean;
}) {
  const fit = useMemo(
    () =>
      collection && isRosterCollectionCompatible(roster, collection)
        ? collectionFit(collection, roster.units)
        : null,
    [collection, roster]
  );
  return (
    <div role="status" data-testid="collection-validation" className="min-w-0 break-words text-sm">
      {loading ? (
        'Checking collection…'
      ) : !fit ? (
        <p className="text-warning-fg">
          {canEdit ? unavailable : 'Collection unavailable for validation.'}
        </p>
      ) : fit.valid ? (
        <p className="font-medium text-success-fg">
          {roster.units.length ? 'All models accounted for' : 'No units to check yet'} ·{' '}
          {collection?.name}
        </p>
      ) : (
        <>
          <p className="font-bold text-warning-fg">
            Missing models or loadouts · {collection?.name}
          </p>
          <ul className="mt-1 divide-y divide-border-subtle">
            {fit.issues.map(({ unitId, message }, i) => (
              <li key={i} className="flex items-center justify-between gap-2 py-1">
                <span>{message}</span>
                {canEdit && (
                  <Link
                    className="inline-flex min-h-11 items-center font-bold text-accent underline focus-ring-primary"
                    to={'/rosters/' + roster.id + '/units/' + unitId + '/edit'}
                  >
                    Edit
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
