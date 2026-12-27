import { test, expect, type Page } from './fixtures';

async function fits(page: Page) {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('html, main, dialog[open], dialog[open] [role=dialog] > div')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName)
    )
  ).toEqual([]);
}

async function createCollection(page: Page, name = `AoS collection ${Date.now()}`) {
  await page.goto('/age-of-sigmar');
  const primary = page.getByRole('link', { name: 'Collections', exact: true });
  await expect(primary).toBeVisible();
  await primary.click();
  await expect(page).toHaveURL(/\/age-of-sigmar\/collections\/?$/);
  await page.getByRole('button', { name: /New collection/i }).click();
  const sheet = page.getByRole('dialog', { name: /New collection/i });
  await sheet.getByLabel('Collection name').fill(name);
  await sheet.getByRole('combobox', { name: 'Faction', exact: true }).selectOption({
    label: 'Stormcast Eternals'
  });
  await sheet.getByRole('button', { name: /Create collection/i }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  return name;
}

async function addLiberators(page: Page, quantity: number) {
  await page.getByRole('button', { name: 'Add models', exact: true }).click();
  const sheet = page.getByRole('dialog', { name: 'Add models', exact: true });
  await sheet.getByLabel('Search faction models').fill('Liberators');
  await sheet.getByRole('button', { name: /^Liberators\b/ }).click();
  await expect(sheet.getByLabel('Quantity')).toHaveValue('5');
  await fits(page);
  await sheet.getByLabel('Quantity').fill(String(quantity));
  await sheet.getByLabel('Build state').selectOption('built');
  await sheet.getByRole('button', { name: 'Add models', exact: true }).click();
  await expect(sheet).toHaveCount(0);
}

test.describe('Age of Sigmar collections', () => {
  test('tracks physical Liberators, preserves failed drafts, and builds an army from stock', async ({
    page
  }) => {
    const name = await createCollection(page);
    await addLiberators(page, 5);
    const stock = page.locator('main');
    await expect(stock).toContainText('5 models tracked');

    // Editing a subset splits the lot but preserves the physical total.
    await stock.getByRole('button', { name: 'Edit Liberators', exact: true }).click();
    const editor = page.getByRole('dialog', { name: 'Edit models', exact: true });
    await editor.getByLabel('Quantity').fill('2');
    await editor.getByLabel('Loadout').fill('Grandhammer');
    await editor.getByRole('button', { name: 'Save changes', exact: true }).click();
    await expect(stock).toContainText('Grandhammer');
    await expect(stock).toContainText('3 · Built');
    await expect(stock).toContainText('2 · Built');

    // A failed save leaves the edited draft open and retryable.
    await stock.getByRole('button', { name: 'Edit Liberators', exact: true }).first().click();
    const failedEditor = page.getByRole('dialog', { name: 'Edit models', exact: true });
    await failedEditor.getByLabel('Notes').fill('Failed save draft');
    await page.route('**/api/aos-collections/*', async (route) => {
      if (route.request().method() === 'PUT')
        await route.fulfill({ status: 503, contentType: 'application/json', body: '{}' });
      else await route.continue();
    });
    await failedEditor.getByRole('button', { name: 'Save changes', exact: true }).click();
    await expect(failedEditor.getByRole('alert')).toContainText(/save|try again|unavailable/i);
    await expect(failedEditor.getByLabel('Notes')).toHaveValue('Failed save draft');
    await page.unroute('**/api/aos-collections/*');
    await failedEditor.getByRole('button', { name: 'Save changes', exact: true }).click();
    await expect(failedEditor).toHaveCount(0);
    await page.reload();
    await expect(page.getByRole('heading', { name })).toBeVisible();
    await expect(page.locator('main')).toContainText('Grandhammer');

    // The collection is linked into the existing AoS army editor; physical stock is not consumed.
    await expect(stock).toContainText('Failed save draft');
    await expect(stock).toContainText('5 models tracked');
    await page.getByRole('button', { name: /Create army from collection/i }).click();
    await expect(
      page.getByRole('dialog', { name: 'Create army from collection', exact: true })
    ).toBeVisible();
    await expect(page.getByRole('combobox', { name: 'Faction', exact: true })).toHaveValue(
      'Stormcast Eternals'
    );
    await expect(page.getByLabel('Model collection')).toHaveValue(/.+/);
    await page.getByLabel('Army name').fill(`AoS army from ${name}`);
    await page.getByRole('button', { name: 'Create army', exact: true }).click();
    await expect(page.getByRole('heading', { name: `AoS army from ${name}` })).toBeVisible();

    await page.getByRole('button', { name: 'Add unit', exact: true }).click();
    await expect(page.getByLabel('Owned models only')).toBeChecked();
    await page.getByLabel('Search units').fill('Liberators');
    await page
      .getByRole('button', { name: /^Liberators\b/i })
      .first()
      .click();
    await page.getByRole('button', { name: 'Save unit', exact: true }).click();
    await expect(page.getByText('Liberators', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Edit Liberators', exact: true }).click();
    await page.getByLabel('Reinforced').check();
    await expect(page.getByRole('dialog', { name: 'Edit unit' })).toContainText(
      'Short by 5 models'
    );
    await page.getByRole('button', { name: 'Save unit', exact: true }).click();
    await expect(page.getByTestId('aos-army-stock')).toContainText('5 models short');
    await page.reload();
    await expect(page.getByTestId('aos-army-stock')).toContainText('10 used');
    await page.getByRole('button', { name: 'Remove Liberators', exact: true }).click();
    await page
      .getByRole('dialog', { name: 'Remove unit' })
      .getByRole('button', { name: 'Remove unit' })
      .click();
    await expect(page.getByTestId('aos-army-stock')).not.toContainText('5 models short');
    await page.getByRole('button', { name: 'Add unit', exact: true }).click();
    await expect(page.getByRole('button', { name: /^Liberators\b/ })).toContainText('5 available');
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Add unit' })).toHaveCount(0);
    await page.getByRole('link', { name: 'Open collection' }).click();
    await expect(page.getByRole('heading', { name })).toBeVisible();
    await expect(page.locator('main')).toContainText('5 models tracked');

    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await fits(page);
    }
  });

  test('exports/imports a collection, supports a custom model, and deletes it', async ({
    page
  }) => {
    const name = await createCollection(page, `AoS import ${Date.now()}`);
    await page.getByRole('button', { name: 'Add models', exact: true }).click();
    const add = page.getByRole('dialog', { name: 'Add models', exact: true });
    await add.getByRole('button', { name: 'Custom model or conversion' }).click();
    await add.getByLabel('Custom model name').fill('Converted Stormcast');
    await add.getByLabel('Quantity').fill('1');
    await add.getByRole('button', { name: 'Add models', exact: true }).click();
    await expect(page.getByText('Converted Stormcast', { exact: true })).toBeVisible();

    const originalUrl = page.url();
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export collection', exact: true }).click()
    ]);
    const file = await download.path();
    expect(file).toBeTruthy();
    await page.goto('/age-of-sigmar/collections');
    await page.locator('input[type="file"]').setInputFiles(file!);
    await expect(
      page.getByRole('button', { name: 'Import as new collection', exact: true })
    ).toBeVisible();
    await page.getByRole('button', { name: 'Import as new collection', exact: true }).click();
    await expect(page.getByText('Converted Stormcast', { exact: true })).toBeVisible();
    expect(page.url()).not.toBe(originalUrl);
    await page.getByRole('button', { name: 'Delete collection', exact: true }).click();
    const confirmation = page.getByRole('dialog', { name: /Delete collection/i });
    await confirmation.getByRole('button', { name: 'Delete collection', exact: true }).click();
    await expect(page).toHaveURL(/\/age-of-sigmar\/collections\/?$/);
    await expect(page.getByRole('link', { name: new RegExp(name) })).toHaveCount(1);
  });
});

test('merges identical models and only removes the confirmed quantity', async ({ page }) => {
  await createCollection(page);
  await addLiberators(page, 5);
  await addLiberators(page, 2);
  await expect(page.getByRole('heading', { name: 'Liberators' })).toHaveCount(1);
  const stock = page.locator('main');
  await expect(stock).toContainText('7 · Built');
  const search = page.getByLabel('Search models', { exact: true });
  await search.fill('unmatched');
  await expect(stock).toContainText('No models match');
  await search.clear();
  await page.locator('summary').filter({ hasText: /^Build state ·/ }).click();
  await page.getByRole('checkbox', { name: 'Parade ready', exact: true }).check();
  await expect(stock).toContainText('No models match');
  await page.getByRole('checkbox', { name: 'Built', exact: true }).check();
  await expect(stock).toContainText('7 · Built');
  await expect(page.getByRole('checkbox', { name: 'Parade ready', exact: true })).toBeChecked();
  const remove = page.getByRole('button', { name: 'Remove Liberators' });
  await remove.click();
  const sheet = page.getByRole('dialog', { name: 'Remove models' });
  await sheet.getByLabel('Quantity to remove').fill('1');
  await sheet.getByRole('button', { name: 'Cancel' }).click();
  await expect(stock).toContainText('7 models tracked');
  await remove.click();
  await sheet.getByLabel('Quantity to remove').fill('2');
  await sheet.getByRole('button', { name: 'Remove models' }).click();
  await expect(stock).toContainText('5 · Built');
  await page.reload();
  await expect(stock).toContainText('5 models tracked');
});

test('links a matching collection to an existing army and can detach it', async ({ page }) => {
  const name = await createCollection(page);
  const id = page.url().split('/').pop()!;
  await page.goto('/age-of-sigmar');
  await page.getByRole('button', { name: 'New army', exact: true }).click();
  await page.getByLabel('Army name').fill('Link test ' + name);
  const faction = page.getByRole('combobox', { name: 'Faction', exact: true });
  await faction.selectOption('Stormcast Eternals');
  await page.getByRole('button', { name: 'Create army', exact: true }).click();

  const edit = page.getByRole('button', { name: 'Edit army', exact: true });
  await edit.click();
  const picker = page.getByLabel('Model collection');
  await expect(picker).toHaveValue('');
  await picker.selectOption(id);
  await faction.selectOption('Skaven');
  await expect(picker).toHaveValue('');
  await expect(picker.getByRole('option', { name, exact: true })).toHaveCount(0);
  await faction.selectOption('Stormcast Eternals');
  await picker.selectOption(id);
  const save = page.getByRole('button', { name: 'Save army', exact: true });
  await save.click();
  const check = page.getByTestId('aos-army-stock');
  await expect(check).toContainText(name);
  await page.reload();
  await expect(check).toContainText(name);
  await edit.click();
  await picker.selectOption('');
  await save.click();
  await expect(check).toHaveCount(0);
  await page.reload();
  await edit.click();
  await expect(picker).toHaveValue('');
});
