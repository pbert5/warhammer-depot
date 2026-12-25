import { useEffect, useState } from 'react';
import { Alert, Card, Loader } from '@/components/ui';
import type { Fighter } from './model';
import { Glyph } from './glyph';

export interface OwnedFighterCollectionItem {
  kind: string;
  house: string;
  name: string;
  quantity: number;
}

export interface NecromundaCollectionResponse {
  items: OwnedFighterCollectionItem[];
}

export interface OwnedFighterAvailability {
  name: string;
  owned: number;
  used: number;
  available: number;
}

export function ownedFighterAvailability(
  items: OwnedFighterCollectionItem[],
  roster: Fighter[],
  house: string
): OwnedFighterAvailability[] {
  const owned = new Map<string, OwnedFighterAvailability>();
  for (const item of items) {
    if (
      !item ||
      typeof item.kind !== 'string' ||
      typeof item.house !== 'string' ||
      typeof item.name !== 'string' ||
      item.kind !== 'Fighter' ||
      item.house !== house ||
      !item.name.trim() ||
      !Number.isSafeInteger(item.quantity) ||
      item.quantity < 1
    )
      continue;
    const current = owned.get(item.name) ?? { name: item.name, owned: 0, used: 0, available: 0 };
    current.owned += item.quantity;
    owned.set(item.name, current);
  }

  for (const fighter of roster) {
    if (fighter.status !== 'Active') continue;
    const current = owned.get(fighter.type);
    if (current) current.used++;
  }

  return [...owned.values()]
    .map((entry) => ({ ...entry, available: Math.max(0, entry.owned - entry.used) }))
    .filter((entry) => entry.available > 0)
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function loadCollection(profileId: string, signal: AbortSignal) {
  const response = await fetch('/api/necromunda/collection', {
    cache: 'no-store',
    signal,
    headers: { 'content-type': 'application/json', 'x-depot-profile-id': profileId }
  });
  if (!response.ok) throw new Error('Collection unavailable for suggestions.');
  const value: unknown = await response.json();
  if (!value || typeof value !== 'object' || !Array.isArray((value as { items?: unknown }).items))
    throw new Error('Collection unavailable for suggestions.');
  return value as NecromundaCollectionResponse;
}

export function CollectionFighterHints({
  profileId,
  house,
  roster
}: {
  profileId: string;
  house: string;
  roster: Fighter[];
}) {
  const [collection, setCollection] = useState<NecromundaCollectionResponse>();
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    setCollection(undefined);
    setError('');
    loadCollection(profileId, controller.signal)
      .then(setCollection)
      .catch((cause: unknown) => {
        if (!controller.signal.aborted)
          setError(cause instanceof Error ? cause.message : 'Collection unavailable for suggestions.');
      });
    return () => controller.abort();
  }, [profileId]);

  if (error)
    return (
      <Alert variant="warning" title="Collection suggestions unavailable">
        <p className="text-sm">{error} You can still add a fighter manually.</p>
      </Alert>
    );
  if (!collection) return <Loader className="mx-auto my-2" />;

  const entries = ownedFighterAvailability(collection.items, roster, house);
  if (!entries.length) return null;
  return (
    <Card padding="sm" className="grid gap-1.5" data-testid="collection-fighter-hints">
      <h3 className="font-bold text-foreground">Owned fighter suggestions</h3>
      <p className="text-xs text-muted">
        Exact collection records for {house}; active roster fighters are already reserved. These
        are suggestions only—confirm the preset, edition and loadout before saving.
      </p>
      <ul className="grid gap-1 text-sm" aria-label="Available owned fighters">
        {entries.map((entry) => (
          <li key={entry.name} className="flex items-center justify-between gap-2">
            <span className="font-medium"><Glyph kind="fighter" name={entry.name} /> {entry.name}</span>
            <span className="text-muted">
              {entry.available} available · {entry.owned} owned · {entry.used} active in roster
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
