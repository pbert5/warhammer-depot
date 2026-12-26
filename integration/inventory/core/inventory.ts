import type {
  CollectionUnitState,
  DatasheetRef,
  InventoryLot,
  WargearRef
} from '../types/depot.js';
import { createId } from './id.js';

const isPositiveInteger = (value: number): boolean => Number.isSafeInteger(value) && value > 0;

const validState = (value: unknown): value is CollectionUnitState =>
  value === 'sprue' || value === 'built' || value === 'battle-ready' || value === 'parade-ready';

const validEquipment = (value: unknown): value is WargearRef[] =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      item &&
      typeof item === 'object' &&
      typeof item.id === 'string' &&
      typeof item.name === 'string'
  );

const validDatasheetRef = (value: unknown): value is DatasheetRef => {
  if (!value || typeof value !== 'object') return false;
  const ref = value as Partial<DatasheetRef>;
  return (
    typeof ref.id === 'string' &&
    typeof ref.slug === 'string' &&
    typeof ref.name === 'string' &&
    typeof ref.factionSlug === 'string'
  );
};

export const isInventoryLot = (value: unknown): value is InventoryLot => {
  if (!value || typeof value !== 'object') return false;
  const lot = value as Partial<InventoryLot>;
  return (
    typeof lot.id === 'string' &&
    validDatasheetRef(lot.datasheet) &&
    isPositiveInteger(lot.quantity ?? 0) &&
    validState(lot.state) &&
    typeof lot.role === 'string' &&
    (lot.details === undefined || typeof lot.details === 'string') &&
    (lot.loadout === null || typeof lot.loadout === 'string') &&
    validEquipment(lot.equipment)
  );
};

export const validateInventoryLot = (lot: Omit<InventoryLot, 'id'> | InventoryLot): void => {
  if (!validDatasheetRef(lot.datasheet))
    throw new Error('Inventory requires a datasheet reference.');
  if (!isPositiveInteger(lot.quantity))
    throw new Error('Inventory quantity must be a positive whole number.');
  if (!validState(lot.state)) throw new Error('Inventory has an invalid hobby state.');
  if (lot.details !== undefined && typeof lot.details !== 'string')
    throw new Error('Invalid model details.');
  if (typeof lot.role !== 'string' || (lot.loadout !== null && typeof lot.loadout !== 'string')) {
    throw new Error('Inventory has an invalid model type or loadout.');
  }
  if (!validEquipment(lot.equipment))
    throw new Error('Inventory equipment must be a list of references.');
};

const lotKey = (lot: Omit<InventoryLot, 'id'>): string =>
  JSON.stringify([
    lot.datasheet.factionSlug,
    lot.datasheet.id,
    lot.role,
    lot.details ?? '',
    lot.loadout,
    lot.state,
    lot.equipment.map(({ id }) => id).sort()
  ]);

const copyLot = (lot: InventoryLot): InventoryLot => ({
  ...lot,
  datasheet: {
    id: lot.datasheet.id,
    slug: lot.datasheet.slug,
    name: lot.datasheet.name,
    factionSlug: lot.datasheet.factionSlug
  },
  equipment: lot.equipment.map(({ id, name }) => ({ id, name }))
});

export const normalizeInventoryLots = (lots: unknown): InventoryLot[] => {
  if (lots === undefined) return [];
  if (!Array.isArray(lots)) throw new Error('Collection inventory must be an array.');
  const normalized = lots.map((lot) => {
    if (!isInventoryLot(lot)) throw new Error('Collection contains an invalid inventory lot.');
    return copyLot(lot);
  });
  if (new Set(normalized.map((lot) => lot.id)).size !== normalized.length) {
    throw new Error('Collection contains duplicate inventory lot ids.');
  }
  return normalized;
};

export const addModels = (
  lots: InventoryLot[],
  input: Omit<InventoryLot, 'id'>
): InventoryLot[] => {
  validateInventoryLot(input);
  const key = lotKey(input);
  const existing = lots.find((lot) => lotKey(lot) === key);
  if (existing) {
    if (existing.quantity > Number.MAX_SAFE_INTEGER - input.quantity) {
      throw new Error('Inventory quantity is too large.');
    }
    return lots.map((lot) =>
      lot === existing ? { ...lot, quantity: lot.quantity + input.quantity } : lot
    );
  }
  return [...lots, copyLot({ ...input, id: createId() })];
};

export const removeModels = (
  lots: InventoryLot[],
  id: string,
  quantity: number
): InventoryLot[] => {
  if (!isPositiveInteger(quantity))
    throw new Error('Removal quantity must be a positive whole number.');
  const source = lots.find((lot) => lot.id === id);
  if (!source) throw new Error('Inventory lot was not found.');
  if (quantity > source.quantity)
    throw new Error('Cannot remove more models than the lot contains.');
  return lots.flatMap((lot) =>
    lot.id !== id
      ? [lot]
      : lot.quantity === quantity
        ? []
        : [{ ...lot, quantity: lot.quantity - quantity }]
  );
};

export const moveModels = (
  lots: InventoryLot[],
  id: string,
  quantity: number,
  target: Omit<InventoryLot, 'id' | 'quantity' | 'datasheet'> & { datasheet?: InventoryLot['datasheet'] }
): InventoryLot[] => {
  if (!isPositiveInteger(quantity))
    throw new Error('Move quantity must be a positive whole number.');
  const source = lots.find((lot) => lot.id === id);
  if (!source) throw new Error('Inventory lot was not found.');
  if (quantity > source.quantity) throw new Error('Cannot move more models than the lot contains.');
  const remaining = removeModels(lots, id, quantity);
  return addModels(remaining, {
    datasheet: target.datasheet ?? source.datasheet,
    quantity,
    state: target.state,
    role: target.role,
    details: target.details ?? source.details,
    loadout: target.loadout,
    equipment: target.equipment
  });
};
