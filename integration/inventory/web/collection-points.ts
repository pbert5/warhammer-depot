import type { depot } from '@depot/core';
import {
  getCostBracketRange,
  hasNumericCost,
  selectableModelCosts,
  unitPoints
} from '@depot/core/utils/model-costs';
import type { CollectionPointsRow } from '@/components/shared/collection-point-estimate';

type InventoryGroup = { reference: depot.DatasheetRef; quantity: number };
type EstimateGroup = CollectionPointsRow['groups'][number];

export const collectionPointsDatasheetKey = (
  reference: Pick<depot.DatasheetRef, 'factionSlug' | 'id'>
) => JSON.stringify([reference.factionSlug, reference.id]);

export function groupInventoryForEstimate(lots: depot.InventoryLot[]): InventoryGroup[] {
  const groups = new Map<string, InventoryGroup>();
  for (const lot of lots) {
    const key = collectionPointsDatasheetKey(lot.datasheet);
    const group = groups.get(key) ?? { reference: lot.datasheet, quantity: 0 };
    group.quantity += lot.quantity;
    groups.set(key, group);
  }
  return [...groups.values()].sort((a, b) => a.reference.name.localeCompare(b.reference.name));
}

// Datasheets publish both generic sizes and named compositions, such as
// “1 Sword Brother, 4 Neophytes, 5 Initiates”. Add-on prices start with “+”.
function listedSize(description: string): number | null {
  let size = 0;
  for (const part of description.split(',')) {
    const count = Number(part.trim().match(/^(\d+)\s+\p{L}[\p{L}\s'’-]*$/u)?.[1]);
    if (!count) return null;
    size += count;
  }
  return size <= 500 ? size : null;
}

// The most compact arrangement that uses as many owned models as possible.
// A minimum-unit solution has fewer than `largest` smaller units. Among any
// `largest` smaller units a consecutive subset sums to a multiple of `largest`
// and can be replaced by fewer large units. That leaves a bounded tail to solve.
function fitUnits(quantity: number, sizes: number[]) {
  const largest = sizes[0];
  const bulk = Math.max(0, Math.floor(quantity / largest) - largest);
  const remainder = quantity - bulk * largest;
  const unitCounts = new Array<number>(remainder + 1).fill(Infinity);
  const selectedSize = new Array<number>(remainder + 1).fill(0);
  unitCounts[0] = 0;

  for (let count = 1; count <= remainder; count++) {
    for (const size of sizes) {
      if (size > count || unitCounts[count - size] + 1 >= unitCounts[count]) continue;
      unitCounts[count] = unitCounts[count - size] + 1;
      selectedSize[count] = size;
    }
  }

  const quantities = new Map<number, number>();
  if (bulk) quantities.set(largest, bulk);
  let used = remainder;
  while (used > 0 && selectedSize[used] === 0) used--;
  while (used > 0) {
    const size = selectedSize[used];
    quantities.set(size, (quantities.get(size) ?? 0) + 1);
    used -= size;
  }
  return quantities;
}

function addGroup(groups: EstimateGroup[], quantity: number, label: string, pointsEach: number) {
  const existing = groups.find((group) => group.label === label && group.pointsEach === pointsEach);
  if (existing) existing.quantity += quantity;
  else groups.push({ quantity, label, pointsEach });
}

export function estimateDepotInventory(
  { reference, quantity }: InventoryGroup,
  sheet: depot.Datasheet | null,
  configuredCount = 0
): CollectionPointsRow {
  const row: CollectionPointsRow = {
    key: collectionPointsDatasheetKey(reference),
    name: sheet?.name ?? reference.name,
    owned: quantity,
    groups: [],
    uncounted: quantity
  };
  if (!sheet) return { ...row, note: 'Datasheet unavailable.' };

  const options = selectableModelCosts(sheet.modelCosts).flatMap((cost) => {
    const label = cost.description.trim();
    const size = listedSize(label);
    const points = Number(cost.cost);
    const [first, last] = getCostBracketRange(cost.section);
    return size && Number.isSafeInteger(points) ? [{ label, size, points, first, last }] : [];
  });
  if (!options.length) return { ...row, note: 'No unit size with catalogue points.' };

  options.sort((a, b) => b.size - a.size || a.points - b.points);
  const sizes = [...new Set(options.map((option) => option.size))];
  const quantities = fitUnits(quantity, sizes);
  let ordinal = configuredCount + 1;
  for (const size of sizes) {
    const choices = options.filter((option) => option.size === size);
    const changes = [...new Set(choices.flatMap(({ first, last }) => [first, last + 1]))].sort(
      (a, b) => a - b
    );
    let left = quantities.get(size) ?? 0;
    while (left > 0) {
      const next = changes.find((change) => change > ordinal) ?? Infinity;
      const quantity = Math.min(left, next - ordinal);
      const choice = choices.find(({ first, last }) => first <= ordinal && ordinal <= last);
      if (choice) {
        addGroup(row.groups, quantity, choice.label, choice.points);
        row.uncounted -= size * quantity;
      } else {
        row.note = 'Catalogue points are unavailable for some unit copies.';
      }
      ordinal += quantity;
      left -= quantity;
    }
  }
  if (!quantities.size) row.note = `Smallest listed size is ${sizes.at(-1)} models.`;
  return row;
}

export function estimateConfiguredUnits(items: depot.CollectionUnit[]): CollectionPointsRow[] {
  const bySheet = new Map<string, { row: CollectionPointsRow; units: number }>();
  for (const item of items) {
    const key = `configured:${collectionPointsDatasheetKey(item.datasheet)}`;
    const label = item.modelCost.description.trim() || 'Saved size';
    const size = listedSize(label) ?? 1;
    const entry = bySheet.get(key) ?? {
      units: 0,
      row: { key, name: item.datasheet.name, owned: 0, groups: [], uncounted: 0 }
    };
    entry.units++;
    entry.row.owned += size;
    if (hasNumericCost(item.modelCost.cost)) addGroup(entry.row.groups, 1, label, unitPoints(item));
    else entry.row.uncounted += size;
    bySheet.set(key, entry);
  }

  return [...bySheet.values()]
    .map(({ row, units }) => ({
      ...row,
      note: `Configured ${units === 1 ? 'unit' : 'units'}.${
        row.uncounted ? ' Saved points unavailable for some models.' : ''
      }`
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
