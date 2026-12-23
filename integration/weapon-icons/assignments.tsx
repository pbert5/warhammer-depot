import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { useConfiguration } from '@/configuration/Provider';
import { orkGlyphRoles } from '@/unit-art/ork-glyph';
import { orkGlyphs } from './ork-glyph';
import defaults from './assignments.json';

export type Assignments = {
  version: 1;
  models: Record<string, string>;
  weapons: Record<string, string>;
};

export const roleName = (role: string) =>
  role.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export const symbolGroups = [
  ...orkGlyphs.map(({ id, label, meaning, category, variants }) => ({
    id: `glyph:${id}`, label, meaning, category,
    options: Array.from({ length: variants }, (_, variant) => ({
      value: `glyph:${id}:${variant}`, label: variants > 1 ? `${label} · ${variant + 1}` : label
    }))
  })),
  ...orkGlyphRoles.map(([, [role, ...aliases]]) => ({
    id: `model:${role}`, label: roleName(role), meaning: aliases.map(roleName).join(', '), category: 'models',
    options: [{ value: `model:${role}`, label: roleName(role) }]
  }))
];
export const choices = symbolGroups.flatMap(({ options, meaning, category }) => options.map((item) => ({ ...item, meaning, category })));
export const byValue = new Map(choices.map((item) => [item.value, item]));

/** Assignment values are deliberately kept as strings for CSV compatibility.
 * A pair is an ordered list of ordinary symbol values separated by `|`.
 */
export function assignmentValues(value: string): string[] {
  return value.split('|').filter(Boolean);
}

export function isAssignmentValue(value: unknown): value is string {
  return typeof value === 'string' && assignmentValues(value).length > 0 &&
    assignmentValues(value).every((part) => byValue.has(part));
}

export function parseAssignments(data: unknown): Assignments {
  const error = new Error('Invalid assignments file. Check the version, names and symbol IDs.');
  if (!data || typeof data !== 'object' || !('version' in data) || data.version !== 1 || Object.keys(data).length !== 3) throw error;
  const result: Assignments = { version: 1, models: {}, weapons: {} };
  for (const group of ['models', 'weapons'] as const) {
    const map: unknown = Reflect.get(data, group);
    if (!map || typeof map !== 'object' || Array.isArray(map)) throw error;
    for (const [key, value] of Object.entries(map).sort()) {
      if (!key || key !== key.trim().toLowerCase() || key.length > 160 || /[\x00-\x1f]/.test(key) || key in Object.prototype ||
          (group === 'models' && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key)) ||
          !isAssignmentValue(value)) throw error;
      result[group][key] = value;
    }
  }
  return result;
}

const bundled = parseAssignments(defaults);
const endpoint = '/api/symbol-assignments';
type Snapshot = { data: Assignments; etag: string | null; loading: boolean };
const initial: Snapshot = { data: bundled, etag: null, loading: true };
const Context = createContext({ ...initial, save: async (_data: Assignments) => {} });
const useLegacyAssignments = () => useContext(Context);

/** ConfigurationProvider is authoritative in the integrated application.
 * The legacy context remains useful for isolated icon consumers/tests. */
export function useAssignments() {
  const legacy = useLegacyAssignments();
  const configuration = useConfiguration();
  const models: Record<string, string> = {};
  const weapons: Record<string, string> = {};
  for (const [key, value] of Object.entries(configuration.values ?? {})) {
    if (key.startsWith('model:')) models[key.slice(6)] = value;
    else if (key.startsWith('weapon:')) weapons[key.slice(7)] = value;
  }
  const configured = Object.keys(models).length > 0 || Object.keys(weapons).length > 0;
  return {
    ...legacy,
    data: configured ? { version: 1 as const, models: { ...bundled.models, ...models }, weapons: { ...bundled.weapons, ...weapons } } : legacy.data,
    loading: legacy.loading || configuration.loading
  };
}

async function snapshot(response: Response): Promise<Snapshot> {
  if (response.status === 412 || response.status === 409) {
    throw new Error('The repo changed. Export your draft before reloading to review the latest assignments.');
  }
  if (!response.ok) throw new Error('Could not access the repo. Retry or export your draft.');
  return { data: parseAssignments(await response.json()), etag: response.headers.get('etag'), loading: false };
}

export function SymbolProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState(initial);
  useEffect(() => {
    let active = true;
    fetch(endpoint, { cache: 'no-store' }).then(snapshot).then(
      (next) => { if (active) setCurrent(next); },
      () => { if (active) setCurrent({ ...initial, loading: false }); }
    );
    return () => { active = false; };
  }, []);

  async function save(data: Assignments) {
    if (!current.etag) throw new Error('Repo unavailable. Export JSON to keep your changes.');
    const response = await fetch(endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'If-Match': current.etag },
      body: JSON.stringify(parseAssignments(data))
    });
    setCurrent(await snapshot(response));
  }

  return <Context.Provider value={{ ...current, save }}>{children}</Context.Provider>;
}
