import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Editor from './Editor';
import type { Personal, Workbook } from './schema';

const book: Workbook = {
  version: 1,
  base: { modelSize: '22' },
  packs: [{ id: 'compact', name: 'Compact', archived: false, values: { modelSize: '18' } }]
};
const personal: Personal = { version: 1, packId: 'base', values: {}, favourites: [] };
const saveBook = vi.fn(async () => undefined);
const savePersonal = vi.fn(async () => undefined);
let state = {
  book,
  personal,
  values: { modelSize: '22', theme: 'system' },
  loading: false,
  error: '',
  profileId: 'one',
  saveBook,
  savePersonal,
  reload: vi.fn()
};

vi.mock('./Provider', () => ({ useConfiguration: () => state }));
vi.mock('@/components/layout', () => ({
  default: ({ children }: { children: unknown }) => children
}));
vi.mock('@/components/shared/data-version', () => ({ default: () => null }));
vi.mock('./Symbols', () => ({ default: () => <div>Symbols sheet</div> }));
vi.mock('./Units', () => ({ default: () => <div>Units sheet</div>, getUnitRows: () => [] }));
vi.mock('./Transfer', () => ({ default: () => <div>Transfer sheet</div> }));

describe('configuration editor', () => {
  beforeEach(() => {
    saveBook.mockClear();
    savePersonal.mockClear();
    state = { ...state, book, personal, profileId: 'one' };
    window.history.replaceState({}, '', '/settings/configuration?sheet=appearance');
  });

  it('edits an inherited value in the personal layer and saves only the profile', async () => {
    render(<Editor />);
    fireEvent.change(screen.getByLabelText('Edit Model glyph'), { target: { value: '30' } });
    expect(screen.getByText('Save changes')).not.toBeDisabled();
    fireEvent.click(screen.getByText('Save changes'));
    await screen.findByText('Saved to your profile.');
    expect(savePersonal).toHaveBeenCalledWith(
      expect.objectContaining({ values: expect.objectContaining({ modelSize: '30' }) })
    );
    expect(saveBook).not.toHaveBeenCalled();
  });

  it.each([
    { value: undefined, checked: false, next: 'false' },
    { value: 'false', checked: true, next: 'true' }
  ])(
    'saves Puppygirl wording from Overview to the profile ($next)',
    async ({ value, checked, next }) => {
      const values = { visualTheme: 'Transfem Puppygirl', puppyExtreme: 'true' };
      state = {
        ...state,
        personal: { ...personal, values: value ? { ...values, puppyTalk: value } : values }
      };
      window.history.replaceState({}, '', '/settings/configuration?sheet=overview');
      render(<Editor />);

      const wording = screen.getByRole('checkbox', { name: 'Original wording' });
      expect((wording as HTMLInputElement).checked).toBe(checked);
      fireEvent.click(wording);
      fireEvent.click(screen.getByText('Save changes'));

      await screen.findByText('Saved to your profile.');
      expect(savePersonal).toHaveBeenCalledWith({
        ...personal,
        values: { ...values, puppyTalk: next }
      });
      expect(saveBook).not.toHaveBeenCalled();
    }
  );

  it('shows the wording control only for Puppygirl personal edits', () => {
    window.history.replaceState({}, '', '/settings/configuration?sheet=overview');
    const view = render(<Editor />);
    const wording = () => screen.queryByRole('checkbox', { name: 'Original wording' });
    expect(wording()).not.toBeInTheDocument();

    state = {
      ...state,
      book: { ...book, base: { ...book.base, visualTheme: 'Transfem Puppygirl' } }
    };
    view.rerender(<Editor />);
    expect(wording()).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Preview without my overrides' }));
    expect(wording()).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText('Configuration scope'), { target: { value: 'base' } });
    expect(wording()).not.toBeInTheDocument();
  });

  it('switches packs through a draft and persists the active pack as personal state', async () => {
    render(<Editor />);
    fireEvent.change(screen.getByLabelText('Configuration pack'), { target: { value: 'compact' } });
    fireEvent.click(screen.getByText('Save changes'));
    await screen.findByText('Saved to your profile.');
    expect(savePersonal).toHaveBeenCalledWith(expect.objectContaining({ packId: 'compact' }));
    expect(saveBook).not.toHaveBeenCalled();
  });

  it('shows a review gate before shared writes', () => {
    render(<Editor />);
    fireEvent.change(screen.getByLabelText('Configuration scope'), { target: { value: 'base' } });
    fireEvent.change(screen.getByLabelText('Edit Model glyph'), { target: { value: '24' } });
    fireEvent.click(screen.getByText('Save changes'));
    expect(screen.getByRole('dialog')).toHaveTextContent('Review shared changes');
    expect(saveBook).not.toHaveBeenCalled();
  });

  it('never writes an A draft through profile B after an external switch', async () => {
    const view = render(<Editor />);
    fireEvent.change(screen.getByLabelText('Edit Model glyph'), { target: { value: '31' } });
    state = { ...state, profileId: 'two' };
    view.rerender(<Editor />);
    await waitFor(() => expect(screen.getByRole('dialog')).toHaveTextContent('another profile'));
    fireEvent.click(screen.getByText('Save and continue'));
    expect(savePersonal).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('not saved to the new profile');
  });
});
