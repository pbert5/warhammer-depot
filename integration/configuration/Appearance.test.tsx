import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import Appearance from './Appearance';
import type { Personal, Workbook } from './schema';

const book: Workbook = {
  version: 1,
  base: { modelSize: '22' },
  packs: [{ id: 'compact', name: 'Compact', archived: false, values: { modelSize: '18' } }]
};
const personal: Personal = { version: 1, packId: 'compact', values: {}, favourites: [] };
const props = (set = vi.fn()) => ({
  book,
  personal,
  values: { modelSize: '18', textScale: '100' },
  scope: 'personal' as const,
  layer: {},
  set,
  updatePersonal: vi.fn(),
  go: vi.fn(),
  filter: ''
});

describe('Appearance spreadsheet', () => {
  it('shows all inheritance columns and the winning source', () => {
    render(<Appearance {...props()} />);
    expect(screen.queryByText('Shared')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Compare layers' }));
    expect(screen.getByText('Shared')).toBeInTheDocument();
    expect(screen.getByText('Pack')).toBeInTheDocument();
    expect(screen.getByText('Mine')).toBeInTheDocument();
    expect(screen.getByText('Effective')).toBeInTheDocument();
    expect(screen.getByText('Compact')).toBeInTheDocument();
  });

  it('edits and resets a cell without confusing inheritance with an empty value', () => {
    const set = vi.fn();
    const view = render(<Appearance {...props(set)} />);
    fireEvent.change(screen.getByLabelText('Edit Model glyph'), { target: { value: '30' } });
    expect(set).toHaveBeenCalledWith({ modelSize: '30' });
    view.rerender(<Appearance {...props(set)} layer={{ modelSize: '30' }} />);
    fireEvent.click(screen.getByLabelText('Reset Model glyph'));
    expect(set).toHaveBeenLastCalledWith({ modelSize: null });
  });

  it('filters rows and accepts a TSV paste as one draft edit', () => {
    const set = vi.fn();
    render(<Appearance {...props(set)} />);
    fireEvent.change(screen.getByLabelText('Filter appearance settings'), {
      target: { value: 'text scale' }
    });
    expect(screen.getByText('Text scale')).toBeInTheDocument();
    expect(screen.queryByText('Model glyph')).not.toBeInTheDocument();
    fireEvent.paste(screen.getByRole('table'), {
      clipboardData: { getData: () => 'modelSize\t30\nspacing\t0' }
    });
    expect(set).toHaveBeenCalledWith({ modelSize: '30', spacing: '0' });
  });
});
