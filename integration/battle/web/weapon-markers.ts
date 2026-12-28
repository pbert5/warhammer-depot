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

const antiTargets: Readonly<Record<string, string>> = {
  INFANTRY: 'Inf',
  VEHICLE: 'Veh',
  MONSTER: 'Mon',
  'MONSTER/VEHICLE': 'M/V',
  'NON-MONSTER/VEHICLE': 'Non-M/V',
  CHARACTER: 'Char',
  'EPIC HERO': 'Hero'
};

function markerLabel(label: string, keyword: string) {
  const anti = /^ANTI-(.+) ([2-6]\+)$/.exec(label);
  if (anti) return (antiTargets[anti[1]] ?? anti[1]) + anti[2];

  const [ability, restriction] = label.split(':');
  const [, name, value] = /^(BLAST|CLEAVE|MELTA|SUSTAINED HITS) (.+)$/.exec(ability.trim()) ?? [];
  const mark = marks[name ?? ability.trim()];
  return mark ? mark + (value?.replaceAll(' ', '') ?? '') + (restriction ? '*' : '') : keyword;
}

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

    return [{ keyword, marker: markerLabel(label, keyword) }];
  });
}
