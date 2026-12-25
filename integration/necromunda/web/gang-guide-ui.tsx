import { SkillButton } from './fighter-context';
export { Glyph as GuideIcon } from './glyph';
export { Profile as GuideStats } from './fighter-context';
export { WeaponKey, WeaponRangeMark } from '../gorkamunda/details';

export function GuideSkill({ name }: { name: string }) {
  return <SkillButton name={name} edition="2026" />;
}
