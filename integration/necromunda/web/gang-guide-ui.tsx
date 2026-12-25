import { ArrowUp, Swords } from 'lucide-react';
import InfoChip from '@/components/shared/info-chip';
import { Profile, SkillButton } from './fighter-context';

export function GuideStats({ stats, save }: { stats: (number | null)[]; save?: number }) {
  return <Profile name="Reference profile" stats={stats} save={save} edition="2026" />;
}

export function GuideSkill({ name }: { name: string }) {
  return <SkillButton name={name} edition="2026" />;
}

export { Glyph as GuideIcon } from './glyph';

export function WeaponRangeMark({ melee }: { melee: boolean }) {
  const Icon = melee ? Swords : ArrowUp;
  return (
    <InfoChip
      title={melee ? 'Melee profile' : 'Ranged profile'}
      subtitle="Weapon key"
      tagClassName="border-0 bg-transparent p-0"
      details={melee
        ? 'Crossed blades identify a close combat attack. Read the listed reach and traits from the linked profile.'
        : 'The arrow identifies a ranged attack. Read the short and long ranges and apply the matching modifier.'}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      <span className="sr-only">{melee ? 'Melee profile' : 'Ranged profile'}</span>
    </InfoChip>
  );
}

export function WeaponKey() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
      <strong>Weapon key</strong>
      <span><WeaponRangeMark melee={false} /> Ranged · short / long</span>
      <span><WeaponRangeMark melee /> Melee · engagement</span>
    </div>
  );
}
