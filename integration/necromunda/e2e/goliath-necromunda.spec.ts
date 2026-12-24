import { test, expect, type Page } from './fixtures';

const noOverflow = async (page: Page) => {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('main, dialog[open], dialog[open] [role=dialog] > div')]
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .map((element) => element.tagName)
    )
  ).toEqual([]);
};

test('recruits and persists a House Goliath N26 Forge Patcher', async ({ page }) => {
  await page.goto('/necromunda');
  await page.getByRole('button', { name: 'New gang', exact: true }).click();
  await page.getByLabel('Gang name').fill('Goliath N26 test gang');
  await page
    .getByRole('combobox', { name: 'Gang type', exact: true })
    .selectOption('House Goliath');
  await page.getByRole('button', { name: 'Create gang', exact: true }).click();
  await page.getByRole('button', { name: 'Add fighter', exact: true }).click();

  await page.getByLabel('Fighter name').fill('Patch');
  await page
    .getByRole('combobox', { name: 'Fighter type', exact: true })
    .selectOption('Goliath Forge Patcher');
  await expect(page.getByLabel('Experience')).toHaveValue('19');
  await expect(page.getByLabel('Armour save')).toHaveValue('6');
  await expect(page.getByRole('button', { name: 'Remove Medicate' })).toBeVisible();
  await page.getByRole('button', { name: 'Save fighter', exact: true }).click();
  await expect(page.getByText('Patch', { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Edit Patch', exact: true }).click();
  await expect(page.getByLabel('Experience')).toHaveValue('19');
  await expect(page.getByLabel('Armour save')).toHaveValue('6');
  await expect(page.getByRole('button', { name: 'Remove Medicate' })).toBeVisible();
  await noOverflow(page);
});

test('reviews the House Goliath guide at desktop and narrow widths', async ({ page }) => {
  await page.goto('/necromunda/reference');
  await page.getByRole('link', { name: /The House of Chains/i }).click();
  const fighters = page.getByTestId('goliath-fighters');
  await expect(fighters.locator('article')).toHaveCount(17);

  const gangList = page.getByRole('combobox', { name: 'Gang list', exact: true });
  await expect(gangList).toHaveValue('');
  await gangList.selectOption('Furnace Brutes');
  await expect(fighters.locator('article')).toHaveCount(12);
  await gangList.selectOption('Unborn');
  await expect(fighters.locator('article')).toHaveCount(12);

  const search = page.getByLabel('Search House Goliath', { exact: true });
  await search.fill('Scar Tissue');
  await expect(page.getByText('Scar Tissue', { exact: true })).toBeVisible();
  await search.clear();
  await expect(fighters.locator('article')).toHaveCount(12);

  const photoButton = page
    .getByRole('button', {
      name: 'Enlarge photo for Goliath Forge Boss'
    })
    .first();
  await photoButton.focus();
  await photoButton.press('Enter');
  const dialog = page.getByTestId('necromunda-photo-dialog');
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute('aria-label', 'Forge Boss with stub gun and forge hammer');
  await page.keyboard.press('ArrowRight');
  await expect(dialog).toHaveAttribute('aria-label', 'Forge Boss with heavy flamer');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(photoButton).toBeFocused();

  const decoded = await fighters.locator('img').evaluateAll(async (images) => {
    const loaded = images as HTMLImageElement[];
    loaded.forEach((image) => {
      image.loading = 'eager';
    });
    await Promise.all(loaded.map((image) => image.decode()));
    return loaded.every((image) => image.naturalWidth > 0);
  });
  expect(decoded).toBe(true);
  await noOverflow(page);
});
