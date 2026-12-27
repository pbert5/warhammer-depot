import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

test('keeps the selected profile with the browser’s persistent cookies', async ({ browser, page, baseURL }) => {
  const create = async () => {
    const displayName = `Persistence ${randomUUID().slice(0, 8)}`;
    const response = await page.request.post('/api/profiles', { data: { displayName, kind: 'e2e' } });
    await expect(response).toBeOK();
    return { id: (await response.json()).id as string, displayName };
  };
  const profile = await create();
  const profileCookie = async () => {
    const cookie = (await page.context().cookies()).find(({ name }) => name === 'depot_profile_id');
    expect(cookie).toMatchObject({ value: profile.id, httpOnly: true, sameSite: 'Lax', path: '/' });
    expect(cookie!.expires).toBeGreaterThan(Date.now() / 1000 + 30 * 24 * 60 * 60);
    return cookie!;
  };

  await profileCookie();
  await create();
  await expect(await page.request.post(`/api/profiles/${profile.id}/select`)).toBeOK();
  const cookie = await profileCookie();
  const reopened = await browser.newContext({
    baseURL,
    storageState: { cookies: [cookie], origins: [] }
  });
  try {
    const nextPage = await reopened.newPage();
    await nextPage.goto('/settings');
    await expect(nextPage.getByTestId('current-profile')).toHaveText(profile.displayName);
  } finally {
    await reopened.close();
  }
});
