import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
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

export const choices = [
  ...orkGlyphs.flatMap((glyph) => Array.from({ length: glyph.variants }, (_, variant) => ({
    value: `glyph:${glyph.id}:${variant}`,
    label: glyph.variants > 1 ? `${glyph.label} · ${variant + 1}` : glyph.label,
    meaning: glyph.meaning,
    category: glyph.category
  }))),
  ...orkGlyphRoles.map(([, [role, ...aliases]]) => ({
    value: `model:${role}`,
    label: roleName(role),
    meaning: aliases.map(roleName).join(', '),
    category: 'models'
  }))
];
export const byValue = new Map(choices.map((item) => [item.value, item]));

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
          typeof value !== 'string' || !byValue.has(value)) throw error;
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
