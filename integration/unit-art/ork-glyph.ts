import { slugify } from '@depot/core/utils/slug';
import type { OrkGlyphKey } from './ork-glyph-paths';

import { orkGlyphRoles, type OrkMark } from './ork-roles';
export { orkGlyphRoles, orkMarks } from './ork-roles';

type OrkIcon = { glyph: OrkGlyphKey; mark?: OrkMark };

const iconByRole = new Map(
  orkGlyphRoles.flatMap(([glyph, roles, mark]) => roles.map((role) => [role, { glyph, mark }] as const))
);

export function orkIconFor(role: string): OrkIcon {
  const icon = iconByRole.get(slugify(role));
  if (icon) return icon;
  // Preserve the established marks for custom roles in saved units.
  if (/nob|boss|kaptin|runtherd|ghazghkull/i.test(role)) return { glyph: 'nob' };
  if (/grot|gretchin/i.test(role)) return { glyph: 'grot' };
  if (/mek|spanner/i.test(role)) return { glyph: 'mek' };
  if (/squig/i.test(role)) return { glyph: 'squig' };
  return { glyph: 'boy' };
}
