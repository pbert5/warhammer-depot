import type { depot } from '@depot/core';
import { hasExactKeyword } from '@depot/core/utils/datasheets';
import { normalizeTransportAssignments, rosterUnitLabel } from '@depot/core/utils/roster';
import type { BattleUnit } from './attacks';

export function transportPlan(roster: depot.Roster, squads: BattleUnit[]) {
  const entries = squads.map(({ unit, models }) => ({
    id: unit.id,
    label: rosterUnitLabel(roster.units, unit.id),
    sheet: unit.datasheet,
    carrier: Boolean(unit.datasheet.transport?.trim()) ||
      hasExactKeyword(unit.datasheet, 'Transport') || hasExactKeyword(unit.datasheet, 'Dedicated Transport'),
    models
  }));
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const rides = (normalizeTransportAssignments(roster.transports, roster.units) ?? []).flatMap((ride) => {
    const passenger = byId.get(ride.unitId);
    const carrier = byId.get(ride.transportId);
    if (!passenger || !carrier) return [];
    const keys = passenger.models.map(({ key }) => key);
    const selected = ride.models ? keys.filter((key) => ride.models!.includes(key)) : keys;
    if (ride.models && !selected.length) return [];
    return [{ passenger, carrier, selected, ride }];
  });
  return { entries, byId, rides };
}

export type Plan = ReturnType<typeof transportPlan>;
export type Entry = Plan['entries'][number];

// A transport can itself ride in another transport. Exclude its entire chain of carriers.
export function carrierChain(plan: Plan, id: string) {
  const chain = new Set([id]);
  for (const unitId of chain) {
    for (const { ride } of plan.rides) {
      if (ride.unitId === unitId) chain.add(ride.transportId);
    }
  }
  return chain;
}

// Keep unselected models in their original vehicle, even after selecting and undoing a move.
export function replacePassengers(plan: Plan, transportId: string, draft: Map<string, string[]>) {
  const next: depot.TransportAssignment[] = [];
  for (const { ride, selected } of plan.rides) {
    if (ride.transportId === transportId) continue;
    const moved = draft.get(ride.unitId);
    if (!moved) next.push(ride);
    else {
      const remaining = selected.filter((key) => !moved.includes(key));
      if (remaining.length) next.push({ ...ride, models: remaining });
    }
  }
  for (const [unitId, keys] of draft) {
    const passenger = plan.byId.get(unitId)!;
    next.push({ transportId, unitId, ...(keys.length === passenger.models.length ? {} : { models: keys }) });
  }
  return next;
}
