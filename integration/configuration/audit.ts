import { canUseDrukhariSymbol } from '@/weapon-icons/drukhari-defaults';
import { orkModelKeys } from '@/unit-art/ork-model-names';
import { orkGlyphRoles } from '@/unit-art/ork-glyph';
import symbols from '@/weapon-icons/catalogue.json';
import catalogue from './units.json';
import { targets } from './symbol-index';
import { assetsById } from '@/unit-art/unit-assets';
import type { Values, Workbook, Personal } from './schema';

const units = new Map(catalogue.map((unit) => [unit.faction + '/' + unit.unit, unit]));
export function referenceProblem(key: string, value: string): string | undefined {
  const [kind, ...parts] = key.split(':');
  const name = parts.join(':');
  if (kind === 'group')
    return symbols.units.some((u) => u.id === name) ? undefined : 'Unknown group target';
  if (kind === 'drukhari')
    return units.has('drukhari/' + name) && (!value || canUseDrukhariSymbol(name, value))
      ? undefined
      : 'Unknown or incompatible insignia';
  if (
    kind === 'model' &&
    orkModelKeys(name).some(
      (alias) =>
        targets.has('model:' + alias) ||
        orkGlyphRoles.some(([, names]) => names.some((role) => role === alias))
    )
  )
    return;
  if (
    kind === 'weapon' &&
    Object.keys(symbols.aeldariWeapons).some((w) => w.toLowerCase() === name)
  )
    return;
  if (kind === 'reason') return referenceProblem(name, '');
  if (['model', 'weapon', 'action', 'faction'].includes(kind))
    return targets.has(key) ? undefined : 'Unknown symbol target';
  if (!['layout', 'roles', 'headings', 'label', 'image', 'cover'].includes(kind)) return;
  const [faction, slug, ...role] = name.split('/');
  const unit = units.get(faction + '/' + slug);
  if (!unit) return 'Unknown unit';
  const names = kind === 'roles' && value ? value.split('|') : role.length ? [role.join('/')] : [];
  for (const name of names)
    if (!unit.roles.some((item) => item.name === name)) return 'Unknown role “' + name + '”';
  if (value && (kind === 'image' || kind === 'cover')) {
    const asset = assetsById.get(value);
    if (!asset || asset.unit !== slug || asset.faction !== faction)
      return 'Image is unavailable for this unit';
  }
}
export function changedRows(before: Workbook | Personal, after: Workbook | Personal) {
  function cells(data: Workbook | Personal) {
    const result = new Map<string, { value: string; key: string }>();
    const insert = (layer: string, rows: Values) => {
      for (const [key, value] of Object.entries(rows))
        result.set(layer + ' / ' + key, { key, value });
    };
    if ('base' in data) {
      insert('Shared defaults', data.base);
      for (const pack of data.packs) {
        insert(pack.id, { Name: pack.name, Archived: String(pack.archived), ...pack.values });
      }
    } else
      insert('My profile', {
        Pack: data.packId,
        Favourites: data.favourites.join(', '),
        ...data.values
      });
    return result;
  }
  const old = cells(before),
    next = cells(after);
  return [...new Set([...old.keys(), ...next.keys()])].flatMap((path) => {
    const a = old.get(path),
      b = next.get(path);
    if (a?.value === b?.value) return [];
    return [
      {
        path,
        key: (a ?? b)!.key,
        before: a?.value,
        after: b?.value,
        issue: b && referenceProblem(b.key, b.value)
      }
    ];
  });
}
export type Changes = ReturnType<typeof changedRows>;
