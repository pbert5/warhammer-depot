import type { RosterUnit, TransportAssignment } from '../types/depot.js';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

// Some carriers can themselves be transported. Walk upwards to avoid circular rides.
export function carrierChain(rides: TransportAssignment[], id: string) {
  const chain = new Set([id]);
  for (const unitId of chain) {
    for (const ride of rides) {
      if (ride.unitId === unitId) chain.add(ride.transportId);
    }
  }
  return chain;
}

/** Keep transport annotations permissive for old saves, but never retain malformed references. */
export const normalizeTransportAssignments = (
  transports: unknown,
  units: readonly Pick<RosterUnit, 'id'>[]
): TransportAssignment[] | undefined => {
  if (!Array.isArray(transports)) return undefined;
  const unitIds = new Set(units.map((unit) => unit.id));
  const occupiedModels = new Map<string, Set<string>>();
  const wholeSquads = new Set<string>();
  const normalized: TransportAssignment[] = [];
  for (const value of transports) {
    if (
      !isRecord(value) ||
      typeof value.transportId !== 'string' ||
      typeof value.unitId !== 'string'
    )
      continue;
    const transportId = value.transportId.trim();
    const unitId = value.unitId.trim();
    if (!transportId || !unitId || !unitIds.has(transportId) || !unitIds.has(unitId)) continue;
    if (carrierChain(normalized, transportId).has(unitId)) continue;
    // Split squads may use multiple rides, but model keys may not overlap.
    const hasModels = Object.prototype.hasOwnProperty.call(value, 'models');
    const rawModels = value.models;
    if (hasModels && !Array.isArray(rawModels)) continue;
    const models = Array.isArray(rawModels)
      ? [
          ...new Set(
            rawModels
              .filter(
                (model): model is string => typeof model === 'string' && model.trim().length > 0
              )
              .map((model) => model.trim())
          )
        ]
      : [];
    if (hasModels && models.length === 0) continue;
    if (wholeSquads.has(unitId)) continue;
    const occupied = occupiedModels.get(unitId) ?? new Set<string>();
    if (!models.length && occupied.size) continue;
    if (models.some((model) => occupied.has(model))) continue;
    models.forEach((model) => occupied.add(model));
    occupiedModels.set(unitId, occupied);
    if (!models.length) wholeSquads.add(unitId);
    const existing = normalized.find(
      (ride) => ride.unitId === unitId && ride.transportId === transportId
    );
    if (existing?.models) existing.models.push(...models);
    else normalized.push({ transportId, unitId, ...(models.length ? { models } : {}) });
  }
  return normalized.length ? normalized : undefined;
};
