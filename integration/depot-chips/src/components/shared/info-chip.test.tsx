import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import InfoChip from './info-chip';

describe('InfoChip', () => {
  it('keeps the compact label while revealing its details on demand', () => {
    render(<InfoChip title="Legends" children="Leg." details="This unit uses Legends rules." />);

    expect(screen.getByText('Leg.')).toBeVisible();
    expect(screen.queryByText('This unit uses Legends rules.')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Leg.' }));
    expect(screen.getByText('This unit uses Legends rules.')).toBeVisible();
  });

  it('can render a non-interactive tag for a parent card action', () => {
    render(<InfoChip title="Invalid" details="reason" interactive={false} />);

    expect(screen.getByText('Invalid')).toBeVisible();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
