import { readFileSync } from 'node:fs';
import { test, expect, type Page } from './fixtures';

const catalogue: typeof import('../src/epic/catalogue.json') = JSON.parse(
  readFileSync(new URL('../src/epic/catalogue.json', import.meta.url), 'utf8')
);
const { profiles }: typeof import('../src/epic/profiles.json') = JSON.parse(
  readFileSync(new URL('../src/epic/profiles.json', import.meta.url), 'utf8')
);

test.skip(process.env.DEPOT_EXPECT_EPIC_ART !== '1', 'Requires the private Epic photo library');

const photoButton = (page: Page, name: string) =>
  page.getByRole('button', { name: 'Enlarge photo of ' + name, exact: true });
const details = (thumbnail: string) => thumbnail.replace('/thumbs/', '/large/');
const photoDialog = (page: Page) => page.getByTestId('epic-photo-dialog');
const thumbnailImages = (page: Page) => page.locator('main img[src^="/epic-art/"]');

test('publishes two decodable square sizes for every view of every Epic entry', async ({
  page
}) => {
  test.setTimeout(90_000);
  const thumbnails: string[] = [];
  async function collect(path: string, count: number) {
    await page.goto(path, { waitUntil: 'domcontentloaded' });
    await expect(thumbnailImages(page)).toHaveCount(count);
    thumbnails.push(
      ...(await thumbnailImages(page).evaluateAll((images) =>
        images.flatMap((image) => {
          const src = (image as HTMLImageElement).src;
          const views = Number(
            image.closest('button')?.title.match(/^View (\d+) photos/)?.[1] ?? 1
          );
          return Array.from({ length: views }, (_, i) =>
            src.replace(/\.1\.webp$/, '.' + (i + 1) + '.webp')
          );
        })
      ))
    );
  }

  const factions = new Set(profiles.map((profile) => profile.faction));
  await collect('/epic-40k/reference', factions.size);
  for (const faction of factions) {
    const path = '/epic-40k/reference/' + faction.toLowerCase();
    const lists = catalogue.detachments.filter((d) => d.faction === faction);
    await collect(path, profiles.filter((profile) => profile.faction === faction).length);
    await collect(path + '/detachments', lists.length);
    for (const detachment of lists) {
      await collect(path + '/detachments/' + detachment.id, 1 + detachment.entries.length);
    }
  }

  const unique = [...new Set(thumbnails)];
  expect(unique.filter((url) => url.endsWith('.1.webp'))).toHaveLength(172);
  expect(unique.length).toBeGreaterThan(172);
  const results = await page.evaluate(async (urls) => {
    async function size(src: string) {
      const image = new Image();
      image.src = src;
      await image.decode();
      return { w: image.naturalWidth, h: image.naturalHeight };
    }
    const failures = [];
    for (let index = 0; index < urls.length; index += 16) {
      await Promise.all(
        urls.slice(index, index + 16).map(async (src) => {
          try {
            const [thumb, full] = await Promise.all([
              size(src),
              size(src.replace('/thumbs/', '/large/'))
            ]);
            if (
              full.w !== full.h ||
              thumb.w !== thumb.h ||
              thumb.w !== 224 ||
              Math.max(full.w, full.h) <= 256 ||
              thumb.w > Math.min(256, full.w) ||
              thumb.h > Math.min(256, full.h)
            )
              failures.push(src);
          } catch {
            failures.push(src);
          }
        })
      );
    }
    return failures;
  }, unique);
  expect(results).toEqual([]);
});

test('loads the detail on demand and restores focus at 360 px', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  const requests: string[] = [];
  page.on('request', (request) => requests.push(new URL(request.url()).pathname));
  await page.goto('/epic-40k/reference/imperium');
  await page.getByLabel('Search Epic reference').fill('Robot');
  const trigger = photoButton(page, 'Robot');
  const thumb = trigger.locator('img');
  await expect
    .poll(() => thumb.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  const thumbnail = (await thumb.getAttribute('src'))!;
  const full = details(thumbnail);
  expect(requests.some((url) => url.includes('/epic-art/') && url.includes('/large/'))).toBe(false);
  await trigger.click();
  const dialog = photoDialog(page);
  await expect(dialog).toBeVisible();
  const image = dialog.locator(`img[src="${full}"]`);
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(256);
  expect(requests).toContain(full);
  await expect(dialog.locator('a')).toHaveCount(0);
  await expect(dialog.locator('figcaption')).toContainText('Wargaming Workshop');
  await expect(dialog.getByRole('status')).toContainText('1 / 4');
  const second = full.replace('.1.webp', '.2.webp');
  expect(requests).not.toContain(second);
  await dialog.getByRole('button', { name: 'Next portrait' }).click();
  await expect(dialog.locator('img:visible')).toHaveCount(1);
  await expect(dialog.locator('img:visible')).toHaveAttribute('src', second);
  await expect(dialog.getByRole('status')).toContainText('2 / 4');
  await page.keyboard.press('ArrowLeft');
  await expect(dialog.getByRole('status')).toContainText('1 / 4');
  await dialog.getByRole('button', { name: 'Previous portrait' }).click();
  await expect(dialog.getByRole('status')).toContainText('4 / 4');
  await page.keyboard.press('ArrowRight');
  await expect(dialog.locator('img:visible')).toHaveAttribute('src', full);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(361);
  const bounds = await dialog.boundingBox();
  expect(bounds!.x).toBeGreaterThanOrEqual(0);
  expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(361);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await page.getByRole('link', { name: 'Robot', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Robot', exact: true })).toBeVisible();
  await expect(photoButton(page, 'Robot').locator('img')).toHaveAttribute('src', thumbnail);
});

test('opens a detailed Land Raider portrait from the reference', async ({ page }) => {
  await page.goto('/epic-40k/reference/imperium');
  await photoButton(page, 'Land Raider').click();
  const dialog = photoDialog(page);
  await expect(dialog.locator('figcaption')).toContainText('Vaaish');
  const detail = dialog.locator('img[src*="/large/"]');
  await expect
    .poll(() => detail.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThanOrEqual(900);
});

test('a single photo needs no gallery controls', async ({ page }) => {
  await page.goto('/epic-40k/reference/eldar');
  await photoButton(page, 'Avatar').click();
  const dialog = photoDialog(page);
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: /portrait/ })).toHaveCount(0);
  await expect(dialog.locator('img:visible')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(photoButton(page, 'Avatar')).toBeFocused();
});

test('uses the thumbnail when a full-size photo fails to load', async ({ page }) => {
  await page.route('**/epic-art/*/large/*.webp', (route) => route.fulfill({ status: 404 }));
  await page.goto('/epic-40k/reference/orks');
  await page.getByLabel('Search Epic reference').fill('Stompa');
  const trigger = photoButton(page, 'Stompa');
  const thumbnail = (await trigger.locator('img').getAttribute('src'))!;
  await trigger.click();
  const dialog = photoDialog(page);
  const image = dialog.locator(`img[src="${thumbnail}"]`);
  await expect
    .poll(() => image.evaluate((element: HTMLImageElement) => element.naturalWidth))
    .toBeGreaterThan(0);
  await dialog.getByRole('button', { name: 'Close photo', exact: true }).click();
  await expect(trigger).toBeFocused();
});

test('enlarges in the unit picker without selecting an entry or changing a saved army', async ({
  page,
  request,
  e2eProfileId
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const id = 'epic-photos-' + Date.now();
  const headers = { 'x-depot-profile-id': e2eProfileId };
  const army = {
    gameSystem: 'epic-40k',
    version: 1,
    id,
    revision: 0,
    name: 'Photo check warband',
    faction: 'Orks',
    budget: 40,
    notes: '',
    detachments: [
      {
        id: 'warband',
        name: 'Ork Warband',
        template: 'E40K_Ork_Warband',
        notes: '',
        entries: [
          { id: 'orks', name: 'Ork Unit', role: 'Main force', quantity: 2, points: 9, notes: '' },
          {
            id: 'custom',
            name: 'Handmade test unit',
            role: 'Support',
            quantity: 1,
            points: 4,
            notes: ''
          }
        ]
      }
    ]
  };
  expect((await request.post('/api/epic-armies', { headers, data: army })).status()).toBe(200);
  try {
    await page.goto('/epic-40k/armies/' + id);
    await expect(photoButton(page, 'Ork Unit')).toBeVisible();
    await expect(page.getByText('2 stands · typically 10 models', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: '2× Ork Unit' }).click();
    await expect(page.locator('dialog[open]')).toContainText('Model breakdown');
    await expect(page.locator('dialog[open]')).toContainText('2 stands · typically 10 models');
    await page.keyboard.press('Escape');
    await expect(page.getByText('Handmade test unit', { exact: false })).toBeVisible();
    await expect(photoButton(page, 'Handmade test unit')).toHaveCount(0);
    await page.getByRole('button', { name: 'Add unit', exact: true }).click();
    await page.getByLabel('Search units').fill('Ork Unit');
    const picker = page.locator('dialog[open]').filter({ has: page.getByLabel('Search units') });
    const pickerPhoto = picker.getByRole('button', {
      name: 'Enlarge photo of Ork Unit',
      exact: true
    });
    await pickerPhoto.click();
    await expect(photoDialog(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(photoDialog(page)).toHaveCount(0);
    await expect(pickerPhoto).toBeFocused();
    await expect(
      picker.getByRole('button', { name: /Main force.*Ork Unit.*9 pts/i })
    ).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(picker).toHaveCount(0);
    await expect(page.getByText('2× Ork Unit')).toBeVisible();
    expect(await (await request.get('/api/epic-armies/' + id, { headers })).json()).toEqual(army);
  } finally {
    await request.delete('/api/epic-armies/' + id, { headers: { ...headers, 'If-Match': '0' } });
  }
});
