import type { depot } from '@depot/core';
import { passengerIssue, type Plan } from './passengers';

/**
 * Move a squad or a selected group of its models between transports.
 * `keys === undefined` denotes the whole squad, so the resulting assignment
 * deliberately omits a model list and continues to cover models added later.
 * Passing null as the destination disembarks the selected models.
 *
 * The helper is intentionally pure. Callers can hand its result to the roster
 * context and keep battle casualties in their separate local state.
 */
export function movePassengers(
  plan: Plan,
  unitId: string,
  keys: string[] | undefined,
  transportId: string | null
): depot.TransportAssignment[] | null {
  const passenger = plan.byId.get(unitId);
  if (!passenger) return null;

  const modelKeys = passenger.models.map(({ key }) => key);
  const requested = keys === undefined ? modelKeys : [...new Set(keys)];
  if (keys !== undefined && (!requested.length || requested.some((key) => !modelKeys.includes(key)))) {
    return null;
  }

  if (transportId !== null) {
    const draft = new Map(
      plan.rides.filter(({ carrier }) => carrier.id === transportId)
        .map(({ passenger, selected }) => [passenger.id, selected])
    );
    const aboard = draft.get(unitId);
    if (aboard && requested.every((key) => aboard.includes(key))) return null;
    draft.set(unitId, [...new Set([...(aboard ?? []), ...requested])]);
    if (passengerIssue(plan, transportId, draft)) return null;
  }

  const selected = new Set(requested);
  const next: depot.TransportAssignment[] = [];
  for (const { ride } of plan.rides) {
    if (ride.unitId !== unitId) {
      next.push(ride.models ? { ...ride, models: [...ride.models] } : ride);
      continue;
    }
    if (keys === undefined) continue;
    // A whole-squad ride must be expanded when only some models leave it.
    // This keeps the unselected models in their original transport.
    const remaining = (ride.models ?? modelKeys).filter((key) => !selected.has(key));
    if (remaining.length) next.push({ ...ride, models: remaining });
  }

  if (transportId !== null) {
    const existing = next.find((ride) => ride.transportId === transportId && ride.unitId === unitId);
    if (existing) {
      if (!existing.models || keys === undefined) return null;
      existing.models = [...new Set([...existing.models, ...requested])];
    } else {
      next.push({
        transportId,
        unitId,
        ...(keys === undefined ? {} : { models: requested })
      });
    }
  }
  return next.length ? next : [];
}
