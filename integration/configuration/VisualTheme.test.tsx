import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { clearConfigurationCache, ConfigurationProvider, useConfiguration } from './Provider';
import { ThemeStyle, VisualThemePicker } from './VisualTheme';
import { initialBook, initialPersonal } from './schema';

const profile = vi.hoisted(() => ({ id: 'profile-a' }));
vi.mock('@/contexts/profile/context', () => ({
  useProfileContext: () => ({ profileId: profile.id, profile: { id: profile.id }, loading: false })
}));

function Controls() {
  const { profileId, error } = useConfiguration();
  return (
    <>
      <ThemeStyle />
      <VisualThemePicker key={profileId} />
      {error && <p role="alert">{error}</p>}
    </>
  );
}

const app = () => (
  <ConfigurationProvider>
    <Controls />
  </ConfigurationProvider>
);
const root = document.documentElement;
const radio = (name: string) => screen.getByRole('radio', { name });
const json = (value: unknown) => new Response(JSON.stringify(value), { headers: { etag: '"4"' } });

afterEach(() => {
  vi.unstubAllGlobals();
  clearConfigurationCache();
  profile.id = 'profile-a';
  root.classList.remove('dark');
});

it('saves just the visual choice to the active profile and restores it after switching', async () => {
  const original = {
    ...initialPersonal,
    packId: 'compact',
    favourites: ['glyph:boy:0'],
    values: { theme: 'dark', textScale: '105' }
  };
  const saved = { ...original, values: { ...original.values, visualTheme: 'WAAAGH!' } };
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(json(initialBook))
    .mockResolvedValueOnce(json(original))
    .mockResolvedValueOnce(json(saved))
    .mockResolvedValueOnce(json(initialBook))
    .mockResolvedValueOnce(
      json({ ...initialPersonal, values: { visualTheme: 'Transfem Puppygirl' } })
    )
    .mockResolvedValueOnce(json(initialBook))
    .mockResolvedValueOnce(json(saved));
  vi.stubGlobal('fetch', fetchMock);
  root.classList.add('dark');
  const view = render(app());
  expect(radio('Machine God')).toBeDisabled();
  await waitFor(() => expect(radio('Machine God')).toBeEnabled());
  expect(root).toHaveAttribute('data-depot-theme', 'machine-god');
  expect(radio('Matrix')).toBeInTheDocument();
  fireEvent.click(radio('WAAAGH!'));
  await waitFor(() => expect(radio('WAAAGH!')).toBeChecked());
  const [url, request] = fetchMock.mock.calls[2];
  expect(url).toBe('/api/profile-configuration');
  expect(request.method).toBe('PUT');
  expect(request.headers.get('x-depot-profile-id')).toBe('profile-a');
  expect(request.headers.get('if-match')).toBe('"4"');
  expect(JSON.parse(request.body)).toEqual(saved);
  expect(root).toHaveAttribute('data-depot-theme', 'ork');

  profile.id = 'profile-b';
  view.rerender(app());
  expect(root).not.toHaveAttribute('data-depot-theme', 'ork');
  await waitFor(() => expect(root).toHaveAttribute('data-depot-theme', 'puppygirl'));
  expect(radio('Transfem Puppygirl')).toBeChecked();
  profile.id = 'profile-a';
  view.rerender(app());
  await waitFor(() => expect(radio('WAAAGH!')).toBeEnabled());
  expect(root).toHaveAttribute('data-depot-theme', 'ork');
  expect(root).toHaveClass('dark');
  view.unmount();
  expect(root).not.toHaveAttribute('data-depot-theme');
});

it('keeps the confirmed theme when a profile save fails', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(json(initialBook))
      .mockResolvedValueOnce(json({ ...initialPersonal, values: { visualTheme: 'Classic Depot' } }))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'stale revision' }), { status: 412 })
      )
  );
  render(app());
  await waitFor(() => expect(radio('Classic Depot')).toBeChecked());
  fireEvent.click(radio('Transfem Puppygirl'));
  expect(await screen.findByRole('alert')).toHaveTextContent('stale revision');
  expect(radio('Classic Depot')).toBeChecked();
  expect(root).toHaveAttribute('data-depot-theme', 'classic');
});

it('selects Neon and retains the existing profile mix', async () => {
  const original = {
    ...initialPersonal,
    values: { puppyExtreme: 'false', neonCat: 'lime--gif', neonBalloon: 'none' }
  };
  const saved = { ...original, values: { ...original.values, visualTheme: 'Neon' } };
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(json(initialBook))
    .mockResolvedValueOnce(json(original))
    .mockResolvedValueOnce(json(saved));
  vi.stubGlobal('fetch', fetchMock);
  render(app());
  await waitFor(() => expect(radio('Neon')).toBeEnabled());
  fireEvent.click(radio('Neon'));
  await waitFor(() => expect(radio('Neon')).toBeChecked());
  expect(root).toHaveAttribute('data-depot-theme', 'neon');
  expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual(saved);
});
