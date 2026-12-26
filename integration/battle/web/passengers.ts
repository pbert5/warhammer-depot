import type { depot } from '@depot/core';
import { hasExactKeyword } from '@depot/core/utils/datasheets';
import {
  carrierChain,
  getUnitAttachmentEligibility,
  normalizeTransportAssignments,
  rosterUnitLabel
} from '@depot/core/utils/roster';
import type { BattleUnit } from './attacks';
import { transportIssue } from './transport-rules';

export function transportPlan(roster: depot.Roster, squads: BattleUnit[]) {
  const entries = squads.map(({ unit, models }) => ({
    id: unit.id,
    label: rosterUnitLabel(roster.units, unit.id),
    sheet: unit.datasheet,
    bodyguard: roster.units.find((target) => target.id === unit.attachedToUnitId)?.datasheet,
    equipment: unit.selectedWargear.map(({ name }) => name),
    carrier:
      Boolean(unit.datasheet.transport?.trim()) ||
      hasExactKeyword(unit.datasheet, 'Transport') ||
      hasExactKeyword(unit.datasheet, 'Dedicated Transport'),
    models
  }));
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  const rides = (normalizeTransportAssignments(roster.transports, roster.units) ?? []).flatMap(
    (ride) => {
      const passenger = byId.get(ride.unitId);
      const carrier = byId.get(ride.transportId);
      if (!passenger || !carrier) return [];
      const keys = passenger.models.map(({ key }) => key);
      const picked = ride.models;
      const selected = picked ? keys.filter((key) => picked.includes(key)) : keys;
      if (ride.models && !selected.length) return [];
      return [{ passenger, carrier, selected, ride }];
    }
  );
  const links = [
    ...rides.map(({ ride }) => ride),
    ...roster.units.flatMap(({ id, attachedToUnitId }) =>
      attachedToUnitId ? [{ unitId: id, transportId: attachedToUnitId }] : []
    )
  ];
  return { roster, entries, byId, rides, links };
}

export type Plan = ReturnType<typeof transportPlan>;
export type Entry = Plan['entries'][number];

export function excludedPassengers(plan: Plan, id: string) {
  return carrierChain(plan.links, id);
}

export function attachmentTargets(plan: Plan, unitId: string) {
  const leader = plan.roster.units.find((unit) => unit.id === unitId);
  if (!leader?.datasheet.leaders.length) return [];
  return plan.entries.filter(
    ({ id }) =>
      id !== leader.attachedToUnitId &&
      getUnitAttachmentEligibility(plan.roster, unitId, id).eligible &&
      !excludedPassengers(plan, id).has(unitId)
  );
}

// Validate the final manifest, counting transferred models only once.
export function passengerIssue(plan: Plan, transportId: string, draft: Map<string, string[]>) {
  const carrier = plan.byId.get(transportId);
  if (!carrier?.carrier) return 'Choose a transport.';
  if (!draft.size) return;
  const excluded = excludedPassengers(plan, transportId);
  const passengers = [];
  for (const [id, selected] of draft) {
    const passenger = plan.byId.get(id);
    if (!passenger || excluded.has(id))
      return 'A unit cannot ride inside itself or its passengers.';
    if (
      (!selected.length && passenger.models.length) ||
      new Set(selected).size !== selected.length ||
      selected.some((key) => !passenger.models.some((model) => model.key === key))
    )
      return 'Choose models from the current unit.';
    passengers.push({ passenger, selected });
  }
  return transportIssue(carrier, passengers);
}

// Keep unselected models in their original vehicle, even after selecting and undoing a move.
export function replacePassengers(plan: Plan, transportId: string, draft: Map<string, string[]>) {
  const issue = passengerIssue(plan, transportId, draft);
  if (issue) throw new Error(issue);
  const next: depot.TransportAssignment[] = [];
  for (const { ride, selected } of plan.rides) {
    if (ride.transportId === transportId) continue;
    const moved = draft.get(ride.unitId);
    if (!moved) next.push(ride.models ? { ...ride, models: selected } : ride);
    else {
      const remaining = selected.filter((key) => !moved.includes(key));
      if (remaining.length) next.push({ ...ride, models: remaining });
    }
  }
  for (const [unitId, keys] of draft) {
    const passenger = plan.byId.get(unitId)!;
    next.push({
      transportId,
      unitId,
      ...(keys.length === passenger.models.length ? {} : { models: keys })
    });
  }
  return next;
}
