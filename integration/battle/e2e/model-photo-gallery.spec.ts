import { expect, test } from '@playwright/test';

test('loads the full-size portrait on demand and restores focus at phone width', async ({ page }) => {
  test.skip(process.env.DEPOT_EXPECT_MODEL_PHOTOS !== '1', 'Requires the published individual model library');
  await page.setViewportSize({ width: 360, height: 844 });
  const full = /\/model-photos\/space-marines\/intercessor-squad\/[^/]+\.webp$/;
  const fullRequests: string[] = [];
  page.on('request', (request) => {
    if (full.test(request.url())) fullRequests.push(request.url());
  });

  await page.goto('/faction/space-marines/datasheet/intercessor-squad');
  const gallery = page.getByTestId('rules-model').getByTestId('published-model-portraits');
  await expect(gallery).toBeVisible();
  const thumbnails = gallery.getByRole('button', { name: /enlarge/i });
  const trigger = thumbnails.nth(1);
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
  const openedPhoto = await dialog.locator('img').getAttribute('src');
  await expect.poll(() => dialog.locator('img').evaluate((image: HTMLImageElement) =>
    Math.max(image.naturalWidth, image.naturalHeight)
  )).toBeGreaterThan(256);
  expect(new Set(fullRequests).size).toBe(1);

  const next = dialog.getByRole('button', { name: 'Next portrait' });
  await next.click();
  await expect(dialog.getByRole('heading')).toHaveText(/^Intercessor Squad 3\b/);
  await expect(dialog.locator('img')).toHaveAttribute('src', full);
  await expect(dialog.locator('img')).not.toHaveAttribute('src', openedPhoto!);
  await expect(next).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(dialog.getByRole('heading')).toHaveText(/^Intercessor Squad 2\b/);
  await expect(dialog.locator('img')).toHaveAttribute('src', openedPhoto!);
  await dialog.getByRole('button', { name: 'Previous portrait' }).click();
  await expect(dialog.getByRole('heading')).toHaveText(/^Intercessor Squad 1\b/);

  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
});

test('groups published portraits beside their corresponding Ork stat rows', async ({ page }) => {
  test.skip(process.env.DEPOT_EXPECT_MODEL_PHOTOS !== '1', 'Requires the published individual model library');
  await page.setViewportSize({ width: 390, height: 844 });
  const manifests: string[] = [];
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.startsWith('/model-photos/orks/kommandos/index-')) {
      manifests.push(request.url());
    }
  });

  await page.goto('/faction/orks/datasheet/kommandos');
  const headings = page.getByTestId('rules-model');
  const kommandos = headings.filter({ hasText: 'Kommando' }).getByTestId('published-model-portraits');
  const nob = headings.filter({ hasText: 'Nob' }).getByTestId('published-model-portraits');
  await expect(kommandos.getByRole('button', { name: / · Kommando( · Burna)? portrait$/ })).toHaveCount(9);
  await expect(nob.getByRole('button', { name: / · Nob portrait$/ })).toHaveCount(1);
  expect(manifests).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

for (const [slug, roles] of [
  ['gretchin', { Gretchin: 10 }],
  ['beast-snagga-boyz', { 'Beast Snagga Boy': 9, Nob: 1 }],
  ['breaka-boyz', { 'Breaka Boy': 5, Nob: 1 }]
] as const) {
  test(`shows a full ${slug} squad in the individual gallery`, async ({ page }) => {
    test.skip(process.env.DEPOT_EXPECT_MODEL_PHOTOS !== '1', 'Requires the published individual model library');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/faction/orks/datasheet/${slug}`);
    const gallery = page.getByTestId('published-model-portraits');

    for (const [role, count] of Object.entries(roles)) {
      const photos = gallery.getByRole('button', {
        name: new RegExp(` · ${role}(?: · .+)? portrait$`)
      });
      await expect(photos).toHaveCount(count);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
}

for (const [slug, name, minimumWidth] of [
  ['gretchin', 'Gretchin', 2000],
  ['runtherd', 'Runtherd', 800],
  ['boyz', 'Boyz', 1840],
  ['beast-snagga-boyz', 'Beast Snagga Boyz', 920]
] as const) {
  test(`opens the full-size ${name} unit photo`, async ({ page }) => {
    test.skip(process.env.DEPOT_EXPECT_MODEL_PHOTOS !== '1', 'Requires the packaged unit photos');
    await page.goto(`/faction/orks/datasheet/${slug}`);
    const trigger = page.getByRole('button', { name: `Enlarge photo of ${name}`, exact: true });
    await trigger.click();
    const photo = page.getByTestId('unit-photo-dialog').getByAltText(name, { exact: true });
    await expect.poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth))
      .toBeGreaterThanOrEqual(minimumWidth);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  });
}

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
  const trigger = gallery.getByRole('button', { name: 'Enlarge Boy with Burna portrait' });
  await trigger.click();
  const dialog = page.getByTestId('model-portrait-dialog');
  await dialog.getByRole('button', { name: 'Next portrait' }).click();
  await expect(dialog.getByRole('heading')).toHaveText('Nob with Kustom Choppa + Kombi-skorcha — Kustom Choppa reference');
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('heading')).toHaveText('Nob with Kustom Choppa + Kombi-skorcha — Kombi-skorcha reference');
  await dialog.getByRole('button', { name: 'Close portrait' }).click();
  await expect(trigger).toBeFocused();
});

test('browses the model portraits in a profile and hides controls for a single portrait', async ({ page }) => {
  test.skip(process.env.DEPOT_EXPECT_MODEL_PHOTOS !== '1', 'Requires the packaged Boyz photos');
  await page.goto('/faction/orks/datasheet/boyz');
  const profile = page.getByTestId('datasheet-profile');
  const dialog = page.getByTestId('model-portrait-dialog');
  await profile.getByRole('button', { name: 'Enlarge Boy 1 portrait' }).click();
  await dialog.getByRole('button', { name: 'Previous portrait' }).click();
  await expect(dialog.getByRole('heading')).toHaveText('Boy 9');
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByRole('heading')).toHaveText('Boy 1');
  await page.keyboard.press('Escape');
  await profile.getByRole('button', { name: 'Enlarge Nob 1 portrait' }).click();
  await expect(dialog.getByRole('heading')).toHaveText('Nob 1');
  await expect(dialog.getByRole('button', { name: /previous portrait|next portrait/i })).toHaveCount(0);
});
