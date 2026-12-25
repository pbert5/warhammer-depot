import { Crown, Shield, Swords } from 'lucide-react';
import type { ReactNode } from 'react';
import InfoChip from '@/components/shared/info-chip';

/** Small, reusable explanations for facts that occur in both reference and roster views. */
export const aosFact = {
  points: (value: number, subject: string) => ({
    title: 'Battle points',
    subtitle: subject,
    details: `This catalogue entry costs ${value} points before reinforcement or any recorded enhancement costs. The displayed roster total is calculated from the saved values; confirm the current battlepack and official battle profiles before playing.`
  }),
  models: (value: number, subject: string, reinforced = false) => ({
    title: reinforced ? 'Reinforced unit size' : 'Unit size',
    subtitle: subject,
    details: reinforced
      ? `This unit is reinforced in the roster, so its saved size is doubled from ${value / 2} to ${value} models. Reinforcement is only available where the reference entry and battlepack allow it.`
      : `This unit contains ${value} model${value === 1 ? '' : 's'} at its listed size. The roster count changes when reinforcement is enabled.`
  }),
  regiment: (name: string, subject: string) => ({
    title: 'Regiment assignment',
    subtitle: subject,
    details: `${name} groups units for the army preview. A general's regiment has the general; other regiments need a leader before they are ready. Eligibility and battlefield restrictions are not inferred from keywords here—check the current battlepack.`
  }),
  keywords: (value: string, subject: string) => ({
    title: 'Faction keywords',
    subtitle: subject,
    details: `${value}. Keywords identify the unit for faction rules and eligibility. This catalogue preserves the source text; it does not invent additional restrictions or warscroll rules.`
  }),
  option: (label: string, value: string, cost: number | undefined, subject: string) => ({
    title: label,
    subtitle: subject,
    details: `${value}${cost === undefined ? '' : ` · ${cost} points`}. This is a saved army choice. Its legality, limits and interaction with other enhancements still require the applicable faction rules and battlepack.`
  })
};

export function AosTypeGlyph({ type }: { type: 'unit' | 'hero' | 'regiment' }) {
  const Icon = type === 'hero' ? Crown : type === 'regiment' ? Swords : Shield;
  const label = type === 'hero' ? 'Hero' : type === 'regiment' ? 'Regiment' : 'Unit';
  return <Icon size={16} aria-label={label} role="img" className="shrink-0 text-accent" />;
}

export function AosFactChip({
  title,
  subtitle,
  details,
  children,
  variant = 'default'
}: {
  title: string;
  subtitle?: string;
  details: string;
  children: ReactNode;
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger';
}) {
  return (
    <InfoChip title={title} subtitle={subtitle} details={details} variant={variant}>
      {children}
    </InfoChip>
  );
}
