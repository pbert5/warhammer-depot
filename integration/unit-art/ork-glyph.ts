import { slugify } from '@depot/core/utils/slug';
import type { OrkGlyphKey } from './ork-glyph-paths';

// These small marks occupy the upper-right corner of the 32-unit icon.
export const orkMarks = {
  boss: 'M21 1 24 4 26 0 28 4 31 1 30 8H22Z',
  mek: 'M21 6 25 2 26 3 29 0 31 2 28 5 29 6 25 8 23 8Z',
  warp: 'M26 0H31L27 4H30L22 9 24 5H21Z'
};

type OrkMark = keyof typeof orkMarks;
type OrkIcon = { glyph: OrkGlyphKey; mark?: OrkMark };

// Use the same glyph for a datasheet title and its corresponding model role.
// Related variants share a silhouette when their equipment or chassis matches.
const glyphRoles: ReadonlyArray<readonly [OrkGlyphKey, readonly string[], OrkMark?]> = [
  ['boy', ['boy', 'boyz', 'orks']],
  ['nob', ['nob', 'nobz', 'boss-nob', 'biker-nob', 'nob-on-smasha-squig']],
  ['grot', ['grot', 'grots', 'gretchin', 'ammo-runt', 'gun-grot', 'makari']],
  ['mek', ['mek', 'mekboy', 'big-mek', 'spanner', 'spanners']],
  ['squig', ['squig', 'attack-squig', 'bomb-squig']],
  ['oddboy', ['oddboy', 'oddboyz', 'odd-boy', 'odd-boyz', 'madboy']],
  ['oddboy', ['weirdboy', 'weird-boy', 'wurrboy'], 'warp'],
  ['oddboy', ['weirdboy-boss', 'weird-boy-boss', 'boss-weirdboy', 'boss-weird-boy',
    'oddboy-boss', 'odd-boy-boss', 'wurrboy-boss'], 'boss'],
  ['flya', ['flya', 'flyas', 'flyer', 'flyers', 'flyboy', 'flyboyz', 'dakkajet']],
  ['bommer', ['bommer', 'blitza-bommer', 'burna-bommer']],
  ['blastajet', ['blastajet', 'wazbom-blastajet']],
  ['meganob', ['meganob', 'meganobz', 'mega-nob', 'mega-nobz']],
  ['meganob', ['warboss-in-mega-armour', 'ghazghkull-thraka', 'nazdreg'], 'boss'],
  ['meganob', ['big-mek-in-mega-armour'], 'mek'],
  ['boss', ['boss', 'warboss', 'bigboss']],
  ['beastBoss', ['beastboss']],
  ['snagga', ['beast-snagga-boy', 'beast-snagga-boyz']],
  ['painboy', ['painboy', 'mad-dok-grotsnik']],
  ['painboy', ['painboss'], 'boss'],
  ['runtherd', ['runtherd', 'zodgrod-wortsnagga']],
  ['kommando', ['kommando', 'kommandos']],
  ['kommando', ['boss-snikrot'], 'boss'],
  ['stormboy', ['stormboy', 'stormboyz']],
  ['stormboy', ['boss-zagstruk'], 'boss'],
  ['burna', ['burna-boy', 'burna-boyz']],
  ['busta', ['tankbusta', 'tankbustas']],
  ['breaka', ['breaka-boy', 'breaka-boyz']],
  ['loota', ['loota', 'lootas']],
  ['flashGit', ['flash-git', 'flash-gitz']],
  ['flashGit', ['kaptin', 'kaptin-badrukk'], 'boss'],
  ['banner', ['bannernob', 'nob-with-waaagh-banner']],
  ['kopta', ['deffkopta', 'deffkoptas', 'kopta']],
  ['bike', ['warbiker', 'warbikers', 'deffkilla-wartrike']],
  ['bike', ['warboss-on-warbike', 'wazdakka-gutsmek'], 'boss'],
  ['buggy', ['warbuggy', 'warbuggies', 'rukkatrukk-squigbuggy', 'rukkatrukk-squigbuggies',
    'boomdakka-snazzwagon', 'kustom-boosta-blasta', 'megatrakk-scrapjet', 'shokkjump-dragsta']],
  ['trakk', ['wartrakk', 'wartrakks', 'big-trakk']],
  ['trukk', ['trukk']],
  ['wagon', ['battlewagon', 'gunwagon', 'lifta-wagon', 'bonebreaka']],
  ['tank', ['grot-tank', 'grot-tanks', 'grot-mega-tank', 'kill-tank']],
  ['rig', ['hunta-rig']],
  ['rig', ['kill-rig'], 'warp'],
  ['rig', ['big-mek-dakkarig'], 'mek'],
  ['kan', ['killa-kan', 'killa-kans']],
  ['dread', ['deff-dread']],
  ['naut', ['gorkanaut', 'morkanaut']],
  ['stompa', ['stompa']],
  ['mekGun', ['mek-gun', 'mek-gunz']],
  ['workshop', ['mekboy-workshop']],
  ['bunker', ['big-ed-bossbunka']],
  ['squighog', ['squighog-boy', 'squighog-boyz']],
  ['squighog', ['beastboss-on-squigosaur', 'mozrog-skragbad'], 'boss'],
  ['squiggoth', ['squiggoth', 'gargantuan-squiggoth']],
  ['shokkMek', ['big-mek-with-shokk-attack-gun']]
];

const iconByRole = new Map(
  glyphRoles.flatMap(([glyph, roles, mark]) => roles.map((role) => [role, { glyph, mark }] as const))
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
