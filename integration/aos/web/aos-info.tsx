import { Crown, ExternalLink, Shield, Swords } from 'lucide-react';
import type { ReactNode } from 'react';
import InfoChip from '@/components/shared/info-chip';

/** Small, reusable explanations for facts that occur in both reference and roster views. */
export const aosFact = {
  points: (value: number, subject: string) => ({
    title: 'Battle points',
    subtitle: subject,
    details: `The source lists this entry at ${value} points before reinforcement or recorded enhancement costs. A zero value is source data, not a promise that the unit is free or legal in every battlepack. The roster total uses the saved values.`
  }),
  savedPoints: (value: number, subject: string) => ({
    title: 'Saved roster points',
    subtitle: subject,
    details: `This is the saved roster calculation: ${value} points including reinforcement and recorded enhancement costs. Confirm the current battlepack before playing.`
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
    details: `${name} groups units for the army preview. A general's regiment has the general. Other regiments need a leader before they are ready. Eligibility and battlefield restrictions are not inferred from keywords here. Check the current battlepack.`
  }),
  keywords: (value: string, subject: string) => ({
    title: 'Faction keywords',
    subtitle: subject,
    details: `${value}. Keywords identify the unit for faction rules and eligibility. They are not a list of regiment options. This catalogue preserves the source text and does not invent warscroll rules.`
  }),
  regimentOptions: (value: string, subject: string) => ({
    title: 'Regiment options',
    subtitle: subject,
    details: `${value}. These are the source regiment options for this Hero. None means no options are recorded in this catalogue. Confirm eligibility in the current faction rules and battlepack.`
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
  return <Icon size={16} aria-hidden="true" aria-label={label} className="shrink-0 text-accent" />;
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
  details: ReactNode;
  children: ReactNode;
  variant?: 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger';
}) {
  return (
    <InfoChip title={title} subtitle={subtitle} details={details} variant={variant}>
      {children}
    </InfoChip>
  );
}

export function AosCoverageChip({ subject, sourceUrl }: { subject: string; sourceUrl: string }) {
  return (
    <AosFactChip
      title="Coverage"
      subtitle={subject}
      details={
        <div className="grid gap-2">
          <p>
            This entry includes the battle-profile identity, points, role flags, model size and
            base data shown here. Warscroll weapons, abilities, command effects and exceptions are
            not included.
          </p>
          <a
            className="focus-ring-primary inline-flex w-fit items-center gap-1 font-bold text-accent underline"
            href={sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            <ExternalLink size={14} aria-hidden="true" /> Official battle profiles
          </a>
        </div>
      }
      variant="secondary"
    >
      Coverage
    </AosFactChip>
  );
}
