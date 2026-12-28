import { test, expect, type Page } from './fixtures';

// Worker profiles persist between tests. Restore the original setting on teardown.
async function setLegacy(page: Page, value?: string) {
  const endpoint = '/api/profile-configuration';
  const current = await page.request.get(endpoint);
  expect(current.ok()).toBe(true);
  const profile = await current.json();
  const previous = profile.values.showN23;
  if (value === undefined) delete profile.values.showN23;
  else profile.values.showN23 = value;
  const saved = await page.request.put(endpoint, {
    headers: { 'If-Match': current.headers().etag },
    data: profile
  });
  expect(saved.ok()).toBe(true);
  return previous;
}

export const legacyTest = test.extend({
  page: async ({ page }, use) => {
    const previous = await setLegacy(page, 'true');
    try {
      await use(page);
    } finally {
      await setLegacy(page, previous);
    }
  }
});
