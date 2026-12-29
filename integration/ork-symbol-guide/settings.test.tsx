import { afterEach, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { initialBook, initialPersonal } from '@/configuration/schema';
import { clearConfigurationCache } from '@/configuration/Provider';
import { TestWrapper } from '@/test/test-utils';
import Settings from './index';

vi.mock('./_components/profile-selector', () => ({ default: () => null }));

afterEach(() => {
  clearConfigurationCache();
  vi.unstubAllGlobals();
});

it('synchronises both mode pickers with the profile and keeps studio styling local', async () => {
  const active = { id: 'studio-profile', displayName: 'Studio', kind: 'main' };
  const writes: unknown[] = [];
  vi.stubGlobal('fetch', async (url: string, options?: RequestInit) => {
    const json = (value: unknown) => Response.json(value, { headers: { etag: '"1"' } });
    if (url === '/api/profiles') return json({ profiles: [active], active, activeProfileId: active.id });
    if (url === '/api/configuration') return json(initialBook);
    if (url === '/api/profile-configuration') {
      if (options?.method !== 'PUT') return json(initialPersonal);
      const next = JSON.parse(String(options.body));
      writes.push(next.values);
      return json(next);
    }
    return json([]);
  });
  render(
    <TestWrapper initialEntries={['/settings']}>
      <Settings />
    </TestWrapper>
  );
  await waitFor(() => expect(screen.getByRole('radio', { name: 'Material 3' })).toBeEnabled());
  fireEvent.click(screen.getByTestId('theme-dark'));
  fireEvent.click(screen.getByRole('button', { name: 'Open theme studio' }));
  const studio = within(screen.getByRole('dialog', { name: 'Theme studio' }));
  await waitFor(() => expect(studio.getByTestId('studio-mode-dark')).toBeChecked());
  fireEvent.click(studio.getByRole('button', { name: 'Soft' }));
  expect(document.documentElement.dataset.density).toBe('roomy');
  fireEvent.click(studio.getByTestId('studio-mode-light'));
  await waitFor(() => expect(screen.getByTestId('theme-light')).toBeChecked());
  expect(writes).toEqual([{ theme: 'dark' }, { theme: 'light' }]);
});
