import type { CollectionPointsRow } from '@/components/shared/collection-point-estimate';
import type { AosCollection } from './army-model';
import { factions, type Profile } from './catalogue';
import { stockBalance } from './collection-model';

export function estimateAosCollectionPoints(
  collection: AosCollection,
  state: string = 'all',
  referenceHref?: (profileName: string) => string
): CollectionPointsRow[] {
  const profiles = new Map<string, Profile | null>();
  for (const profile of factions.find(({ name }) => name === collection.faction)?.units ?? []) {
    profiles.set(profile.name, profiles.has(profile.name) ? null : profile);
  }
  const stock = stockBalance(
    state === 'all'
      ? collection
      : { ...collection, items: collection.items.filter((item) => item.state === state) },
    []
  );

  return [...stock].map(([name, { owned }]) => {
    const profile = profiles.get(name);
    const row = { key: name, name, owned };
    if (!profile) {
      return {
        ...row,
        groups: [],
        uncounted: owned,
        note:
          profile === null
            ? 'Multiple battle profiles share this name.'
            : 'No matching battle profile in this faction.'
      };
    }

    const uncounted = owned % profile.size;
    const quantity = Math.floor(owned / profile.size);
    const size = profile.size === 1 ? '1 model' : `${profile.size} models`;
    return {
      ...row,
      href: referenceHref?.(profile.name),
      groups: quantity ? [{ quantity, label: size, pointsEach: profile.points }] : [],
      uncounted,
      note: uncounted
        ? `Each complete unit requires ${size}.`
        : profile.points === 0
          ? 'Listed at 0 pts. Check linked-unit requirements in the battle profiles.'
          : undefined
    };
  });
}
