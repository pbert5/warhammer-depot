import type { depot } from '@depot/core';

export type ModelOrigin = { sheet: depot.Datasheet; role: string };

// Keep the original role and weapon IDs for the rules engine. Only the
// catalogue and physical inventory share this name across datasheets.
const orkNames: Record<string, string> = {
  'boss nob': 'Nob',
  nobz: 'Nob',
  'ork boy': 'Boy',
  boyz: 'Boy',
  'burna boyz': 'Burna Boy',
  spanners: 'Spanner',
  lootas: 'Loota'
};

export function modelName(sheet: depot.DatasheetRef, role: string): string {
  if (!role.trim()) return 'Unsorted · ' + sheet.name;
  const name = role.trim();
  if (sheet.factionSlug !== 'orks') return name;
  if (name === 'Nob' && sheet.slug === 'stormboyz') return 'Stormboy Nob';
  return Object.hasOwn(orkNames, name.toLowerCase()) ? orkNames[name.toLowerCase()] : name;
}

const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();

export const modelQuery = (query: string) =>
  query
    .trim()
    .toLowerCase()
    .replace(/\bluda(s?)\b/g, 'loota$1');

export function matchesModel(
  sheet: depot.DatasheetRef,
  role: string,
  loadout: string,
  equipment: depot.WargearRef[],
  query: string,
  // A catalogue hint is only a possibility. On hand, use recorded details.
  details?: string
): boolean {
  if (!query.trim()) return true;
  const name = modelName(sheet, role);
  const kit = words([loadout, ...equipment.map((w) => w.name)].join(' '));
  const terms = [name, role, sheet.name, kit, details ?? ''];
  if (sheet.factionSlug === 'orks') {
    if (name === 'Nob') terms.push('knob boss nob nobz');
    if (name === 'Bigboss') terms.push('big boss');
    if (name === 'Boy') terms.push('boys boyz');
    if (kit.includes('rokkit launcha')) terms.push('rocket launcher');
    if (kit.includes('burna') || name === 'Burna Boy') terms.push('flamer');
    if (kit.includes('power klaw')) terms.push('power claw');
    if (details === undefined) {
      if (['Boy', 'Spanner', 'Kommando'].includes(name) && kit.includes('big shoota'))
        terms.push('ammo grot backpack belt fed drum');
      if (kit.includes('burna') || name === 'Burna Boy') terms.push('fuel tank backpack');
      if (name.startsWith('Stormboy')) terms.push('jump pack backpack');
    }
  }
  const haystack = words(terms.join(' '));
  return words(sheet.factionSlug === 'orks' ? modelQuery(query) : query)
    .split(' ')
    .every((word) => haystack.includes(word));
}
