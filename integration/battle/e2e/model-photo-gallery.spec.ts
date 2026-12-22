import { expect, test } from '@playwright/test';

test('loads the full-size portrait on demand and restores focus at phone width', async ({ page }) => {
  test.skip(process.env.DEPOT_EXPECT_MODEL_PHOTOS !== '1', 'Requires the published individual model library');
  await page.setViewportSize({ width: 360, height: 844 });
  const full = /\/model-photos\/space-marines\/intercessor-squad\/[^/]+\.webp$/;
  const photoRequests: string[] = [];
  const fullRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.includes('/model-photos/')) photoRequests.push(request.url());
    if (full.test(request.url())) fullRequests.push(request.url());
  });

  await page.goto('/faction/space-marines/datasheet/intercessor-squad');
  const gallery = page.getByTestId('published-model-portraits');
  await expect(gallery).toBeVisible();
  expect(photoRequests).toHaveLength(0);
  await gallery.locator('summary').click();
  const trigger = gallery.getByRole('button', { name: /enlarge/i }).first();
  await expect(trigger.locator('img')).toHaveAttribute('src', /\/thumbnails\//);
  await expect.poll(() => trigger.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  expect(fullRequests).toHaveLength(0);

  const preview = page.waitForResponse((response) => full.test(response.url()));
  await trigger.focus();
  await page.keyboard.press('Enter');
  expect((await preview).ok()).toBe(true);
  const dialog = page.getByTestId('model-portrait-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('img')).toHaveAttribute('src', full);
  await expect.poll(() => dialog.locator('img').evaluate((image: HTMLImageElement) =>
    Math.max(image.naturalWidth, image.naturalHeight)
  )).toBeGreaterThan(256);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('keeps the dedicated Boyz portraits and omits the library where no photos are indexed', async ({ page }) => {
  const photoRequests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.includes('/model-photos/')) photoRequests.push(request.url());
  });
  for (const path of ['/faction/orks/datasheet/boyz', '/faction/orks/datasheet/warboss']) {
    await page.goto(path);
    await expect(page.getByTestId('datasheet-profile')).toBeVisible();
    await expect(page.getByTestId('published-model-portraits')).toHaveCount(0);
  }
  expect(photoRequests).toHaveLength(0);
});

test('shows the dedicated Boyz loadout portraits on a phone', async ({ page }) => {
  test.skip(process.env.DEPOT_EXPECT_MODEL_PHOTOS !== '1', 'Requires the packaged model photos');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/faction/orks/datasheet/boyz');

  const wargear = page.locator('summary').filter({ hasText: 'Wargear & Options' });
  await wargear.click();
  const gallery = page.getByTestId('wargear-portraits');
  await expect(gallery).toBeVisible();
  await gallery.locator('summary').click();
  await expect(gallery.getByRole('listitem')).toHaveCount(11);
  await expect(gallery.getByRole('button', { name: 'Enlarge Boy with Burna portrait' })).toBeVisible();
});
