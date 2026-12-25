import { FighterDetail } from './fighter-detail';
export { Glyph as GuideIcon } from './glyph';
export { GoliathStats as GuideStats } from './goliath-guide';
export { WeaponKey, WeaponRangeMark } from './details';

export function GuideSkill({ name }: { name: string }) {
  return <FighterDetail kind="skill" name={name} edition="2026" />;
}
