import type { Roster, RosterUnit, TransportAssignment } from '../types/depot.js';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Keep transport annotations permissive for old saves, but never retain malformed references. */
export const normalizeTransportAssignments = (
  transports: unknown,
  units: readonly Pick<RosterUnit, 'id'>[]
): TransportAssignment[] | undefined => {
  if (!Array.isArray(transports)) return undefined;
  const unitIds = new Set(units.map((unit) => unit.id));
  const assignedModels = new Map<string, Set<string>>();
  const carriersByPassenger = new Map<string, Set<string>>();
  const wholeUnits = new Set<string>();
  const normalized: TransportAssignment[] = [];
  for (const value of transports) {
    if (
      !isRecord(value) ||
      typeof value.transportId !== 'string' ||
      typeof value.unitId !== 'string'
    ) continue;
    const transportId = value.transportId.trim();
    const unitId = value.unitId.trim();
    if (!transportId || !unitId || !unitIds.has(transportId) || !unitIds.has(unitId) || transportId === unitId) continue;
    const carriers = carriersByPassenger.get(unitId) ?? new Set<string>();
    if (wholeUnits.has(unitId) || carriers.has(transportId)) continue;

    // Ignore cycles even if the annotations came from a hand-written import.
    const carrierChain = new Set([transportId]);
    for (const carrier of carrierChain) {
      carriersByPassenger.get(carrier)?.forEach((ancestor) => carrierChain.add(ancestor));
    }
    if (carrierChain.has(unitId)) continue;

    const rawModels = value.models;
    const alreadyAssigned = assignedModels.get(unitId) ?? new Set<string>();
    if (rawModels === undefined && alreadyAssigned.size > 0) continue;
    if (rawModels !== undefined && !Array.isArray(rawModels)) continue;
    const models = Array.isArray(rawModels)
      ? [...new Set(rawModels.filter((model): model is string => typeof model === 'string').map((model) => model.trim()))]
          .filter((model) => model && !alreadyAssigned.has(model))
      : [];
    if (Array.isArray(rawModels) && models.length === 0) continue;
    if (models.length === 0) wholeUnits.add(unitId);
    models.forEach((model) => alreadyAssigned.add(model));
    assignedModels.set(unitId, alreadyAssigned);
    carriers.add(transportId);
    carriersByPassenger.set(unitId, carriers);
    normalized.push({ transportId, unitId, ...(models.length ? { models } : {}) });
  }
  return normalized.length ? normalized : undefined;
};

export const cleanTransportReferences = (roster: Roster, removedUnitId: string): Roster => ({
  ...roster,
  transports: normalizeTransportAssignments(
    roster.transports?.filter(({ transportId, unitId }) => transportId !== removedUnitId && unitId !== removedUnitId),
    roster.units.filter((unit) => unit.id !== removedUnitId)
  )
});
