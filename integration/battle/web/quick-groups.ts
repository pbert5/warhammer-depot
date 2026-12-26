import type { depot } from '@depot/core';
import type { Plan } from './passengers';

export function quickGroups(roster: depot.Roster, plan: Plan, order: string[]) {
  const parent = new Map<string, string>();
  const attached = new Map<string, string>();
  const partial = plan.rides.filter(({ passenger, selected }) => selected.length < passenger.models.length);
  // A split squad keeps one main tile. Its individual passengers are linked under each vehicle.
  for (const { passenger, carrier, selected } of plan.rides) {
    if (selected.length === passenger.models.length) parent.set(passenger.id, carrier.id);
  }
  for (const { id, attachedToUnitId: target } of roster.units) {
    if (!target || !plan.byId.has(target)) continue;
    attached.set(id, target);
    if (parent.has(id)) continue;
    // Imported attachments can point back through another attachment or a transport.
    let ancestor: string | undefined = target;
    while (ancestor && ancestor !== id) ancestor = parent.get(ancestor);
    if (!ancestor) parent.set(id, target);
  }
  const ids = plan.entries.slice().sort((a, b) => a.sheet.name.localeCompare(b.sheet.name))
    .map(({ id }) => id);
  const sorted = [...new Set([...order.filter(id => plan.byId.has(id)), ...ids])];
  const children = (id?: string) => sorted.filter(key => parent.get(key) === id);
  return { sorted, children, attached, partial, parent };
}

export function readOrder(key: string): string[] {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(saved)) return saved.filter(id => typeof id === 'string');
  } catch {
    // Unavailable storage or malformed preferences fall back to alphabetical order.
  }
  return [];
}
