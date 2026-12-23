import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { clearConfigurationCache, ConfigurationProvider, useConfiguration } from './Provider';
import { initialBook, initialPersonal } from './schema';

const profile = vi.hoisted(() => ({ id: 'profile-a' }));
vi.mock('@/contexts/profile/context', () => ({
  useProfileContext: () => ({ profileId: profile.id, profile: { id: profile.id }, loading: false })
}));

const Consumer = () => {
  const configuration = useConfiguration();
  return (
    <output data-testid="state">
      {JSON.stringify({
        loading: configuration.loading,
        error: configuration.error,
        profileId: configuration.profileId,
        value: configuration.values.showFluff
      })}
    </output>
  );
};

const json = (value: unknown, etag: string) =>
  new Response(JSON.stringify(value), {
    status: 200,
    headers: { 'content-type': 'application/json', etag }
  });

beforeEach(() => {
  vi.restoreAllMocks();
  clearConfigurationCache();
  profile.id = 'profile-a';
});

describe('ConfigurationProvider', () => {
  it('loads a personal snapshot with the active profile and exposes its resolved values', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(initialBook, '"book-1"'))
      .mockResolvedValueOnce(
        json({ ...initialPersonal, values: { showFluff: 'false' } }, '"personal-a"')
      );
    vi.stubGlobal('fetch', fetchMock);

    render(
      <ConfigurationProvider>
        <Consumer />
      </ConfigurationProvider>
    );

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('"loading":false'));
    expect(fetchMock.mock.calls[1][0]).toBe('/api/profile-configuration');
    expect(fetchMock.mock.calls[1][1].headers['x-depot-profile-id']).toBe('profile-a');
    expect(screen.getByTestId('state')).toHaveTextContent('"value":"false"');
  });

  it('keeps a late response from an earlier profile out of the new profile state', async () => {
    let releaseOld: ((response: Response) => void) | undefined;
    const oldPersonal = new Promise<Response>((resolve) => {
      releaseOld = resolve;
    });
    const fetchMock = vi.fn((url: string) => {
      if (url === '/api/configuration') return Promise.resolve(json(initialBook, '"book-1"'));
      return profile.id === 'profile-a'
        ? oldPersonal
        : Promise.resolve(
            json({ ...initialPersonal, values: { showFluff: 'false' } }, '"personal-b"')
          );
    });
    vi.stubGlobal('fetch', fetchMock);
    const { rerender } = render(
      <ConfigurationProvider>
        <Consumer />
      </ConfigurationProvider>
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));

    profile.id = 'profile-b';
    rerender(
      <ConfigurationProvider>
        <Consumer />
      </ConfigurationProvider>
    );
    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/profile-configuration',
        expect.objectContaining({
          headers: { 'x-depot-profile-id': 'profile-b' }
        })
      )
    );
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('"value":"false"'));

    await act(async () =>
      releaseOld?.(json({ ...initialPersonal, values: { showFluff: 'true' } }, '"personal-a"'))
    );
    expect(screen.getByTestId('state')).toHaveTextContent('"value":"false"');
  });

  it('preserves a sparse draft and reports a stale write conflict', async () => {
    const conflict = new Response(JSON.stringify({ error: 'stale revision' }), {
      status: 412,
      statusText: 'Precondition Failed',
      headers: { 'content-type': 'application/json' }
    });
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(initialBook, '"book-1"'))
      .mockResolvedValueOnce(json(initialPersonal, '"personal-a"'))
      .mockResolvedValueOnce(conflict);
    vi.stubGlobal('fetch', fetchMock);
    let save: ((personal: typeof initialPersonal) => Promise<void>) | undefined;
    const Editor = () => {
      const configuration = useConfiguration();
      save = configuration.savePersonal;
      return <Consumer />;
    };
    render(
      <ConfigurationProvider>
        <Editor />
      </ConfigurationProvider>
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    await act(async () => {
      await expect(save?.({ ...initialPersonal, values: { showFluff: 'false' } })).rejects.toThrow(
        'stale revision'
      );
    });
    await waitFor(() =>
      expect(screen.getByTestId('state')).toHaveTextContent('"error":"stale revision"')
    );
  });
});
