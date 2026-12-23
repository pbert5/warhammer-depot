import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import useFaction from '@/hooks/use-faction';
import { mockFaction } from '@/test/mock-data';
import { setupBrowserMocks, TestWrapper } from '@/test/test-utils';
import { orkGlyphs } from '@/weapon-icons/ork-glyph';
import Faction from './index';

vi.mock('@/hooks/use-faction');

function mockFactionPage(slug: string) {
  setupBrowserMocks();
  vi.mocked(useFaction).mockReturnValue({
    data: { ...mockFaction, slug, datasheets: [], detachments: [], datasheetCount: 0, detachmentCount: 0 },
    loading: false,
    error: null
  });
}

describe('Faction symbols tab', () => {
  it('shows the tab exclusively on Orks without replacing the default datasheet view', async () => {
    mockFactionPage('orks');
    const { rerender } = render(<Faction factionSlug="orks" />, { wrapper: TestWrapper });
    await act(async () => {});
    expect(screen.getByRole('tab', { name: /Symbols/ })).toHaveAttribute('aria-selected', 'false');
    expect(screen.getByRole('tab', { name: /Datasheets/ })).toHaveAttribute('aria-selected', 'true');

    mockFactionPage('space-marines');
    rerender(<Faction factionSlug="space-marines" />);
    expect(screen.queryByRole('tab', { name: /Symbols/ })).not.toBeInTheDocument();
  });

  it('renders every recorded atlas entry and searches its meanings', async () => {
    mockFactionPage('orks');
    render(<Faction tab="symbols" factionSlug="orks" />, { wrapper: TestWrapper });
    await act(async () => {});
    expect(screen.getByRole('tab', { name: /Symbols/ })).toHaveAttribute('aria-selected', 'true');

    const guide = within(screen.getByRole('region', { name: 'Ork symbol guide' }));
    const category = guide.getByRole('combobox', { name: 'Symbol category' });
    for (const value of new Set(orkGlyphs.map((glyph) => glyph.category))) {
      fireEvent.change(category, { target: { value } });
      expect(guide.getAllByRole('listitem')).toHaveLength(orkGlyphs.filter((glyph) => glyph.category === value).length);
    }

    fireEvent.change(category, { target: { value: 'glyphs' } });
    const search = guide.getByRole('textbox', { name: 'Search symbols' });
    fireEvent.change(search, { target: { value: 'noisy weapon' } });
    const result = guide.getByRole('listitem');
    expect(result).toHaveTextContent('Dakka');
    expect(result.querySelectorAll('[style*="mask-position"]')).toHaveLength(3);
    fireEvent.change(search, { target: { value: 'no results expected' } });
    expect(guide.getByRole('status')).toHaveTextContent('No symbols match your search.');
  });
});
