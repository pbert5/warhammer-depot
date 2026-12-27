import { modelRole, modelWounds } from './attacks';
import type { Entry } from './passengers';

type Passenger = { passenger: Entry; selected: string[] };

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/^the\s+/, '')
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
const alternatives = (text: string) =>
  text
    .split(/[,/]|\b(?:and|or)\b/i)
    .map((term) => normalize(term.replace(/\bmodels?\b|^\s*the\s+|that can/gi, '')))
    .filter(Boolean);

// Match complete keywords in sequence (e.g. "Astra Militarum Infantry"), never
// fragments of a name. Model-specific keywords must belong to the selected role.
function traits(entry: Entry, key: string) {
  const role = normalize(modelRole(key));
  const terms = entry.sheet.keywords
    .filter(({ model }) => !model || ['all models', role, role + 's'].includes(normalize(model)))
    .map(({ keyword }) => normalize(keyword));
  terms.push(role, normalize(entry.sheet.name), normalize(entry.sheet.factionSlug));
  function matches(phrase: string): boolean {
    return terms.some(
      (term) =>
        term &&
        (phrase === term ||
          phrase === term.replace(/s$/, '') ||
          (phrase.startsWith(term + ' ') && matches(phrase.slice(term.length + 1))))
    );
  }
  return matches;
}

function parseRule(carrier: Entry) {
  const rule = (carrier.sheet.transport ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const capacity = rule.match(/capacity of (?:all of the following: )?([^.]+)/i)?.[1] ?? '';
  const only = rule.match(/(?:from the following units?:|can only transport) ([^.]+)/i)?.[1];
  const extra = rule.match(/can (also|instead) transport (?:up to )?([^.]+)/i);
  // The Custodes carrier lists three alternative Dreadnoughts in one shared bay.
  const reduced = extra?.[2].match(
    /^1 (.+); while doing so, its transport capacity is reduced to (\d+)/i
  );
  const extraCapacity = reduced
    ? '1 ' + reduced[1].replace(/\b1 /g, '') + ' model'
    : (extra?.[2] ?? '');
  const spaces = [
    ...(capacity.split(/ from the following/i)[0] + ' ' + extraCapacity).matchAll(
      /(\d+) (?:([^().\d]+?) )?(models?|units?)\b(?: with a Wounds characteristic of (\d+) or less)?/gi
    )
  ].map(([, count, filter, kind, wounds]) => ({
    count: Number(count),
    allowed: alternatives(only ?? filter ?? ''),
    unit: /^unit/i.test(kind),
    maxWounds: Number(wounds),
    used: 0
  }));
  const equipment = rule.match(/equipped with a (.+?), it has a transport capacity of (\d+)/i);
  if (
    spaces.length &&
    equipment &&
    carrier.equipment.some((item) => normalize(item) === normalize(equipment[1]))
  ) {
    spaces[0].count = Number(equipment[2]);
  }
  const banned =
    rule.match(/cannot transport ([^.(]+)/i)?.[1] ?? rule.match(/\(excluding ([^)]+)/i)?.[1] ?? '';
  const exception = rule.match(/cannot transport [^.(]+\((?:excluding|except for) ([^)]+)/i)?.[1];
  const weights = [
    ...rule.matchAll(/(?:each |\. )([^.;]+?) takes (?:up )?the space of (\d+) models/gi)
  ].map(([, term, size]) => ({
    terms: alternatives(term.replace(/^each /i, '')),
    size: Number(size)
  }));
  return {
    rule,
    spaces,
    weights,
    banned: alternatives(banned),
    exception,
    reduced: Number(reduced?.[2]),
    names: only && alternatives(only),
    exclusive: /\bor \d+ /i.test(capacity) || extra?.[1] === 'instead'
  };
}

export function transportCapacity(carrier: Entry, passengers: Passenger[]): string {
  const rule = parseRule(carrier);
  if (loadPassengers(rule, carrier, passengers)) return 'Capacity unavailable';
  const { spaces, exclusive } = rule;
  const bays = exclusive && spaces.some(space => space.used) ? spaces.filter(space => space.used) : spaces;
  return bays.map(({ allowed, count, used, unit }) => {
    const label = spaces.length > 1 ? (allowed.join('/') || 'Bay') + ' · ' : '';
    return label + `${used}/${count} ${unit ? 'units ' : ''}used · ${Math.max(0, count - used)} left`;
  }).join(exclusive ? ' or ' : ' · ');
}

export function transportIssue(carrier: Entry, passengers: Passenger[]): string | undefined {
  const rule = parseRule(carrier);
  const issue = loadPassengers(rule, carrier, passengers);
  if (issue) return issue;
  const full = rule.spaces.find(({ used, count }) => used > count);
  if (full)
    return `${carrier.label} has room for ${full.count} ${full.unit ? 'unit' : 'spaces'} (${full.used} selected).`;
}

// Both the meter and validation use the same allocation, including weighted
// passengers, alternative bays and equipment-dependent limits.
function loadPassengers(
  { rule, spaces, weights, banned, exception, exclusive, names, reduced }: ReturnType<typeof parseRule>,
  carrier: Entry, passengers: Passenger[]
): string | undefined {
  if (!spaces.length) return 'Transport capacity unavailable. Check the datasheet.';
  for (const { passenger, selected } of passengers) {
    if (!selected.length) return 'Passenger model count unavailable.';
    if (names && !names.includes(normalize(passenger.sheet.name))) {
      return `${passenger.label} does not meet the named unit requirements for ${carrier.label}.`;
    }
    for (const key of selected) {
      const matches = traits(passenger, key);
      const wounds = modelWounds(passenger.sheet.models ?? [], modelRole(key));
      const space = spaces.find(
        ({ allowed, maxWounds }) =>
          (!maxWounds || (wounds && wounds <= maxWounds)) &&
          (!allowed.length || allowed.some(matches))
      );
      if (!space || (/Tacticus or Phobos Infantry/i.test(rule) && !matches('infantry'))) {
        return `${passenger.label} does not meet the passenger requirements for ${carrier.label}.`;
      }
      const blocked = banned.find((term) => {
        if (!matches(term)) return false;
        if (
          term === 'tacticus' &&
          exception &&
          matches('character') &&
          passenger.bodyguard &&
          !passenger.bodyguard.keywords.some(({ keyword }) => normalize(keyword) === 'tacticus')
        )
          return false;
        if (term === 'ynnari' && exception && alternatives(exception).some(matches)) return false;
        return true;
      });
      if (blocked) return `${carrier.label} cannot transport ${blocked} models.`;
      if (space.unit) {
        if (selected.length !== passenger.models.length) return 'Choose the whole unit.';
        if (key === selected[0]) space.used++;
        continue;
      }
      const cost = weights.filter(({ terms }) => terms.some(matches)).map(({ size }) => size);
      if (/more than 1 takes up/i.test(rule) && matches('infantry') && (wounds ?? 0) > 1)
        cost.push(3);
      space.used += Math.max(1, ...cost);
      if (space !== spaces[0] && /equal to their Wounds characteristic/i.test(rule)) {
        if (!wounds) return 'Passenger Wounds unavailable.';
        spaces[0].used += wounds;
      }
      if (space !== spaces[0] && /take up the space of 25 models/i.test(rule)) spaces[0].used += 25;
    }
  }
  if (exclusive && spaces.filter((space) => space.used).length > 1)
    return 'Choose one passenger type.';
  if (reduced && spaces[1]?.used) spaces[0].count = reduced;
}
