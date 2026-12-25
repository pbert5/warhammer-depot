import index from './asset-index.json';

export type UnitAsset = {
  id: string;
  faction: string;
  unit: string;
  role: string;
  wargear: string | null;
  photo: string;
  file?: string;
  thumbnail?: string;
  box: [number, number, number, number] | null;
  ordinal: number;
};

type AssetIndex = { version: 1; assets: UnitAsset[]; roles: Record<string, string[]> };
export const unitAssetIndex = index as unknown as AssetIndex;

export const assetsById = new Map(unitAssetIndex.assets.map((asset) => [asset.id, asset]));
export function assetsForRole(faction: string, unit: string, role: string): UnitAsset[] {
  const key = `${faction}/${unit}/${role}`;
  return (unitAssetIndex.roles[key] ?? [])
    .map((id) => assetsById.get(id))
    .filter(Boolean) as UnitAsset[];
}

export function assetForRole(
  faction: string,
  unit: string,
  role: string,
  wargear?: string
): UnitAsset | undefined {
  const assets = assetsForRole(faction, unit, role);
  return (
    (wargear
      ? assets.find((asset) => asset.wargear?.toLowerCase() === wargear.toLowerCase())
      : undefined) ?? assets[0]
  );
}
