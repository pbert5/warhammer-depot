import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { ChangeEvent } from 'react';
import { useState } from 'react';
import type { Personal, SheetProps, Values, Workbook } from './schema';
import { decodeBook, encodeBook } from './csv';
import { validateBook, validatePersonal } from './schema';

export type TransferKind = 'all' | 'pack' | 'sheet' | 'personal' | 'legacy';
type Manifest = {
  version: 1;
  format: string;
  transferKind: TransferKind;
  tables?: string[];
  packId?: string;
  sheet?: string;
};
export type TransferResult = {
  book?: Workbook;
  personal?: Personal;
  kind: TransferKind;
  packId?: string;
  sheet?: string;
  removed: string[];
  replacements: string[];
  warnings: string[];
};
const MANIFEST = 'manifest.json';
const PERSONAL = 'personal.json';
const LEGACY = 'assignments.json';
const MAX_ARCHIVE = 8 * 1024 * 1024;
const allowedNames = new Set(['packs.csv', 'values.csv', PERSONAL, LEGACY, MANIFEST]);
const MAX_UNPACKED = 32 * 1024 * 1024;
const bytes = (value: Uint8Array | string) =>
  typeof value === 'string' ? Uint8Array.from(strToU8(value)) : Uint8Array.from(value);
const json = (value: unknown) => bytes(`${JSON.stringify(value, null, 2)}\n`);
const readJson = <T,>(bytes: Uint8Array, name: string): T => {
  try {
    return JSON.parse(strFromU8(bytes)) as T;
  } catch {
    throw new Error(`${name}: invalid JSON`);
  }
};
function sheetFor(key: string): string {
  const kind = key.split(':', 1)[0];
  if (['model', 'weapon', 'faction', 'action', 'alias', 'drukhari', 'group'].includes(kind))
    return 'symbols';
  if (['layout', 'headings', 'roles', 'label', 'cover'].includes(kind)) return 'units';
  if (kind === 'image') return 'images';
  if (kind === 'reason') return 'usage';
  return 'appearance';
}
const inSheet = (key: string, sheet?: string) => !sheet || sheetFor(key) === sheet;
function subset(book: Workbook, sheet?: string, packId?: string): Workbook {
  const filter = (values: Values) =>
    Object.fromEntries(Object.entries(values).filter(([key]) => inSheet(key, sheet)));
  return {
    version: 1,
    base: packId && packId !== 'base' ? {} : filter(book.base),
    packs: book.packs
      .filter((p) => !packId || p.id === packId)
      .map((p) => ({ ...p, values: filter(p.values) }))
  };
}
function guardArchive(bytes: Uint8Array): void {
  if (bytes.byteLength > MAX_ARCHIVE) throw new Error('Import: archive exceeds the 8 MiB limit');
}
function readArchive(data: Uint8Array) {
  let total = 0;
  const names = new Set<string>();
  return unzipSync(data, {
    filter: (entry) => {
      const { name, originalSize } = entry;
      if (!allowedNames.has(name) || names.has(name))
        throw new Error('Unsafe or duplicate archive entry');
      names.add(name);
      total += originalSize;
      if (!Number.isSafeInteger(total) || total > MAX_UNPACKED)
        throw new Error('Uncompressed archive is too large');
      return true;
    }
  });
}
function meta(kind: TransferKind, extra: Partial<Manifest> = {}): Manifest {
  return { version: 1, format: 'depot-configuration', transferKind: kind, ...extra };
}
function legacy(book: Workbook) {
  const models: Record<string, string | string[]> = {};
  const weapons: Record<string, string | string[]> = {};
  const drukhariModels: Record<string, string> = {};
  const unitGroups: Record<string, boolean> = {};
  const exportValue = (value: string): string | string[] => {
    const parts = value.split('|');
    return parts.length === 2 ? parts : value;
  };
  for (const [key, value] of Object.entries(book.base)) {
    if (key.startsWith('model:')) models[key.slice(6)] = exportValue(value);
    if (key.startsWith('weapon:')) weapons[key.slice(7)] = exportValue(value);
    if (key.startsWith('drukhari:')) drukhariModels[key.slice(9)] = value;
    if (key.startsWith('group:')) unitGroups[key.slice(6)] = value === 'true';
  }
  return {
    version: 1,
    models,
    weapons,
    ...(Object.keys(drukhariModels).length ? { drukhariModels } : {}),
    ...(Object.keys(unitGroups).length ? { unitGroups } : {})
  };
}

function legacyCell(value: unknown): string {
  if (typeof value === 'string') return value;
  if (
    Array.isArray(value) &&
    value.length === 2 &&
    value.every((part) => typeof part === 'string')
  ) {
    return value.join('|');
  }
  throw new Error('Import: invalid legacy symbol assignment');
}

function importLegacyValue(value: unknown, current: Workbook): Workbook {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Import: invalid legacy assignments');
  const data = value as Record<string, unknown>;
  if (
    Object.keys(data).some(
      (key) => !['version', 'models', 'weapons', 'drukhariModels', 'unitGroups'].includes(key)
    ) ||
    Array.isArray(data.models) ||
    Array.isArray(data.weapons) ||
    data.version !== 1 ||
    !data.models ||
    typeof data.models !== 'object' ||
    !data.weapons ||
    typeof data.weapons !== 'object'
  )
    throw new Error('Import: invalid legacy assignments');
  const base = { ...current.base };
  for (const [key, entry] of Object.entries(data.models as Record<string, unknown>))
    base[`model:${key}`] = legacyCell(entry);
  for (const [key, entry] of Object.entries(data.weapons as Record<string, unknown>))
    base[`weapon:${key}`] = legacyCell(entry);
  if (data.drukhariModels !== undefined) {
    if (
      !data.drukhariModels ||
      typeof data.drukhariModels !== 'object' ||
      Array.isArray(data.drukhariModels)
    )
      throw new Error('Import: invalid Drukhari assignments');
    for (const [key, entry] of Object.entries(data.drukhariModels as Record<string, unknown>)) {
      if (typeof entry !== 'string') throw new Error('Import: invalid Drukhari assignment');
      base[`drukhari:${key}`] = entry;
    }
  }
  if (data.unitGroups !== undefined) {
    if (!data.unitGroups || typeof data.unitGroups !== 'object' || Array.isArray(data.unitGroups))
      throw new Error('Import: invalid unit group assignments');
    for (const [key, entry] of Object.entries(data.unitGroups as Record<string, unknown>)) {
      if (typeof entry !== 'boolean') throw new Error('Import: invalid unit group assignment');
      base[`group:${key}`] = String(entry);
    }
  }
  return validateBook({ ...current, base });
}
export function importLegacyJSON(text: string, current: Workbook): TransferResult {
  if (text.length > MAX_ARCHIVE) throw new Error('Legacy file exceeds the size limit');
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('Import: invalid legacy assignments');
  }
  const book = importLegacyValue(value, current);
  return {
    kind: 'legacy',
    book,
    ...diff(current, book),
    warnings: ['Legacy assignments imported into shared defaults.']
  };
}

export function exportLegacyJSON(book: Workbook): string {
  validateBook(book);
  return JSON.stringify(legacy(book), null, 2) + '\n';
}

export function exportArchive(
  book: Workbook,
  options: { kind?: TransferKind; packId?: string; sheet?: string; personal?: Personal } = {}
): Uint8Array {
  const kind = options.kind ?? 'all';
  if (kind === 'personal') {
    if (!options.personal) throw new Error('Personal export requires a profile');
    validatePersonal(options.personal);
    return zipSync(
      { [MANIFEST]: json(meta(kind, { tables: [PERSONAL] })), [PERSONAL]: json(options.personal) },
      { level: 6, mtime: new Date(2000, 0, 1) }
    );
  }
  if (kind === 'legacy')
    return zipSync(
      { [MANIFEST]: json(meta(kind, { tables: [LEGACY] })), [LEGACY]: json(legacy(book)) },
      { level: 6, mtime: new Date(2000, 0, 1) }
    );
  validateBook(book);
  const tables = encodeBook(
    subset(
      book,
      kind === 'sheet' ? options.sheet : undefined,
      kind === 'pack' ? options.packId : undefined
    )
  );
  const names = Object.keys(tables)
    .filter((name) => name !== MANIFEST)
    .sort();
  const files: Record<string, Uint8Array> = {
    [MANIFEST]: json(meta(kind, { packId: options.packId, sheet: options.sheet, tables: names }))
  };
  for (const name of names) files[name] = bytes(tables[name]);
  return zipSync(files, { level: 6, mtime: new Date(2000, 0, 1) });
}
export function exportCSVSheet(book: Workbook, sheet: string): string {
  validateBook(book);
  return encodeBook(subset(book, sheet))['values.csv'];
}
const foreign = (candidate: Workbook, current: Workbook) => {
  const ids = new Set(['base', ...current.packs.map((p) => p.id)]);
  return candidate.packs.filter((p) => !ids.has(p.id)).map((p) => p.id);
};
function mergeSheet(current: Workbook, incoming: Workbook, sheet: string): Workbook {
  const merge = (a: Values, b: Values) => ({
    ...a,
    ...Object.fromEntries(Object.entries(b).filter(([key]) => inSheet(key, sheet)))
  });
  return {
    version: 1,
    base: merge(current.base, incoming.base),
    packs: current.packs.map((p) => ({
      ...p,
      values: merge(p.values, incoming.packs.find((x) => x.id === p.id)?.values ?? {})
    }))
  };
}
function diff(old: Workbook, next: Workbook) {
  const flatten = (book: Workbook) =>
    new Map([
      ...Object.entries(book.base).map(([key, value]) => [`base:${key}`, value] as const),
      ...book.packs.flatMap((pack) =>
        Object.entries(pack.values).map(
          ([key, value]) => [`pack:${pack.id}:${key}`, value] as const
        )
      )
    ]);
  const before = flatten(old);
  const after = flatten(next);
  return {
    removed: [...before.keys()].filter((key) => !after.has(key)),
    replacements: [...after.keys()].filter(
      (key) => before.has(key) && before.get(key) !== after.get(key)
    )
  };
}
export function importCSVSheet(text: string, current: Workbook, sheet: string): TransferResult {
  if (text.length > MAX_ARCHIVE) throw new Error('CSV import: file exceeds the 8 MiB limit');
  const files = encodeBook(current);
  const incoming = validateBook(
    decodeBook({ ...files, 'values.csv': text.replace(/^\uFEFF/, '') })
  );
  const book = mergeSheet(current, incoming, sheet);
  return { kind: 'sheet', sheet, book, ...diff(current, book), warnings: [] };
}

export function importArchive(
  bytes: Uint8Array,
  current: Workbook,
  _personal?: Personal,
  options: { allowNewPacks?: boolean } = {}
): TransferResult {
  guardArchive(bytes);
  let files: Record<string, Uint8Array>;
  try {
    files = readArchive(bytes);
  } catch {
    throw new Error('Invalid or unsafe ZIP archive. Check the tables and file size.');
  }
  const manifest = files[MANIFEST] && readJson<Manifest>(files[MANIFEST], MANIFEST);
  if (
    !manifest ||
    manifest.version !== 1 ||
    manifest.format !== 'depot-configuration' ||
    !manifest.transferKind
  )
    throw new Error('Import: missing or unsupported manifest');
  const kind = manifest.transferKind;
  const expected =
    kind === 'personal' ? [PERSONAL] : kind === 'legacy' ? [LEGACY] : ['packs.csv', 'values.csv'];
  if (
    !['personal', 'legacy', 'sheet', 'pack', 'all'].includes(kind) ||
    Object.keys(files).length !== expected.length + 1 ||
    !Array.isArray(manifest.tables) ||
    manifest.tables.length !== expected.length ||
    !expected.every((name) => Object.hasOwn(files, name) && manifest.tables!.includes(name))
  )
    throw new Error('Unexpected or missing configuration tables');
  if (kind === 'personal') {
    const value = files[PERSONAL] && validatePersonal(readJson<unknown>(files[PERSONAL], PERSONAL));
    if (!value) throw new Error('Import: personal profile is missing');
    return { kind, personal: value, removed: [], replacements: [], warnings: [] };
  }
  if (kind === 'legacy') {
    const value = files[LEGACY] && readJson<Record<string, unknown>>(files[LEGACY], LEGACY);
    const book = importLegacyValue(value, current);
    return {
      kind,
      book,
      ...diff(current, book),
      warnings: ['Legacy assignments imported into shared defaults.']
    };
  }
  const csv = Object.fromEntries(
    Object.entries(files)
      .filter(([name]) => name !== MANIFEST)
      .map(([name, value]) => [name, strFromU8(value)])
  );
  const incoming = validateBook(decodeBook({ ...csv, [MANIFEST]: strFromU8(files[MANIFEST]) }));
  const ids = foreign(incoming, current);
  if (ids.length && !options.allowNewPacks)
    throw new Error(`Import: unknown pack ID(s): ${ids.join(', ')}`);
  let book: Workbook;
  if (kind === 'sheet') {
    if (!manifest.sheet) throw new Error('Import: sheet name is missing');
    book = mergeSheet(current, incoming, manifest.sheet);
  } else if (kind === 'pack') {
    if (!manifest.packId) throw new Error('Import: pack ID is missing');
    if (manifest.packId === 'base') book = { ...current, base: incoming.base };
    else {
      const source = incoming.packs.find((p) => p.id === manifest.packId);
      if (!source) throw new Error(`Import: pack ${manifest.packId} is missing`);
      const existing = current.packs.some((p) => p.id === manifest.packId);
      book = {
        ...current,
        packs: existing
          ? current.packs.map((p) =>
              p.id === manifest.packId ? { ...p, ...source, values: { ...source.values } } : p
            )
          : [...current.packs, source]
      };
    }
  } else book = incoming;
  const checked = validateBook(book);
  return {
    kind,
    book: checked,
    packId: manifest.packId,
    sheet: manifest.sheet,
    ...diff(current, checked),
    warnings: ids.length ? [`New pack IDs require confirmation: ${ids.join(', ')}`] : []
  };
}
export const makeConfigurationArchive = exportArchive;
export const readConfigurationArchive = importArchive;

type FileFormat = 'zip' | 'csv' | 'legacy';
export default function Transfer({
  book,
  personal,
  updateBook,
  updatePersonal
}: SheetProps & { sheet: string; updateBook: (book: Workbook) => void }) {
  const [kind, setKind] = useState<TransferKind>('all');
  const [format, setFormat] = useState<FileFormat>('zip');
  const [packId, setPackId] = useState('base');
  const [sheet, setSheet] = useState('appearance');
  const [pending, setPending] = useState<TransferResult | null>(null);
  const [error, setError] = useState('');
  const download = () => {
    try {
      let body: Blob;
      let name: string;
      if (format === 'csv') {
        body = new Blob([exportCSVSheet(book, sheet)], { type: 'text/csv;charset=utf-8' });
        name = `depot-${sheet}.csv`;
      } else {
        if (format === 'legacy') {
          body = new Blob([exportLegacyJSON(book)], { type: 'application/json' });
          name = 'depot-assignments.json';
        } else {
          const bytes = exportArchive(book, { kind, packId, sheet, personal });
          body = new Blob([new Uint8Array(bytes)], { type: 'application/zip' });
          name = `depot-${kind}.zip`;
        }
      }
      const url = URL.createObjectURL(body);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = name;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Export failed');
    }
  };
  const onFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      if (file.size > MAX_ARCHIVE) throw new Error('Import exceeds the 8 MiB limit');
      const text = format === 'zip' ? '' : await file.text();
      let result: TransferResult;
      if (format === 'csv') result = importCSVSheet(text, book, sheet);
      else if (format === 'legacy') result = importLegacyJSON(text, book);
      else
        result = importArchive(new Uint8Array(await file.arrayBuffer()), book, personal, {
          allowNewPacks: true
        });
      setPending(result);
      setError('');
    } catch (e) {
      setPending(null);
      setError(e instanceof Error ? e.message : 'Import failed');
    }
    event.target.value = '';
  };
  const apply = () => {
    if (!pending) return;
    if (pending.personal) updatePersonal(pending.personal);
    else if (pending.book) updateBook(pending.book);
    setPending(null);
  };
  return (
    <section aria-labelledby="configuration-transfer-heading">
      <h2 id="configuration-transfer-heading">Import and export</h2>
      <p>Shared exports exclude personal overrides and favourites.</p>
      <div className="configuration-transfer-controls">
        <label>
          Format
          <select value={format} onChange={(e) => setFormat(e.target.value as FileFormat)}>
            <option value="zip">ZIP archive</option>
            <option value="csv">CSV sheet</option>
            <option value="legacy">Legacy assignments</option>
          </select>
        </label>
        {format === 'zip' && (
          <label>
            Contents
            <select value={kind} onChange={(e) => setKind(e.target.value as TransferKind)}>
              <option value="all">All shared settings</option>
              <option value="pack">One shared pack</option>
              <option value="sheet">One sheet</option>
              <option value="personal">My profile</option>
            </select>
          </label>
        )}
        {format === 'zip' && kind === 'pack' && (
          <label>
            Pack
            <select value={packId} onChange={(e) => setPackId(e.target.value)}>
              <option value="base">Shared defaults</option>
              {book.packs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
        )}
        {((format === 'zip' && kind === 'sheet') || format === 'csv') && (
          <label>
            Sheet
            <select value={sheet} onChange={(e) => setSheet(e.target.value)}>
              {['appearance', 'symbols', 'units', 'images', 'usage'].map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </label>
        )}
        <button type="button" onClick={download}>
          Export
        </button>
        <label>
          Import file
          <input
            type="file"
            accept={
              format === 'csv'
                ? '.csv,text/csv'
                : format === 'legacy'
                  ? '.json,application/json'
                  : '.zip,application/zip'
            }
            onChange={onFile}
          />
        </label>
      </div>
      {error && <p role="alert">{error}</p>}
      {pending && (
        <div className="configuration-review" role="dialog" aria-label="Review import">
          <strong>
            {pending.personal ? 'Personal changes' : 'Shared changes'} · review before applying
          </strong>
          {pending.warnings.map((warning) => (
            <p key={warning}>{warning}</p>
          ))}
          {pending.removed.map((key) => (
            <div key={key}>Remove {key}</div>
          ))}
          {pending.replacements.map((key) => (
            <div key={key}>Replace {key}</div>
          ))}
          <p>
            {pending.personal
              ? 'Personal profile ready to apply.'
              : `Review: ${pending.replacements.length} replacements, ${pending.removed.length} removals.`}
          </p>
          <button type="button" onClick={apply}>
            Apply import
          </button>
          <button type="button" onClick={() => setPending(null)}>
            Discard
          </button>
        </div>
      )}
    </section>
  );
}
