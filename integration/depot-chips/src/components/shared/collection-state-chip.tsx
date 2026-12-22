import type { depot } from '@depot/core';

import InfoChip from '@/components/shared/info-chip';
import { COLLECTION_STATE_META } from '@/utils/collection';

const stateDescriptions: Record<depot.CollectionUnitState, string> = {
  sprue: 'The models are waiting to be assembled.',
  built: 'The models have been assembled and still need painting.',
  'battle-ready': 'The models are painted and based for play.',
  'parade-ready': 'The models are finished with additional detail for display.'
};

export default function CollectionStateChip({
  state,
  size = 'sm',
  className,
  interactive,
  'data-testid': testId
}: {
  state: depot.CollectionUnitState;
  size?: 'sm' | 'md';
  className?: string;
  interactive?: boolean;
  'data-testid'?: string;
}) {
  const { label, variant } = COLLECTION_STATE_META[state];
  return (
    <InfoChip
      title={label}
      subtitle="Collection progress"
      details={stateDescriptions[state]}
      variant={variant}
      size={size}
      className={className}
      interactive={interactive}
      data-testid={testId}
    >
      {label}
    </InfoChip>
  );
}
