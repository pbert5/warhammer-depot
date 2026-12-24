import type { Datasheet, ModelCost, WargearRef } from '../types/depot.js';

export interface LoadoutOption {
  role: string;
  limit: number;
  from: string[];
  choices: string[][];
  description: string;
  /** True when one bearer may receive more than one copy of the selected choice. */
  repeat?: boolean;
}

export interface LoadoutPlan {
  models: { key: string; role: string; weapons: string[] }[];
  options: LoadoutOption[];
  unparsed: string[];
}

const plain = (html: string) =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&rsquo;|&#x27;|&#8217;|&apos;|&#39;|[‘’]/gi, "'")
    .replace(/[‑–]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

const norm = (s: string) => plain(s).toLowerCase();

function matchesRole(role: string, subject: string) {
  const name = norm(role);
  const target = norm(subject);
  return name === target || name === target + 's' || (target.endsWith('boy') && name === target + 'z');
}

// Only infer a composition if the total fixes all role counts uniquely.
export function composition(sheet: Datasheet, size: number) {
  const roles = [];
  for (const row of sheet.unitComposition ?? []) {
    const match = plain(row.description).match(
      /^(\d+)(?:-(\d+))? (.+?)(?: models?)?(?: - EPIC HERO)?$/i
    );
    if (!match) return [];
    roles.push({ role: match[3], count: +match[1], max: +(match[2] ?? match[1]) });
  }
  const extra = size - roles.reduce((n, r) => n + r.count, 0);
  const room = roles.reduce((n, r) => n + r.max - r.count, 0);
  if (
    extra < 0 ||
    extra > room ||
    (extra && extra < room && roles.filter((r) => r.max !== r.count).length > 1)
  )
    return [];
  if (new Set(roles.map((r) => norm(r.role))).size !== roles.length) return [];
  return roles.map((r) => ({ role: r.role, count: r.count + Math.min(extra, r.max - r.count) }));
}

type Bundle = (text: string) => string[] | null;

function weaponResolver(available: WargearRef[]): Bundle {
  const ids = new Map<string, string | null>();
  for (const weapon of available) {
    const name = norm(weapon.name);
    ids.set(name, ids.has(name) ? null : weapon.id);
  }
  function resolve(text: string): string[] | null {
    const [, count, name] = norm(text).match(/^(?:(\d+)x? )?(.+)$/) ?? [];
    if (!name || (count && (+count < 1 || +count > 100))) return null;
    const id = ids.has(name) ? ids.get(name) : ids.get(name.replace(/s$/, ''));
    if (id) return Array<string>(Number(count ?? 1)).fill(id);
    const parts = text.includes(';') ? text.split(';') : text.split(/ and /i);
    if (parts.length < 2) return null;
    const weapons = parts.map(resolve);
    return weapons.every((w) => w !== null) ? weapons.flat() : null;
  }
  return resolve;
}

export function subtract(weapons: string[], remove: string[]) {
  const rest = [...weapons];
  for (const id of remove) {
    const i = rest.indexOf(id);
    if (i === -1) return null;
    rest.splice(i, 1);
  }
  return rest;
}

function parseOption(
  description: string,
  models: LoadoutPlan['models'],
  resolve: Bundle
): LoadoutOption | null {
  // Capture alternatives separately. An unknown list item or a trailing
  // condition makes the entire rule manual, never a partial choice group.
  const list = description.match(/<ul\b[^>]*>(.*?)<\/ul>\s*\.?\s*$/is);
  const items = list
    ? [...list[1].matchAll(/<li\b[^>]*>(.*?)<\/li>/gis)].map((m) => plain(m[1]))
    : [];
  let text = plain(list ? description.slice(0, list.index) : description).replace(/\.$/, '');
  const per = text.match(/^For every (\d+) models in this unit, /i);
  if (per) text = text.slice(per[0].length);

  const possessiveSwap = text.match(/^(This model|The .+?)'s (.+?) can be replaced with (.+)$/i);
  const swap =
    possessiveSwap ??
    text.match(/^(.+?) can (?:each )?have (?:their|its) (.+?) replaced with (.+)$/i);
  const add = text.match(/^(.+?) can (?:each )?be equipped with (.+)$/i);
  if (!swap && !add) return null;
  const subject = (swap ?? add)![1];
  const scope = subject.match(/^(?:(?:Up to )?(\d+)|Any number of|The|This|Each|Every) (.+)$/i);
  if (!scope) return null;
  const raw = scope[2].replace(/ models?$/i, '');
  const role = /^models?$/i.test(raw)
    ? ''
    : models.find((m) => matchesRole(m.role, raw) || matchesRole(raw, m.role))?.role;
  if (role === undefined) return null;
  const eligible = models.filter((m) => !role || role === m.role).length;
  if ((possessiveSwap || /^this /i.test(subject)) && eligible !== 1) return null;
  let limit = /^(any number of|each|every) /i.test(subject) ? eligible : Number(scope[1] ?? 1);
  if (per) {
    if (!scope[1] || !+per[1]) return null;
    limit *= Math.floor(models.length / +per[1]);
  }
  const from = swap ? resolve(swap[2]) : [];
  if (!from) return null;
  // A swap that needs equipment acquired from another option has a
  // dependency we cannot express with independent counters.
  const possible = models.filter((m) => (!role || role === m.role) && subtract(m.weapons, from));
  if (!possible.length) return null;
  let result = swap ? swap[3] : add![2];
  const repeat = result.match(/^up to (\d+) /i);
  if (repeat) {
    if (!add || eligible !== 1 || per || !+repeat[1]) return null;
    result = result.slice(repeat[0].length);
    limit = +repeat[1];
  } else limit = Math.min(possible.length, limit);
  if (list && (!/^one of the following\s*:?$/i.test(result) || !items.length)) return null;
  const choices = (list ? items : [result]).map(resolve);
  if (!choices.every((choice) => choice !== null)) return null;
  return { role, limit, from, choices, description, repeat: !!repeat };
}

export function loadoutPlan(
  sheet: Datasheet,
  cost: ModelCost,
  abilities: WargearRef[] = []
): LoadoutPlan {
  const options = (sheet.options ?? [])
    .map((o) => o.description)
    .filter((d) => !/^none\.?$/i.test(plain(d)));
  const unsupported = {
    models: [],
    options: [],
    unparsed: [sheet.loadout, ...options].filter(Boolean)
  };
  const size = Number(cost.description?.trim().match(/^(\d+) models?$/i)?.[1]);
  if (!size || size > 500 || !sheet.loadout || !sheet.wargear?.length) return unsupported;
  const roles = composition(sheet, size);
  if (!roles.length) return unsupported;
  const resolve = weaponResolver(sheet.wargear);
  const defaults = new Map<string, string[]>();
  for (const clause of plain(sheet.loadout).split(/\.\s*/).filter(Boolean)) {
    const match = clause.match(
      /^(?:Every|Each|The|This) (.+?) is (?:equipped|armed) with:\s*(.+)$/i
    );
    if (!match) return unsupported;
    const weapons = resolve(match[2]);
    if (!weapons) return unsupported;
    const target = norm(match[1]).replace(/ model$/, '');
    const matches = roles.filter((r) => target === 'model' || matchesRole(r.role, target));
    if (!matches.length) return unsupported;
    for (const { role } of matches) {
      if (defaults.has(role)) return unsupported;
      defaults.set(role, weapons);
    }
  }
  if (defaults.size !== roles.length) return unsupported;
  const models = roles.flatMap(({ role, count }) =>
    Array.from({ length: count }, (_, i) => ({
      key: role + ' ' + (i + 1),
      role,
      weapons: defaults.get(role)!
    }))
  );
  const plan: LoadoutPlan = { models, options: [], unparsed: [] };
  const optionResolver = weaponResolver([...sheet.wargear, ...abilities]);
  for (const description of new Set(options)) {
    const rule = parseOption(description, models, optionResolver);
    if (rule) plan.options.push(rule);
    else plan.unparsed.push(description);
  }
  return plan;
}
