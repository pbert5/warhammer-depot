import type { ComponentProps, FC } from 'react';

import InfoChip from './info-chip';

type InfoChipProps = ComponentProps<typeof InfoChip>;

interface MetadataChipProps extends Omit<InfoChipProps, 'children' | 'title' | 'details'> {
  name: string;
  label?: string;
}

/** Compact, progressive-disclosure metadata chips shared by catalogue and roster cards. */
export const SupportChip: FC<MetadataChipProps> = ({ name, label = 'Support', ...props }) => (
  <InfoChip
    {...props}
    title="Support"
    subtitle={name}
    details="When you include a Support unit in a roster, attach it to an eligible Bodyguard unit. See the datasheet’s attachment rules for eligible units."
  >
    {label}
  </InfoChip>
);

export const LegendsChip: FC<MetadataChipProps> = ({
  name,
  label = 'Warhammer Legends',
  ...props
}) => (
  <InfoChip
    {...props}
    title="Warhammer Legends"
    subtitle={name}
    details="This datasheet is part of Warhammer Legends content. Check the event or group rules before including it."
  >
    {label}
  </InfoChip>
);

export const ForgeWorldChip: FC<MetadataChipProps> = ({ name, label = 'Forge World', ...props }) => (
  <InfoChip
    {...props}
    title="Forge World"
    subtitle={name}
    details="This datasheet is marked as Forge World content."
  >
    {label}
  </InfoChip>
);
