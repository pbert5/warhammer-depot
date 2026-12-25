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
  await page.getByRole('button', { name: 'Add custom', exact: true }).click();

  await page.getByLabel('Fighter name').fill('Patch');
  await page
    .getByRole('combobox', { name: 'Fighter type', exact: true })
    .selectOption('Goliath Forge Patcher');
  await expect(page.getByLabel('Experience')).toHaveValue('19');
  await expect(page.getByRole('spinbutton', { name: 'Armour save' })).toHaveValue('6');
  await expect(page.getByRole('button', { name: 'Remove Medicate' })).toBeVisible();
  const equipment = page.getByRole('combobox', { name: 'Equipment', exact: true });
  await equipment.selectOption('Chem slugger');
  await expect(page.getByRole('button', { name: 'Enlarge photo for Chem slugger' })).toBeVisible();
  await page.getByRole('button', { name: 'Add equipment', exact: true }).click();
  await expect(page.getByLabel('Chem slugger cost')).toHaveValue('45');
  await page.getByRole('button', { name: 'Save fighter', exact: true }).click();
  await expect(page.getByText('Patch', { exact: true })).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Edit Patch', exact: true }).click();
  await expect(page.getByLabel('Experience')).toHaveValue('19');
  await expect(page.getByRole('spinbutton', { name: 'Armour save' })).toHaveValue('6');
  await expect(page.getByRole('button', { name: 'Remove Medicate' })).toBeVisible();
  await expect(page.getByLabel('Chem slugger cost')).toHaveValue('45');
  await noOverflow(page);
});

test('offers the correct variant and starting equipment when recruiting', async ({ page }) => {
  await page.goto('/necromunda');
  await page.getByRole('button', { name: 'New gang', exact: true }).click();
  await page.getByLabel('Gang name').fill('Goliath variant test');
  await page
    .getByRole('combobox', { name: 'Gang type', exact: true })
    .selectOption('House Goliath');
  await page.locator('[name="variant"]').fill('Unborn');
  await page.getByRole('button', { name: 'Create gang', exact: true }).click();
  await page.getByRole('button', { name: 'Add fighter', exact: true }).click();
  await page.getByRole('button', { name: 'Add custom', exact: true }).click();
  const types = page.getByRole('combobox', { name: 'Fighter type', exact: true });
  await expect(types.locator('optgroup[label^="N26"] option')).toHaveCount(12);
  await expect(types.locator('option[value="Goliath Forge Despot"]')).toHaveCount(0);
  await types.selectOption('Goliath Unborn Doc');
  const gear = page.getByRole('combobox', { name: 'Equipment', exact: true });
  await expect(gear.locator('option[value="Medi skull"]')).toHaveCount(1);
  await types.selectOption('Goliath Malformed');
  await expect(gear.locator('option[value="Medi skull"]')).toHaveCount(0);
  await expect(gear.locator('option[value="Stub gun"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Remove Ground Pound' })).toBeVisible();
  await types.selectOption('Forge Tyrant');
  await expect(page.getByRole('spinbutton', { name: 'Armour save' })).toHaveCount(0);
  await expect(page.getByLabel('Experience')).toHaveValue('0');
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

  const variants = page.getByRole('button', { name: 'View Goliath Forge Boss details' }).first();
  await variants.click();
  const gallery = page.getByRole('dialog', { name: 'Goliath Forge Boss variants' });
  await expect(gallery.getByRole('region', { name: /Illustrated variants/ })).toBeVisible();
  await gallery.getByRole('button', { name: 'Enlarge illustrated variant 2 for Goliath Forge Boss' }).click();
  await expect(dialog).toHaveAccessibleName('Forge Boss with heavy flamer');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(gallery).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(gallery).toBeHidden();
  await expect(variants).toBeFocused();

  const decoded = await fighters.locator('img').evaluateAll(async (images) => {
    const loaded = images as HTMLImageElement[];
    loaded.forEach((image) => {
      image.loading = 'eager';
    });
    await Promise.all(loaded.map((image) => image.decode()));
    return loaded.every((image) => image.naturalWidth > 0);
  });
  expect(decoded).toBe(true);
  await expect(fighters.locator('img')).toHaveCount(12);
  for (const [button, heading, count] of [
    ['Armoury', 'Repurposed tools', 10],
    ['Skills & tactics', 'Muscle skills', 2],
    ['Heraldry', 'Gangs of legend', 7],
    ['Campaign', 'Side jobs', 0]
  ] as const) {
    await page.getByRole('button', { name: button, exact: true }).click();
    await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    const images = page.locator('main section img');
    await expect(images).toHaveCount(count);
    await images.evaluateAll(async (nodes) =>
      Promise.all(
        (nodes as HTMLImageElement[]).map(async (img) => {
          img.loading = 'eager';
          await img.decode();
          if (!img.naturalWidth || new URL(img.src).origin !== location.origin)
            throw new Error('Missing local journal photo');
        })
      )
    );
    await noOverflow(page);
  }
  await search.fill('Regrowth Treatments');
  await expect(page.getByRole('article')).toHaveCount(1);
  await expect(page.getByRole('article')).toContainText('Amneo-vats');
  await search.fill('not a name here');
  await expect(page.getByText(/No matches. Try a fighter/)).toBeVisible();
  await noOverflow(page);
});
