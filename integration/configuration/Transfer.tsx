import { unzipSync, zipSync, strFromU8, strToU8 } from 'fflate';
import type { ChangeEvent } from 'react';
import type { Personal, SheetProps, Workbook } from './schema';
import { decodeBook, encodeBook } from './csv';

export type TransferKind = 'all' | 'pack' | 'sheet' | 'personal' | 'legacy';

type ArchiveManifest = {
  version: 1;
  kind: TransferKind;
  packId?: string;
  sheet?: string;
  files: string[];
};

export type TransferResult = {
  book?: Workbook;
  personal?: Personal;
  kind: TransferKind;
  packId?: string;
  sheet?: string;
  removed: string[];
  warnings: string[];
};

const MANIFEST = 'manifest.json';
const PERSONAL = 'personal.json';
const LEGACY = 'assignments.json';

function json(value: unknown): Uint8Array {
  return strToU8(`${JSON.stringify(value, null, 2)}\n`);
}

function readJson<T>(bytes: Uint8Array, name: string): T {
  try {
    return JSON.parse(strFromU8(bytes)) as T;
  } catch {
    throw new Error(`${name}: invalid JSON`);
  }
}

function manifestFor(kind: TransferKind, files: string[], extra: Partial<ArchiveManifest> = {}): ArchiveManifest {
  return { version: 1, kind, files: [...files].sort(), ...extra };
}

function selectedBook(book: Workbook, kind: TransferKind, packId?: string, sheet?: string): Workbook {
  if (kind === 'all') return book;
  if (kind === 'pack') {
    if (!packId || packId === 'base') return { ...book, packs: [] };
    const pack = book.packs.find((candidate) => candidate.id === packId);
    if (!pack) throw new Error(`Unknown pack ID: ${packId}`);
    return { ...book, packs: [pack] };
  }
  if (kind === 'sheet') {
    if (!sheet) throw new Error('Choose a sheet to export');
    const prefix = `${sheet}:`;
    const filter = (values: Record<string, string>) =>
      Object.fromEntries(Object.entries(values).filter(([key]) => key === sheet || key.startsWith(prefix)));
    return {
      ...book,
      base: filter(book.base),
      packs: book.packs.map((pack) => ({ ...pack, values: filter(pack.values) })),
    };
  }
  return { ...book, packs: [] };
}

/** Create a deterministic ZIP containing CSV tables and a small manifest. */
export function exportArchive(
  book: Workbook,
  options: { kind?: TransferKind; packId?: string; sheet?: string; personal?: Personal } = {},
): Uint8Array {
  const kind = options.kind ?? 'all';
  if (kind === 'personal') {
    if (!options.personal) throw new Error('Personal export requires a profile');
    const files = [PERSONAL];
    return zipSync({
      [MANIFEST]: json(manifestFor(kind, files)),
      [PERSONAL]: json(options.personal),
    }, { level: 6 });
  }
  if (kind === 'legacy') {
    const values = Object.fromEntries(Object.entries(book.base).filter(([key]) => key.startsWith('model:') || key.startsWith('weapon:')));
    const files = [LEGACY];
    return zipSync({ [MANIFEST]: json(manifestFor(kind, files)), [LEGACY]: json({ version: 1, ...values }) }, { level: 6 });
  }
  const selected = selectedBook(book, kind, options.packId, options.sheet);
  const tables = encodeBook(selected);
  const files = Object.keys(tables).sort();
  const archive: Record<string, Uint8Array> = { [MANIFEST]: json(manifestFor(kind, files, { packId: options.packId, sheet: options.sheet })) };
  for (const name of files) archive[name] = strToU8(tables[name]);
  return zipSync(archive, { level: 6 });
}

function checkForeignPacks(candidate: Workbook, current: Workbook): string[] {
  const known = new Set(['base', ...current.packs.map((pack) => pack.id)]);
  return candidate.packs.filter((pack) => !known.has(pack.id)).map((pack) => pack.id);
}

/** Decode and validate a ZIP before returning anything that may replace current state. */
export function importArchive(bytes: Uint8Array, current: Workbook, currentPersonal?: Personal): TransferResult {
  let files: Record<string, Uint8Array>;
  try { files = unzipSync(bytes); } catch { throw new Error('Import: invalid ZIP archive'); }
  const manifest = files[MANIFEST] ? readJson<ArchiveManifest>(files[MANIFEST], MANIFEST) : undefined;
  if (!manifest || manifest.version !== 1 || !Array.isArray(manifest.files)) throw new Error('Import: missing or unsupported manifest');
  const kind = manifest.kind;
  if (!['all', 'pack', 'sheet', 'personal', 'legacy'].includes(kind)) throw new Error(`Import: unsupported kind ${kind}`);
  if (kind === 'personal') {
    if (!files[PERSONAL]) throw new Error('Import: personal profile is missing');
    return { kind, personal: readJson<Personal>(files[PERSONAL], PERSONAL), removed: [], warnings: [] };
  }
  if (kind === 'legacy') {
    if (!files[LEGACY]) throw new Error('Import: legacy assignments are missing');
    const legacy = readJson<Record<string, unknown>>(files[LEGACY], LEGACY);
    if (legacy.version !== 1) throw new Error('Import: unsupported legacy assignments version');
    const values = Object.fromEntries(Object.entries(legacy).filter(([key, value]) => key !== 'version' && typeof value === 'string'));
    return { kind, book: { ...current, base: { ...current.base, ...values } }, removed: [], warnings: ['Legacy assignments were imported into shared defaults.'] };
  }
  const csvFiles = Object.fromEntries(Object.entries(files).filter(([name]) => name !== MANIFEST).map(([name, value]) => [name, strFromU8(value)]));
  const incoming = decodeBook(csvFiles);
  const foreign = checkForeignPacks(incoming, current);
  if (foreign.length) throw new Error(`Import: unknown pack ID(s): ${foreign.join(', ')}`);
  if (kind === 'pack') {
    const id = manifest.packId;
    if (!id || id === 'base') return { kind, book: { ...current, base: { ...current.base, ...incoming.base } }, removed: [], warnings: [] };
    const source = incoming.packs.find((pack) => pack.id === id);
    if (!source) throw new Error(`Import: pack ${id} is missing`);
    const packs = current.packs.map((pack) => pack.id === id ? { ...pack, ...source, values: { ...pack.values, ...source.values } } : pack);
    return { kind, book: { ...current, packs }, packId: id, removed: [], warnings: [] };
  }
  if (kind === 'sheet') {
    if (!manifest.sheet) throw new Error('Import: sheet name is missing');
    const prefix = `${manifest.sheet}:`;
    const merge = (old: Record<string, string>, next: Record<string, string>) => ({ ...old, ...Object.fromEntries(Object.entries(next).filter(([key]) => key === manifest.sheet || key.startsWith(prefix))) });
    return { kind, book: { ...current, base: merge(current.base, incoming.base), packs: current.packs.map((pack) => ({ ...pack, values: merge(pack.values, incoming.packs.find((p) => p.id === pack.id)?.values ?? {}) })) }, sheet: manifest.sheet, removed: [], warnings: [] };
  }
  return { kind, book: incoming, removed: [], warnings: [] };
}

export const makeConfigurationArchive = exportArchive;
export const readConfigurationArchive = importArchive;

export default function Transfer({ book, personal, updateBook }: SheetProps & { sheet: string; updateBook: (book: Workbook) => void }) {
  const download = (kind: TransferKind, packId?: string, sheet?: string) => {
    const bytes = exportArchive(book, { kind, packId, sheet, personal });
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/zip' }));
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = `depot-configuration-${kind}.zip`; anchor.click(); URL.revokeObjectURL(url);
  };
  const onImport = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]; if (!file) return;
    try { const result = importArchive(new Uint8Array(await file.arrayBuffer()), book, personal); if (result.book) updateBook(result.book); }
    catch (error) { window.alert(error instanceof Error ? error.message : 'Import failed'); }
    event.target.value = '';
  };
  return <section aria-labelledby="configuration-transfer-heading">
    <h2 id="configuration-transfer-heading">Import and export</h2>
    <p>Shared exports never include personal overrides or favourites.</p>
    <div className="configuration-transfer-actions">
      <button type="button" onClick={() => download('all')}>Export all shared settings</button>
      <button type="button" onClick={() => download('personal')}>Export my profile</button>
      <label>Import configuration<input type="file" accept=".zip,application/zip" onChange={onImport} /></label>
    </div>
  </section>;
}
