async function request<T>(
  resource: 'armies' | 'collections',
  profileId: string,
  id?: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch('/api/aos-' + resource + (id ? '/' + encodeURIComponent(id) : ''), {
    ...options,
    cache: 'no-store',
    headers: {
      'content-type': 'application/json',
      'x-depot-profile-id': profileId,
      ...options.headers
    }
  });
  const label = resource === 'armies' ? 'army' : 'collection';
  if (response.status === 412)
    throw new Error(`This ${label} changed in another window. Reload before editing it again.`);
  if (response.status === 404)
    throw new Error(`This ${label} is unavailable in the current profile.`);
  if (!response.ok)
    throw new Error(
      (await response.json().catch(() => null))?.error || 'Could not reach Depot. Try again.'
    );
  return response.status === 204 ? (undefined as T) : response.json();
}

export const requestArmy = <T>(profileId: string, id?: string, options?: RequestInit) =>
  request<T>('armies', profileId, id, options);

export const requestCollection = <T>(profileId: string, id?: string, options?: RequestInit) =>
  request<T>('collections', profileId, id, options);
