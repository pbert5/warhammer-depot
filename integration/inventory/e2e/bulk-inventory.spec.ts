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
  const sheet = page.getByTestId('bulk-unit');
  await sheet.getByLabel('Search units').fill('Boyz');
  await sheet.getByRole('button', { name: 'Boyz', exact: true }).click();
  const size = sheet.getByLabel('Unit size');
  await expect(size.locator('option')).toHaveCount(2);
  await size.selectOption('20');
  const counts = sheet.getByLabel('Count', { exact: true });
  await expect(counts.nth(0)).toHaveValue('2');
  await expect(counts.nth(1)).toHaveValue('18');
  await size.selectOption('10');
  await sheet.getByLabel('Number of units').fill('2');
  const submit = sheet.getByRole('button', { name: 'Add models', exact: true });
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
