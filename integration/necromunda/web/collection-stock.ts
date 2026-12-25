import { ownedFighterAvailability } from './collection-hints';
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
  const hired = new Set(presets.filter((preset) => preset.hired).map((preset) => preset.name));
  const entries = ownedFighterAvailability(
    items.map((item) => item.house === 'Hired Guns' && hired.has(item.name)
      ? { ...item, house }
      : item),
    roster,
    house
  );
  return entries.flatMap((entry) => {
    const preset = presets.find((candidate) => candidate.name === entry.name);
    return preset ? [{ ...entry, preset }] : [];
  });
}
