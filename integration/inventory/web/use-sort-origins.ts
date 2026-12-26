import type { depot } from '@depot/core';
import { inventoryOptions } from '@depot/core/utils/collection';
import { useFactionsContext } from '@/contexts/factions/context';
import { useSettingsContext } from '@/contexts/settings/context';
import useAsync from '@/hooks/use-async';
import { modelName, type ModelOrigin } from './model-identity';

export default function useSortOrigins(source: depot.InventoryLot) {
  const { getDatasheet, getFactionManifest } = useFactionsContext();
  const { settings: { showLegends, showForgeWorld } } = useSettingsContext();
  const { datasheet: ref, role } = source;
  const { data, loading } = useAsync(async () => {
    // Always retain the saved origin, even when legacy units are hidden.
    const sheet = await getDatasheet(ref.factionSlug, ref.id);
    if (!sheet || !role) return { sheet };
    const manifest = await getFactionManifest(ref.factionSlug);
    const others = await Promise.all((manifest?.datasheets ?? [])
      .filter((item) => item.id !== ref.id)
      .map((item) => getDatasheet(ref.factionSlug, item.id)));
    const wanted = modelName(ref, role);
    const origins: ModelOrigin[] = [];
    for (const candidate of [sheet, ...others]) {
      if (!candidate) continue;
      if (candidate !== sheet && ((!showLegends && candidate.isLegends) ||
          (!showForgeWorld && candidate.isForgeWorld))) continue;
      for (const option of inventoryOptions(candidate)) {
        if (modelName(candidate, option.role) === wanted) {
          origins.push({ sheet: candidate, role: option.role });
        }
      }
    }
    origins.sort((a, b) => a.sheet.name.localeCompare(b.sheet.name));
    return { sheet, origins: origins.length > 1 ? origins : undefined };
  }, [getDatasheet, getFactionManifest, ref, role, showLegends, showForgeWorld]);
  return { sheet: data?.sheet, origins: data?.origins, loading };
}
