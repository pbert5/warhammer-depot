import { expect, test, type Page } from './fixtures';
import { existsSync, readFileSync } from 'node:fs';
import type { Faction } from '../src/aos/catalogue';
const catalogue: { factions: Faction[] } = JSON.parse(
  readFileSync(new URL('../src/aos/catalogue.json', import.meta.url), 'utf8')
);

// Compose provides the list of every distinct image, including terrain and spell models.
const inventory = new URL('./aos-art-files.txt', import.meta.url);
test.skip(!existsSync(inventory), 'Requires the private AoS photo library');

const profiles = catalogue.factions.flatMap((faction) =>
  faction.units.map((unit) => ({ ...unit, faction: faction.name }))
);
const photoImages = (page: Page) => page.locator('main img[src^="/aos-art/thumbs/"]');
const photoButton = (page: Page, name: string) =>
  page.getByRole('button', { name: 'Enlarge photo of ' + name, exact: true });
const photoDialog = (page: Page) => page.getByTestId('aos-photo-dialog');

test('decodes every AoS thumbnail and large photo and renders all 959 profiles', async ({
  page
}) => {
  test.setTimeout(120_000);
  await page.goto('/age-of-sigmar/reference', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Include Legends units').check();

  while (await page.getByRole('button', { name: 'Show more units', exact: true }).count()) {
    await page.getByRole('button', { name: 'Show more units', exact: true }).click();
  }

  await expect(photoImages(page)).toHaveCount(profiles.length);
  expect(profiles.length).toBe(959);
  const thumbnails = await photoImages(page).evaluateAll((images) =>
    images.map((image) => (image as HTMLImageElement).currentSrc || (image as HTMLImageElement).src)
  );
  expect(
    thumbnails.every((src) => /\/aos-art\/thumbs\/[^/]+\.webp$/.test(new URL(src).pathname))
  ).toBe(true);
  const files = readFileSync(inventory, 'utf8').trim().split('\n');
  const pairs = files.map((file) => ({
    thumbnail: '/aos-art/thumbs/' + file,
    large: '/aos-art/large/' + file
  }));
  const paths = new Set(pairs.map((pair) => pair.thumbnail));
  expect(thumbnails.every((src) => paths.has(new URL(src).pathname))).toBe(true);

  const failures = await page.evaluate(async (urls) => {
    const decode = async (url: string) => {
      const image = new Image();
      image.src = url;
      await image.decode();
      return { width: image.naturalWidth, height: image.naturalHeight };
    };
    const failed: string[] = [];
    for (let index = 0; index < urls.length; index += 16) {
      await Promise.all(
        urls.slice(index, index + 16).map(async ({ thumbnail, large }) => {
          try {
            const [small, full] = await Promise.all([decode(thumbnail), decode(large)]);
            if (
              Math.max(small.width, small.height) !== 240 ||
              Math.max(full.width, full.height) < 800
            )
              failed.push(thumbnail);
          } catch {
            failed.push(thumbnail);
          }
        })
      );
    }
    return failed;
  }, pairs);
  expect(failures).toEqual([]);
});

test('covers every faction, including Legends-only profiles', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/age-of-sigmar/reference', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Include Legends units').check();
  const factionFilter = page.getByText(/^Faction ·/).locator('..');
  await factionFilter.locator('summary').click();
  for (const entry of catalogue.factions) {
    if (await page.getByRole('button', { name: /Clear faction/i }).isEnabled())
      await page.getByRole('button', { name: /Clear faction/i }).click();
    await factionFilter.getByRole('checkbox', { name: entry.name, exact: true }).check();
    while (await page.getByRole('button', { name: 'Show more units', exact: true }).count()) {
      await page.getByRole('button', { name: 'Show more units', exact: true }).click();
    }
    await expect(photoImages(page)).toHaveCount(entry.units.length);
    await expect(factionFilter).toContainText('1 selected');
    const labels = await page
      .locator('main button[aria-label^="Enlarge photo of "]')
      .evaluateAll((buttons) => buttons.map((b) => b.getAttribute('aria-label')).sort());
    expect(labels).toEqual(entry.units.map((unit) => 'Enlarge photo of ' + unit.name).sort());
  }
});

test('loads large art on demand at mobile width, falls back, and restores focus', async ({
  page
}) => {
  await page.setViewportSize({ width: 360, height: 844 });
  const requests: string[] = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  await page.goto('/age-of-sigmar/reference', { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Search units').fill('Liberators');
  const trigger = photoButton(page, 'Liberators');
  const thumbnail = (await trigger.locator('img').getAttribute('src'))!;
  const large = thumbnail.replace('/thumbs/', '/large/');
  expect(requests.includes(large)).toBe(false);
  await trigger.focus();
  await trigger.press('Enter');
  const dialog = photoDialog(page);
  await expect(dialog).toBeVisible();
  const image = dialog.locator(`img[src="${large}"]`);
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(256);
  expect(requests).toContain(large);
  await dialog.getByRole('button', { name: 'Zoom in on photo' }).click();
  expect(await image.evaluate((img: HTMLImageElement) => img.clientWidth)).toBeGreaterThan(360);
  await dialog.getByRole('button', { name: 'Fit photo to screen' }).click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
  const bounds = await dialog.boundingBox();
  expect(bounds).not.toBeNull();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(361);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();

  await page.route('**/aos-art/large/*.webp', (route) => route.fulfill({ status: 404 }));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByLabel('Search units').fill('Liberators');
  const fallbackTrigger = photoButton(page, 'Liberators');
  const fallback = page.waitForResponse(
    (response) => new URL(response.url()).pathname === large && response.status() === 404
  );
  await fallbackTrigger.click();
  await fallback;
  const fallbackImage = photoDialog(page).locator(`img[src="${thumbnail}"]`);
  await expect(fallbackImage).toBeVisible();
  await expect
    .poll(() => fallbackImage.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);
  await photoDialog(page).getByRole('button', { name: 'Close photo', exact: true }).click();
  await expect(fallbackTrigger).toBeFocused();
  await page.route('**/aos-art/thumbs/*.webp', (route) => route.fulfill({ status: 404 }));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.getByLabel('Search units').fill('Liberators');
  await expect(fallbackTrigger.getByText('No preview')).toBeVisible();
  await fallbackTrigger.click();
  await expect(photoDialog(page).getByText('Photo unavailable.')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(fallbackTrigger).toBeFocused();
});

test('renders all 28 faction photos in the faction picker', async ({ page }) => {
  expect(catalogue.factions).toHaveLength(28);
  await page.route('**/api/aos-armies', (route) => route.fulfill({ json: [] }));
  await page.goto('/age-of-sigmar', { waitUntil: 'domcontentloaded' });
  const alliances = page.getByRole('group', { name: 'Grand Alliance' });
  for (const alliance of ['Order', 'Chaos', 'Death', 'Destruction']) {
    const expected = catalogue.factions.filter((faction) => faction.alliance === alliance);
    await alliances.getByRole('button', { name: alliance, exact: true }).click();
    const cards = page.locator('main button[aria-label^="Start army with "]');
    await expect(cards).toHaveCount(expected.length);
    for (const faction of expected) {
      const image = photoButton(page, faction.name).locator('img[src^="/aos-art/thumbs/"]');
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((img: HTMLImageElement) => img.decode());
    }
  }
});

test('keeps art usable through army, unit detail, and edit flows', async ({
  page,
  request,
  e2eProfileId
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/age-of-sigmar/reference?faction=Stormcast+Eternals');
  await page.getByLabel('Search units').fill('Liberators');
  await page.getByRole('link', { name: 'Start army with Liberators', exact: true }).click();
  await page.getByLabel('Army name').fill('AoS photo acceptance');
  const form = page.getByTestId('aos-army-editor');
  await form.getByText('Faction rules & notes').click();
  await form.getByLabel('Manifestation lore', { exact: true }).fill('Forbidden Power');
  await form.getByLabel('Faction terrain', { exact: true }).fill('Stormreach Portal');
  for (const name of ['Forbidden Power', 'Stormreach Portal']) {
    const option = form.getByRole('button', { name: 'Enlarge photo of ' + name });
    await option.click();
    const dialog = photoDialog(page);
    await expect(dialog.getByRole('button', { name: 'Zoom in on photo' })).toBeEnabled();
    await expect(dialog.getByText('Representative photo')).toHaveCount(
      name === 'Forbidden Power' ? 1 : 0
    );
    await page.keyboard.press('Escape');
    await expect(option).toBeFocused();
  }
  await page.getByRole('button', { name: 'Create army', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'AoS photo acceptance' })).toBeVisible();
  const armyId = new URL(page.url()).pathname.split('/').pop()!;

  try {
    const unit = page.getByRole('button', { name: 'Liberators', exact: true });
    await unit.click();
    const details = page.getByRole('dialog', { name: 'Liberators', exact: true });
    const detailsPhoto = details.getByRole('button', {
      name: 'Enlarge photo of Liberators',
      exact: true
    });
    await expect(detailsPhoto).toBeVisible();
    await detailsPhoto.click();
    await expect(photoDialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(photoDialog(page)).toHaveCount(0);
    await details.getByRole('button', { name: 'Edit unit', exact: true }).click();
    const editor = page.getByRole('dialog', { name: 'Edit unit', exact: true });
    await expect(editor).toBeVisible();
    await editor.getByRole('button', { name: 'Save unit', exact: true }).click();
    await expect(details).toBeVisible();
    await details.getByRole('button', { name: 'Close', exact: true }).click();

    await page.getByRole('button', { name: 'Add unit', exact: true }).click();
    const picker = page.getByRole('dialog', { name: 'Add unit', exact: true });
    await picker.getByLabel('Search units').fill('Liberators');
    const pickerPhoto = picker.getByRole('button', {
      name: 'Enlarge photo of Liberators',
      exact: true
    });
    await pickerPhoto.click();
    await expect(photoDialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(pickerPhoto).toBeFocused();
    await page.keyboard.press('Escape');
  } finally {
    const current = await request.get('/api/aos-armies/' + encodeURIComponent(armyId), {
      headers: { 'x-depot-profile-id': e2eProfileId }
    });
    if (current.ok()) {
      const saved = (await current.json()) as { revision: number };
      await request.delete('/api/aos-armies/' + encodeURIComponent(armyId), {
        headers: { 'x-depot-profile-id': e2eProfileId, 'If-Match': String(saved.revision) }
      });
    }
  }
});
