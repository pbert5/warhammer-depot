import { test, expect } from './fixtures';
import { resetClientState } from './utils';

test('bulk adds mixed units as individual models with a specialist in each', async ({ page }) => {
  await resetClientState(page);
  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  await page.getByLabel('Name', { exact: true }).fill('Batch ' + Date.now());
  await page.getByLabel('Faction').selectOption('orks');
  await page.getByTestId('create-collection-submit').click();
  await page.getByTestId('add-collection-units-button').click();
  await page.getByRole('button', { name: 'Bulk add by unit' }).click();
  const search = page.getByTestId('datasheet-search');
  await search.fill('Boyz');
  const size = page.getByLabel('Select Boyz loadout', { exact: true });
  await expect(size.locator('option')).toHaveCount(2);
  await size.selectOption({ index: 1 });
  const pick = page.getByTestId('add-datasheet-boyz');
  await pick.click();
  const review = page.getByRole('button', { name: /Review models/ });
  await review.click();
  const sheet = page.getByTestId('bulk-unit');
  const counts = sheet.getByLabel('Count', { exact: true });
  await expect(counts.nth(0)).toHaveValue('2');
  await expect(counts.nth(1)).toHaveValue('18');
  await sheet.getByRole('button', { name: 'Clear selection' }).click();
  await size.selectOption({ index: 0 });
  await pick.click();
  await pick.click();
  await search.fill('Warboss');
  await page.getByTestId('add-datasheet-warboss').click();
  await review.click();
  await expect(sheet).toContainText('Warboss');
  const submit = sheet.getByRole('button', { name: /^(Add \d+ models|Check counts)$/ });
  await counts.nth(1).fill('8');
  await expect(submit).toBeDisabled();
  await counts.nth(1).fill('9');
  await sheet.getByRole('button', { name: 'Split one' }).click();
  await sheet.getByLabel('Loadout').nth(2).selectOption({ label: 'Rokkit Launcha' });
  await expect(sheet).toContainText('2 × 10 = 20 models');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.route('**/api/collections/*', (route) => route.fulfill({ status: 409 }), { times: 1 });
  await submit.click();
  await expect(sheet.getByRole('alert')).toContainText('Could not add');
  await expect(sheet).toContainText('2 × 10 = 20 models');
  const writes: string[] = [];
  page.on('request', (r) => {
    if (r.method() === 'PUT' && r.url().includes('/api/collections/')) writes.push(r.url());
  });
  await submit.click();
  await expect(page.getByTestId('inventory-nob')).toContainText('2 models');
  await expect(page.getByTestId('inventory-warboss')).toContainText('1 model');
  expect(writes).toHaveLength(1);
  await page.reload();
  const boys = page.getByTestId('inventory-boy');
  await expect(boys).toContainText('18 models');
  await expect(
    boys.getByTestId('inventory-lot').filter({ hasText: 'Rokkit Launcha' })
  ).toContainText('2×');
  await expect(
    boys.getByTestId('inventory-lot').filter({ hasText: 'Unsorted loadout' })
  ).toContainText('16×');
  await expect(page.getByTestId('collection-unit-cards')).toHaveCount(0);
});
