import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { orkGlyphRoles } from '@/unit-art/ork-glyph';
import { orkGlyphs } from './ork-glyph';
import defaults from './assignments.json';
import { getDrukhariSymbol } from './drukhari-defaults';

export type SymbolAssignment = string | [string, string];
export const defaultSymbol = 'default';

export type Assignments = {
  version: 1;
  models: Record<string, SymbolAssignment>;
  weapons: Record<string, SymbolAssignment>;
  drukhariModels?: Record<string, string>;
  unitGroups?: Record<string, boolean>;
};

export const roleName = (role: string) =>
  role.replaceAll('-', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export const symbolGroups = [
  ...orkGlyphs.map(({ id, label, meaning, category, variants }) => ({
    id: `glyph:${id}`,
    label,
    meaning,
    category,
    options: Array.from({ length: variants }, (_, variant) => ({
      value: `glyph:${id}:${variant}`,
      label: variants > 1 ? `${label} · ${variant + 1}` : label
    }))
  })),
  ...orkGlyphRoles.map(([, [role, ...aliases]]) => {
    const id = `model:${role}`;
    const label = roleName(role);
    return { id, label, meaning: aliases.map(roleName).join(', '), category: 'models', options: [{ value: id, label }] };
  })
];
export const byValue = new Map(symbolGroups.flatMap(({ options }) => options.map((item) => [item.value, item] as const)));

function isSymbolId(value: unknown): value is string {
  return typeof value === 'string' && byValue.has(value);
}

export function parseAssignments(data: unknown): Assignments {
  const error = new Error('Invalid assignments file. Check the version, names and symbol IDs.');
  if (!data || typeof data !== 'object' || !('version' in data) || data.version !== 1 ||
      Object.keys(data).some((key) => !['version', 'models', 'weapons', 'drukhariModels', 'unitGroups'].includes(key))) throw error;
  const result: Assignments = { version: 1, models: {}, weapons: {} };
  for (const group of ['models', 'weapons'] as const) {
    const map: unknown = Reflect.get(data, group);
    if (!map || typeof map !== 'object' || Array.isArray(map)) throw error;
    for (const [key, value] of Object.entries(map).sort()) {
      if (!key || key !== key.trim().toLowerCase() || key.length > 160 || /[\x00-\x1f]/.test(key) || key in Object.prototype ||
          (group === 'models' && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key))) throw error;
      if (isSymbolId(value)) {
        result[group][key] = value;
      } else if (Array.isArray(value) && value.length === 2) {
        const [first, second] = value;
        if ((first !== defaultSymbol && !isSymbolId(first)) || !isSymbolId(second)) throw error;
        result[group][key] = [first, second];
      } else {
        throw error;
      }
    }
  }
  if ('drukhariModels' in data) {
    const map = data.drukhariModels;
    if (!map || typeof map !== 'object' || Array.isArray(map)) throw error;
    const symbols: Record<string, string> = {};
    for (const [key, id] of Object.entries(map).sort()) {
      if (key.length > 160 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(key) || key in Object.prototype ||
          typeof id !== 'string' || !getDrukhariSymbol(id)) throw error;
      symbols[key] = id;
    }
    if (Object.keys(symbols).length) result.drukhariModels = symbols;
  }
  if ('unitGroups' in data) {
    const map = data.unitGroups;
    if (!map || typeof map !== 'object' || Array.isArray(map)) throw error;
    const unitGroups: Record<string, boolean> = {};
    for (const [id, grouped] of Object.entries(map).sort()) {
      if (!/^\d{1,20}$/.test(id) || typeof grouped !== 'boolean') throw error;
      unitGroups[id] = grouped;
    }
    if (Object.keys(unitGroups).length) result.unitGroups = unitGroups;
  }
  return result;
}

const bundled = parseAssignments(defaults);
const endpoint = '/api/symbol-assignments';
type Snapshot = { data: Assignments; etag: string | null; loading: boolean };
const initial: Snapshot = { data: bundled, etag: null, loading: true };
const Context = createContext({ ...initial, save: async (_data: Assignments) => {} });
export const useAssignments = () => useContext(Context);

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
