import { test, expect, type Page } from './fixtures';
import { resetClientState } from './utils';

async function fits(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
}

test('shows exact model portraits and labeled unit photos in the collection picker', async ({ page }) => {
  test.skip(process.env.DEPOT_EXPECT_MODEL_PHOTOS !== '1', 'Requires the packaged photo library');
  await resetClientState(page);
  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  await page.getByLabel('Name', { exact: true }).fill('Ork picker photos');
  await page.getByLabel('Faction').selectOption('orks');
  await page.getByTestId('create-collection-submit').click();
  await page.getByTestId('add-collection-units-button').click();

  const search = page.getByRole('searchbox', { name: 'Search model types' });
  await search.fill('Boyz');
  const boy = page.getByTestId('model-type-Boy');
  const portrait = boy.getByRole('button', { name: /Enlarge Boy \d+ portrait/ });
  await expect.poll(() => portrait.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await expect(boy.getByText('Unit photo', { exact: true })).toHaveCount(0);

  await search.fill('Painboy');
  const painboy = page.getByTestId('model-type-Painboy');
  const photo = painboy.getByRole('button', { name: 'Enlarge photo of Painboy' });
  const thumbnail = photo.locator('img');
  await expect.poll(() => thumbnail.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
  await expect(painboy.getByText('Unit photo', { exact: true })).toBeVisible();
  await fits(page);

  await photo.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Painboy' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(photo).toBeFocused();

  await thumbnail.dispatchEvent('error');
  await expect(painboy.locator('[data-glyph="ork-painboy"]')).toBeVisible();
  await expect(painboy.getByText('Unit photo', { exact: true })).toHaveCount(0);
  await painboy.getByRole('button', { name: 'Add Painboy from Painboy' }).click();
  await expect(page.getByTestId('inventory-editor')).toBeVisible();
});

test('sort loose models into kits, assemble two units, and retain the original inventory', async ({
  page
}) => {
  await resetClientState(page);
  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  await page.getByLabel('Name', { exact: true }).fill('Model inventory ' + Date.now());
  await page.getByLabel('Faction').selectOption('orks');
  await page.getByTestId('create-collection-submit').click();
  await expect(page).toHaveURL(/\/collections\/[0-9a-f-]{36}$/i);
  const url = page.url();
  await page.getByTestId('add-collection-units-button').click();
  await page.getByTestId('datasheet-search').fill('Boyz');
  const card = page.getByTestId('inventory-card-boyz');
  await expect(card).toBeVisible();
  await expect(card).not.toContainText('pts');
  await fits(page);
  await card.getByRole('button', { name: 'Add Boyz', exact: true }).click();
  const editor = page.getByTestId('inventory-editor');
  await expect(editor.getByLabel('Build state')).toHaveValue('built');
  await editor.getByLabel('Quantity').fill('23');
  await editor.getByTestId('inventory-save').click();
  await expect(page).toHaveURL(url);
  const stock = page.getByTestId('collection-inventory');
  const unsortedGroup = page.getByTestId('inventory-boyz');
  await expect(unsortedGroup).toContainText('23 models');
  await page.reload();
  await expect(unsortedGroup).toContainText('23 models');
  await expect(stock).toContainText('Assembled');
  await fits(page);
  await page.getByTestId('create-roster-from-collection-button').click();
  await expect(page.getByTestId('inventory-roster-guide')).toContainText('23 unsorted');
  await expect(page.getByTestId('inventory-assembly-add')).toBeDisabled();
  await page.goto(url);
  const split = async (n: number, role: string, kit: string) => {
    await stock
      .getByTestId('inventory-lot')
      .filter({ hasText: 'Unsorted loadout' })
      .getByRole('button', { name: 'Sort models' })
      .click();
    await editor.getByLabel('Quantity').fill(String(n));
    await editor.getByRole('radio', { name: role, exact: true }).click();
    await editor.getByRole('radio', { name: kit, exact: true }).click();
    await editor.getByTestId('inventory-save').click();
    await expect(editor).toHaveCount(0);
    const quantities = await stock.locator('article .font-mono.text-info-fg').allTextContents();
    expect(quantities.reduce((sum, text) => sum + parseInt(text), 0)).toBe(23);
  };
  // Changing model type clears the previous model's loadout.
  await stock
    .getByTestId('inventory-lot')
    .filter({ hasText: 'Unsorted loadout' })
    .getByRole('button', { name: 'Sort models' })
    .click();
  await editor.getByLabel('Quantity').fill('1');
  await editor.getByRole('radio', { name: 'Boy', exact: true }).click();
  await editor.getByRole('radio', { name: 'Rokkit Launcha', exact: true }).click();
  await editor.getByRole('radio', { name: 'Nob', exact: true }).click();
  await expect(editor.getByRole('radio', { name: 'Rokkit Launcha', exact: true })).toHaveCount(0);
  await editor.getByRole('radio', { name: 'Standard', exact: true }).click();
  await editor.getByTestId('inventory-editor-close').click();
  await expect(editor).toHaveCount(0);

  await split(1, 'Boy', 'Rokkit Launcha');
  await split(1, 'Nob', 'Power Klaw + Kombi-rokkit');
  await split(1, 'Nob', 'Standard');
  await split(17, 'Boy', 'Standard');
  await expect(
    stock.getByTestId('inventory-lot').filter({ hasText: 'Unsorted loadout' })
  ).toHaveCount(1);
  await expect(unsortedGroup).toContainText('3 models');
  await page.reload();
  await expect(stock).toContainText('Power Klaw + Kombi-rokkit');
  await page.getByTestId('create-roster-from-collection-button').click();
  const add = page.getByTestId('inventory-assembly-add');
  await page.getByRole('button', { name: 'Include Rokkit Launcha' }).click();
  await expect(add).toBeEnabled();
  await add.click();
  await expect(page.getByRole('button', { name: 'Include Rokkit Launcha' })).toBeDisabled();
  await page.getByRole('button', { name: 'Include Power Klaw + Kombi-rokkit' }).click();
  await add.click();
  await expect(page.getByTestId('inventory-assembly')).toContainText('3 available for this roster');
  await expect(add).toBeDisabled();
  await fits(page);
  await page.getByTestId('inventory-assembly-create').click();
  await expect(page.getByTestId('create-roster-sheet')).toContainText('Prefilling with 2 units');
  await page.getByTestId('detachment-field').getByRole('switch').first().check();
  await page.getByTestId('submit-button').click();
  await expect(page).toHaveURL(/\/rosters\/[0-9a-f-]+\/edit$/);
  await page.reload();
  const units = page.getByTestId('roster-unit-card-boyz');
  await expect(units).toHaveCount(2);
  await expect(units.filter({ hasText: /rokkit launcha/i })).toHaveCount(1);
  await expect(units.filter({ hasText: /power klaw/i })).toHaveCount(1);
  await page.goto(url);
  await expect(page.getByTestId('inventory-nob')).toContainText('2 models');
  await expect(page.getByTestId('inventory-boy')).toContainText('18 models');
  await expect(unsortedGroup).toContainText('3 models');

  const unsorted = stock.getByTestId('inventory-lot').filter({ hasText: 'Unsorted loadout' });
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    const text = await unsorted.getByText('Unsorted loadout', { exact: false }).boundingBox();
    const button = await unsorted.getByRole('button', { name: 'Sort models' }).boundingBox();
    expect(button!.y).toBeGreaterThanOrEqual(text!.y + text!.height);
    await fits(page);
  }
});

test('keeps arbitrary counts, custom loadouts and hobby state through an export and import', async ({
  page
}) => {
  await resetClientState(page);
  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  const name = 'Inventory export ' + Date.now();
  await page.getByLabel('Name', { exact: true }).fill(name);
  await page.getByLabel('Faction').selectOption('necrons');
  await page.getByTestId('create-collection-submit').click();
  await page.getByTestId('collection-state-filter-built').click();
  await page.getByTestId('add-collection-units-button').click();
  await page.getByTestId('datasheet-search').fill('Necron Warriors');
  await page.getByTestId('add-datasheet-necron-warriors').click();
  const editor = page.getByTestId('inventory-editor');
  await expect(editor.getByLabel('Build state')).toHaveValue('built');
  await editor.getByLabel('Quantity').fill('0');
  await expect(editor.getByTestId('inventory-save')).toBeDisabled();
  await editor.getByLabel('Quantity').fill('13');
  await editor.getByRole('radio', { name: 'Custom loadout', exact: true }).click();
  await editor
    .getByRole('textbox', { name: 'Custom loadout', exact: true })
    .fill('Converted weapons');
  await editor.getByLabel('Model details').fill('Blue backpack');
  await editor.getByTestId('inventory-save').click();
  const stock = page.getByTestId('collection-inventory');
  await expect(stock).toContainText('13 models');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('export-collection-button').click()
  ]);
  const file = await download.path();
  await resetClientState(page);
  await page.goto('/collections');
  await page.getByTestId('import-collection-input').setInputFiles(file!);
  await page.getByText(name, { exact: true }).click();
  await expect(stock).toContainText('Converted weapons');
  await page.getByLabel('Search models on hand').fill('backpack');
  await expect(stock).toContainText('Blue backpack');
  await expect(stock).toContainText('Assembled');
  await stock.getByRole('button', { name: 'Sort models' }).click();
  await editor.getByLabel('Quantity').fill('4');
  await editor.getByRole('button', { name: 'Remove…' }).click();
  await editor.getByTestId('inventory-save').click();
  await expect(stock).toContainText('9 models');
});

test('offers Bannernob standard equipment as an explicit loadout', async ({ page }) => {
  await resetClientState(page);
  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  await page.getByLabel('Name', { exact: true }).fill('Bannernob loadout ' + Date.now());
  await page.getByLabel('Faction').selectOption('orks');
  await page.getByTestId('create-collection-submit').click();
  await page.getByTestId('add-collection-units-button').click();
  await page.getByTestId('datasheet-search').fill('Bannernob');
  await page.getByTestId('add-datasheet-bannernob').click();

  const editor = page.getByTestId('inventory-editor');
  await expect(editor.getByRole('radio', { name: 'Standard', exact: true })).toBeVisible();
  await editor.getByLabel('Build state').selectOption('sprue');
  await editor.getByRole('radio', { name: 'Standard', exact: true }).click();
  await editor.getByTestId('inventory-save').click();

  await expect(page.getByTestId('inventory-bannernob')).toContainText('Standard');
  await page.reload();
  const stock = page.getByTestId('inventory-bannernob');
  await expect(stock).toContainText('Sprue');
  await expect(stock).toContainText('Kustom Choppa');
  await expect(stock).toContainText('Shoota');
  await stock.getByRole('button', { name: 'Sort models' }).click();
  await editor.getByRole('radio', { name: 'Custom loadout' }).click();
  const increase = editor.getByRole('button', { name: 'Increase Shoota' });
  await increase.click();
  await increase.click();
  await editor.getByTestId('inventory-save').click();
  await expect(stock).toContainText('2× Shoota');
  await page.reload();
  await expect(stock).toContainText('2× Shoota');
  await fits(page);
});

test('filters shared Nob loadouts by unit origin and pools models', async ({ page }) => {
  await resetClientState(page);
  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  await page.getByLabel('Name', { exact: true }).fill('Ork models ' + Date.now());
  await page.getByLabel('Faction').selectOption('orks');
  await page.getByTestId('create-collection-submit').click();
  const search = page.getByTestId('datasheet-search');
  const editor = page.getByTestId('inventory-editor');
  await page.getByTestId('add-collection-units-button').click();
  const boy = page.getByTestId('model-type-Boy');
  for (const [query, kit] of [
    ['Burna Boy', 'Burna'],
    ['backpack', 'Big Shoota'],
    ['Rocket Boy', 'Rokkit Launcha']
  ]) {
    await search.fill(query);
    await expect(page.getByTestId('model-type-Battlewagon')).toHaveCount(0);
    await expect(boy).toContainText(kit);
    await fits(page);
  }
  await boy.getByRole('button', { name: 'Add Boy from Boyz' }).click();
  await expect(editor.getByRole('radio', { name: 'Rokkit Launcha', exact: true })).toBeChecked();
  await editor.getByTestId('inventory-save').click();
  await expect(page.getByTestId('inventory-boy')).toContainText('Rokkit Launcha');
  await page.getByTestId('add-collection-units-button').click();
  await search.fill('Nob');
  const nob = page.getByTestId('model-type-Nob');
  await expect(nob).toHaveCount(1);
  await expect(nob.getByRole('button', { name: 'Add Nob', exact: true })).toBeVisible();
  await nob.getByRole('button', { name: 'Add Nob', exact: true }).click();
  const origin = editor.getByLabel('Unit origin', { exact: true });
  await expect(origin).toHaveValue('');
  const boyz = editor.getByRole('radio', { name: 'Standard – Boyz', exact: true });
  const nobz = editor.getByRole('radio', { name: 'Standard – Nobz', exact: true });
  await expect(boyz).toBeVisible();
  await expect(nobz).toBeVisible();
  await origin.selectOption({ label: 'Boyz' });
  await expect(nobz).toHaveCount(0);
  await editor.getByRole('radio', { name: 'Standard', exact: true }).click();
  await origin.selectOption({ label: 'All' });
  await expect(boyz).toBeChecked();
  await editor.getByTestId('inventory-save').click();
  await expect(page.getByTestId('inventory-nob')).toContainText('Boyz');
  await page.getByTestId('add-collection-units-button').click();
  await search.fill('Nob');
  await nob.getByRole('button', { name: 'Add Nob', exact: true }).click();
  await nobz.click();
  await editor.getByTestId('inventory-save').click();
  await expect(page.getByTestId('inventory-nob')).toContainText('Nobz');
  await page.reload();
  await expect(page.getByTestId('inventory-nob')).toContainText('2 models');
  const stock = page.getByTestId('inventory-nob');
  await stock.getByTestId('inventory-lot').filter({ hasText: 'Nobz' })
    .getByRole('button', { name: 'Sort models' }).click();
  await expect(nobz).toBeChecked();
  await origin.selectOption({ label: 'Boyz' });
  await expect(editor.getByRole('radio', { name: 'Standard', exact: true })).not.toBeChecked();
  await editor.getByRole('radio', { name: 'Standard', exact: true }).click();
  await editor.getByTestId('inventory-save').click();
  await expect(stock.getByTestId('inventory-lot')).toHaveCount(1);
  await expect(stock).toContainText('2 models');
  await page.getByLabel('Search models on hand').fill('rocket boy');
  await expect(page.getByTestId('inventory-nob')).toHaveCount(0);
  await expect(page.getByTestId('inventory-boy')).toContainText('Rokkit Launcha');
});
