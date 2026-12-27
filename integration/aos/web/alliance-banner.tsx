import { Axe, Crown, Flame, Shield, Skull } from 'lucide-react';

export const alliances = [
  { name: 'Order', icon: Crown, style: 'bg-sky-400/15 text-sky-700 dark:text-sky-300' },
  { name: 'Chaos', icon: Flame, style: 'bg-red-400/15 text-red-700 dark:text-red-300' },
  { name: 'Death', icon: Skull, style: 'bg-violet-400/15 text-violet-700 dark:text-violet-300' },
  { name: 'Destruction', icon: Axe, style: 'bg-lime-400/15 text-lime-800 dark:text-lime-300' }
];

export function AllianceBanner({ alliance }: { alliance?: string }) {
  const { icon: Icon, style } = alliances.find((entry) => entry.name === alliance) ?? {
    icon: Shield,
    style: 'bg-surface-accent text-accent'
  };
  return (
    <span
      className={'grid size-10 shrink-0 place-items-center rounded-sm ' + style}
      aria-hidden="true"
    >
      <Icon size={21} />
    </span>
  );
}
