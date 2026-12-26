import { test, expect } from './fixtures';
import { resetClientState } from './utils';

test('includes Legends in model and unit searches without hiding owned Lootas', async ({
  page
}) => {
  await resetClientState(page);
  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  await page.getByLabel('Name', { exact: true }).fill('Legends ' + Date.now());
  await page.getByLabel('Faction').selectOption('orks');
  await page.getByTestId('create-collection-submit').click();
  const add = page.getByTestId('add-collection-units-button');
  await add.click();
  const search = page.getByTestId('datasheet-search');
  const toggle = page.getByRole('switch', { name: 'Include Legends' });
  const loota = page.getByTestId('model-type-Loota');
  await search.fill('Lootas');
  await expect(toggle).not.toBeChecked();
  await expect(loota).toHaveCount(0);
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(loota).toContainText('Legends');
  // Searching by one unit still offers all visible origins for the shared model.
  const spanner = page.getByTestId('model-type-Spanner');
  await spanner.getByRole('button', { name: 'Add Spanner', exact: true }).click();
  const editor = page.getByTestId('inventory-editor');
  await expect(editor.getByRole('radio', { name: 'Standard – Burna Boyz' })).toBeVisible();
  await expect(editor.getByRole('radio', { name: 'Standard – Lootas' })).toBeVisible();
  await editor.getByRole('button', { name: 'Cancel' }).click();
  await page.reload();
  await expect(toggle).toBeChecked();
  await search.fill('Ludas');
  await expect(loota).toBeVisible();
  await page.getByRole('button', { name: 'Bulk add by unit' }).click();
  await search.fill('Ludas');
  const unit = page.getByTestId('add-datasheet-lootas');
  await expect(unit).toBeVisible();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(unit).toHaveCount(0);
  await toggle.click();
  await expect(toggle).toBeChecked();
  await unit.click();
  await page.getByRole('button', { name: /Review models/ }).click();
  const sheet = page.getByTestId('bulk-unit');
  await expect(sheet).toContainText('Lootas · 5 models');
  await sheet.getByRole('button', { name: 'Add 5 models', exact: true }).click();
  await expect(page.getByTestId('inventory-loota')).toContainText('4 models');
  await expect(page.getByTestId('inventory-spanner')).toContainText('1 model');
  await add.click();
  await search.fill('Lootas');
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await expect(loota).toHaveCount(0);
  await page.goBack();
  await expect(page.getByTestId('inventory-loota')).toContainText('4 models');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
