import type { CollectionItem, Fighter } from './model';
import type { Preset } from './presets';

export async function requestCollection<T>(profileId: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch('/api/necromunda/collection', {
    ...options,
    cache: 'no-store',
    headers: {
      'content-type': 'application/json',
      'x-depot-profile-id': profileId,
      ...options.headers
    }
  });
  if (response.status === 412)
    throw new Error('This collection changed in another window. Reload before editing.');
  if (!response.ok)
    throw new Error(
      (await response.json().catch(() => null))?.error ||
        'Depot could not complete the request. Please try again.'
    );
  return response.json();
}

export function availableFighters(
  items: Pick<CollectionItem, 'kind' | 'name' | 'house' | 'quantity'>[],
  roster: Pick<Fighter, 'type' | 'status'>[],
  house: string,
  presets: Preset[]
) {
  const suggestions = [];
  for (const preset of presets) {
    const owned = items.reduce((count, item) => {
      const matches = item.kind === 'Fighter' && item.name === preset.name &&
        (item.house === house || (preset.hired && item.house === 'Hired Guns'));
      return matches ? count + item.quantity : count;
    }, 0);
    const used = roster.filter((fighter) => fighter.type === preset.name &&
      fighter.status !== 'Retired' && fighter.status !== 'Dead').length;
    if (owned > used) suggestions.push({ preset, available: owned - used });
  }
  return suggestions;
}
