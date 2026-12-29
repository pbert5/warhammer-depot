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
  expect(radio('Material 3')).toBeChecked();
  expect(root).toHaveAttribute('data-depot-theme', 'material');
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

it('selects Nyan and retains the existing profile mix', async () => {
  const original = {
    ...initialPersonal,
    values: { puppyExtreme: 'false', neonCat: 'lime--gif', neonBalloon: 'none' }
  };
  const saved = { ...original, values: { ...original.values, visualTheme: 'Nyan' } };
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(json(initialBook))
    .mockResolvedValueOnce(json(original))
    .mockResolvedValueOnce(json(saved));
  vi.stubGlobal('fetch', fetchMock);
  render(app());
  await waitFor(() => expect(radio('Nyan')).toBeEnabled());
  fireEvent.click(radio('Nyan'));
  await waitFor(() => expect(radio('Nyan')).toBeChecked());
  expect(root).toHaveAttribute('data-depot-theme', 'neon');
  expect(JSON.parse(fetchMock.mock.calls[2][1].body)).toEqual(saved);
});

it('keeps Test effects personal and restores the selected finish after changing themes', async () => {
  const contents = {
    ...initialPersonal,
    packId: 'compact',
    favourites: ['glyph:boy:0'],
    values: { visualTheme: 'Test', theme: 'dark', testSwitch: 'sky', testDepth: '5' }
  };
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce(json(initialBook))
    .mockResolvedValueOnce(json(contents))
    .mockImplementation((_url, request) => Promise.resolve(json(JSON.parse(request.body))));
  vi.stubGlobal('fetch', fetchMock);
  const view = render(app());
  await waitFor(() => expect(radio('Soft')).toBeChecked());
  expect(root).toHaveAttribute('data-test-switch', 'sky');
  expect(root).toHaveAttribute('data-test-depth', '5');
  fireEvent.click(radio('Flat'));
  await waitFor(() => expect(root).toHaveAttribute('data-test-finish', 'flat'));
  expect(screen.queryByRole('slider')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('switch', { name: 'Raised sheets' }));
  await waitFor(() => expect(root.dataset.testEffects).not.toContain('panels'));
  expect(root.dataset.testEffects).toContain('keywords');
  fireEvent.click(radio('Classic Depot'));
  await waitFor(() => expect(root).toHaveAttribute('data-depot-theme', 'classic'));
  expect(root).not.toHaveAttribute('data-test-effects');
  expect(root).not.toHaveAttribute('data-test-finish');
  expect(screen.queryByTestId('test-settings')).not.toBeInTheDocument();
  fireEvent.click(radio('Test'));
  await waitFor(() => expect(radio('Flat')).toBeChecked());
  expect(screen.getByRole('switch', { name: 'Raised sheets' })).not.toBeChecked();
  fireEvent.click(screen.getByRole('button', { name: 'Reset effects' }));
  await waitFor(() => expect(radio('Soft')).toBeChecked());
  expect(JSON.parse(fetchMock.mock.calls.at(-1)![1].body)).toEqual({
    ...contents,
    values: { visualTheme: 'Test', theme: 'dark' }
  });
  view.unmount();
  expect(root).not.toHaveAttribute('data-test-switch');
  expect(root).not.toHaveAttribute('data-test-tint');
});

it('restores confirmed Test options on a failed save and drops them on a profile switch', async () => {
  vi.stubGlobal(
    'fetch',
    vi
      .fn()
      .mockResolvedValueOnce(json(initialBook))
      .mockResolvedValueOnce(
        json({ ...initialPersonal, values: { visualTheme: 'Test', testTint: 'rose' } })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ error: 'stale revision' }), { status: 412 })
      )
      .mockResolvedValueOnce(json(initialBook))
      .mockResolvedValueOnce(json({ ...initialPersonal, values: { visualTheme: 'Test' } }))
  );
  const view = render(app());
  await waitFor(() => expect(radio('rose')).toBeChecked());
  fireEvent.click(radio('blue'));
  expect(await screen.findByRole('alert')).toHaveTextContent('stale revision');
  expect(root).toHaveAttribute('data-test-tint', 'rose');
  profile.id = 'profile-b';
  view.rerender(app());
  await waitFor(() => expect(root).toHaveAttribute('data-test-tint', 'teal'));
});
