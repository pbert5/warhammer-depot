import { useCallback } from 'react';
import type { depot } from '@depot/core';
import { COLLECTION_UNIT_STATES } from '@depot/core/utils/collection';
import { CollectionPointEstimate } from '@/components/shared/collection-point-estimate';
import { useFactionsContext } from '@/contexts/factions/context';
import { COLLECTION_STATE_META } from '@/utils/collection';
import {
  collectionPointsDatasheetKey,
  estimateConfiguredUnits,
  estimateDepotInventory,
  groupInventoryForEstimate
} from './collection-points';

const states = COLLECTION_UNIT_STATES.map((value) => ({
  value,
  label: COLLECTION_STATE_META[value].label
}));

export function DepotCollectionPointEstimate({ collection }: { collection: depot.Collection }) {
  const { getDatasheet, getFactionManifest } = useFactionsContext();
  const load = useCallback(
    async (state: string) => {
      const configured = collection.items.filter((item) => state === 'all' || item.state === state);
      const inventory = (collection.inventory ?? []).filter(
        (lot) => state === 'all' || lot.state === state
      );
      const groups = groupInventoryForEstimate(inventory);
      const configuredCounts = new Map<string, number>();
      for (const { datasheet } of configured) {
        const key = collectionPointsDatasheetKey(datasheet);
        configuredCounts.set(key, (configuredCounts.get(key) ?? 0) + 1);
      }

      const factions = [...new Set(groups.map(({ reference }) => reference.factionSlug))];
      const manifests = new Map(
        await Promise.all(
          factions.map(async (faction) => [faction, await getFactionManifest(faction)] as const)
        )
      );
      const loose = await Promise.all(
        groups.map(async (group) => {
          const { factionSlug, id } = group.reference;
          const manifest = manifests.get(factionSlug);
          const sheet = manifest?.datasheets.some((entry) => entry.id === id)
            ? await getDatasheet(factionSlug, id)
            : null;
          const key = collectionPointsDatasheetKey(group.reference);
          const estimate = estimateDepotInventory(group, sheet, configuredCounts.get(key));
          return sheet
            ? {
                ...estimate,
                href: `/faction/${sheet.factionSlug}/datasheet/${sheet.slug}`
              }
            : estimate;
        })
      );
      return [...estimateConfiguredUnits(configured), ...loose].sort((a, b) =>
        a.name.localeCompare(b.name)
      );
    },
    [collection, getDatasheet, getFactionManifest]
  );

  return (
    <CollectionPointEstimate
      load={load}
      states={states}
      className="self-start"
      description="Configured units use their saved sizes and equipment. Loose models use base prices from the Warhammer 40,000 catalogue. The estimate fits as many models as possible into listed sizes and favors fewer units. Check composition, equipment and army restrictions when building a roster."
    />
  );
}
