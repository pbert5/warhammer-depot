import { normalizeWeaponKeyword } from '@/components/shared/wargear-table/weapon-rules';
import type { AttackRow } from './attacks';

const marks: Readonly<Record<string, string>> = {
  ASSAULT: 'As',
  BLAST: 'B',
  CLEAVE: 'C',
  'DEVASTATING WOUNDS': 'DW',
  HAZARDOUS: 'Haz',
  HEAVY: 'Hvy',
  'IGNORES COVER': 'IC',
  'INDIRECT FIRE': 'IF',
  LANCE: 'L',
  'LETHAL HITS': 'LH',
  MELTA: 'M',
  'ONE SHOT': 'OS',
  PRECISION: 'Pr',
  PSYCHIC: 'Psy',
  'SUSTAINED HITS': 'SH',
  'TWIN-LINKED': 'TL'
};

export function weaponMarkers(row: AttackRow) {
  return row.keywords.flatMap(keyword => {
    const label = normalizeWeaponKeyword(keyword);
    // The arrow and the choice notes already explain these. A Blast circle
    // alone, however, doesn't tell the player how many extra dice to roll.
    if (row.type === 'Ranged' && (
      (row.blast && label === 'BLAST') ||
      (row.torrent && label === 'TORRENT') ||
      (row.rapidFire && label.replaceAll(' ', '') === 'RAPIDFIRE' + row.rapidFire)
    )) return [];
    if (row.extra && label === 'EXTRA ATTACKS') return [];
    if (row.closeQuarters && (label === 'CLOSE-QUARTERS' || label === 'PISTOL')) return [];

    const [ability, restriction] = label.split(':');
    const [, name, value] = /^(BLAST|CLEAVE|MELTA|SUSTAINED HITS) (.+)$/.exec(ability) ?? [];
    const mark = marks[name ?? ability];
    const marker = mark ? mark + (value?.replaceAll(' ', '') ?? '') + (restriction ? '*' : '') : keyword;
    return [{ keyword, marker }];
  });
}
