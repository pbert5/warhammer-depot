import type { Workbook } from './schema';

const CSV_FILES = ['manifest.json', 'packs.csv', 'values.csv'] as const;

function field(value: string): string {
  const raw = String(value);
  const text = /^['=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

export function encodeCSV(rows: string[][]): string {
  return rows.map((row) => row.map(field).join(',')).join('\r\n') + (rows.length ? '\r\n' : '');
}

export function decodeCSV(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let quoted = false;
  let closedQuote = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (quoted) {
      if (char === '"' && text[i + 1] === '"') {
        value += '"';
        i += 1;
      } else if (char === '"') {
        quoted = false;
        closedQuote = true;
      } else value += char;
    } else if (closedQuote && char !== ',' && char !== '\r' && char !== '\n')
      throw new Error('CSV has characters after a closing quote');
    else if (char === '"' && value === '') {
      quoted = true;
      closedQuote = false;
    } else if (char === '"') throw new Error('Unexpected quote inside CSV field');
    else if (char === ',') {
      row.push(value);
      value = '';
      closedQuote = false;
    } else if (char === '\n') {
      row.push(value.endsWith('\r') ? value.slice(0, -1) : value);
      rows.push(row);
      row = [];
      value = '';
      closedQuote = false;
    } else value += char;
  }
  if (quoted) throw new Error('CSV has an unterminated quoted field');
  if (value.length || row.length) {
    row.push(value);
    rows.push(row);
  }
  return rows
    .filter((entry) => entry.length !== 1 || entry[0] !== '')
    .map((entry) => entry.map((cell) => (/^'['=+\-@\t\r]/.test(cell) ? cell.slice(1) : cell)));
}

function orderedEntries(values: Record<string, string>): string[][] {
  return Object.entries(values)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => [key, value]);
}

export function encodeBook(book: Workbook): Record<string, string> {
  const packs = [...book.packs].sort((a, b) => a.id.localeCompare(b.id));
  const values: string[][] = [['scope', 'packId', 'key', 'value']];
  for (const [key, value] of orderedEntries(book.base)) values.push(['base', 'base', key, value]);
  for (const pack of packs)
    for (const [key, value] of orderedEntries(pack.values))
      values.push(['pack', pack.id, key, value]);
  return {
    'manifest.json':
      JSON.stringify(
        { version: 1, format: 'depot-configuration', tables: ['packs.csv', 'values.csv'] },
        null,
        2
      ) + '\n',
    'packs.csv': encodeCSV([
      ['id', 'name', 'archived'],
      ...packs.map((pack) => [pack.id, pack.name, String(pack.archived)])
    ]),
    'values.csv': encodeCSV(values)
  };
}

export function decodeBook(files: Record<string, string>): Workbook {
  let manifest: unknown;
  try {
    manifest = JSON.parse(files['manifest.json'] ?? '');
  } catch {
    throw new Error('manifest.json is not valid JSON');
  }
  if (
    !manifest ||
    typeof manifest !== 'object' ||
    (manifest as { version?: unknown }).version !== 1
  )
    throw new Error('Unsupported configuration version');
  const packRows = decodeCSV(files['packs.csv'] ?? '');
  const valueRows = decodeCSV(files['values.csv'] ?? '');
  if (packRows.length < 1 || packRows[0].join(',') !== 'id,name,archived')
    throw new Error('packs.csv has an invalid header');
  if (valueRows.length < 1 || valueRows[0].join(',') !== 'scope,packId,key,value')
    throw new Error('values.csv has an invalid header');
  const packs = [] as Workbook['packs'];
  const ids = new Set<string>();
  for (const row of packRows.slice(1)) {
    if (row.length !== 3 || !row[0] || ids.has(row[0]) || !['true', 'false'].includes(row[2]))
      throw new Error('Invalid pack row');
    ids.add(row[0]);
    packs.push({ id: row[0], name: row[1], archived: row[2] === 'true', values: {} });
  }
  const base: Record<string, string> = {};
  const seen = new Set<string>();
  for (const row of valueRows.slice(1)) {
    if (
      row.length !== 4 ||
      !['base', 'pack'].includes(row[0]) ||
      !row[2] ||
      row[2] in Object.prototype ||
      seen.has(`${row[0]}:${row[1]}:${row[2]}`)
    )
      throw new Error('Invalid value row');
    if (row[0] === 'base' && row[1] !== 'base')
      throw new Error('Base values require the base pack ID');
    const pack = row[0] === 'pack' ? packs.find((entry) => entry.id === row[1]) : undefined;
    if (row[0] === 'pack' && !pack) throw new Error(`Unknown pack ${row[1]}`);
    seen.add(`${row[0]}:${row[1]}:${row[2]}`);
    if (pack) pack.values[row[2]] = row[3];
    else base[row[2]] = row[3];
  }
  return { version: 1, base, packs } as Workbook;
}

export { CSV_FILES };
