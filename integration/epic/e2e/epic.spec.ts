import { test, expect, type Page } from './fixtures';

async function fits(page: Page) {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('main,dialog[open],dialog[open] [role=dialog] > div')]
        .filter((node) => node.scrollWidth > node.clientWidth + 1)
        .map((node) => node.tagName)
    )
  ).toEqual([]);
}

test('build an Epic army from a preset, update points and import a copy', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const name = 'Epic test ' + Date.now();
  const game = page.getByRole('combobox', { name: 'Game system' });
  await page.goto('/');
  await game.selectOption('/epic-40k');
  await expect(page.getByRole('heading', { name: 'Epic 40,000', exact: true })).toBeVisible();
  await fits(page);
  await button('New army').click();
  await page.getByLabel('Army name').fill(name);
  await page.getByRole('combobox', { name: 'Faction', exact: true }).selectOption('Orks');
  await page.getByLabel('Points limit').fill('20');
  await fits(page);
  await button('Create army').click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await button('Add detachment').click();
  await page.getByLabel('Detachment template').selectOption({ label: 'Ork Warband' });
  await expect(page.getByLabel('Detachment name')).toHaveValue('Ork Warband');
  await button('Create detachment').click();
  await expect(page.getByText('20 pts remaining')).toBeVisible();
  await button('Add unit').click();
  await page.getByLabel('Search units').fill('Ork Unit');
  await page.getByRole('button', { name: /Main force.*Ork Unit.*9 pts/i }).click();
  await expect(page.getByLabel('Points each')).toHaveValue('9');
  await page.getByLabel('Quantity').fill('3');
  await fits(page);
  await button('Save unit').click();
  await expect(page.getByText('7 pts over budget')).toBeVisible();
  await button('Edit Ork Unit').click();
  await page.getByLabel('Quantity').fill('2');
  await button('Save unit').click();
  await expect(page.getByText('2 pts remaining')).toBeVisible();
  await page.reload();
  await expect(page.getByText('2× Ork Unit')).toBeVisible();
  await fits(page);
  const download = page.waitForEvent('download');
  await button('Export army').click();
  const file = await (await download).path();
  const original = page.url();
  await page.goto('/epic-40k');
  await page.getByTestId('import-input').setInputFiles(file!);
  await button('Import as new army').click();
  await expect(page.getByText('2 pts remaining')).toBeVisible();
  expect(page.url()).not.toEqual(original);
  await button('Remove Ork Unit').click();
  await button('Remove unit').click();
  await expect(page.getByText('20 pts remaining')).toBeVisible();
  await button('Delete army').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Delete army' }).click();
  await expect(page.getByRole('link', { name: new RegExp(name) })).toHaveCount(1);
  await game.selectOption('/necromunda');
  await expect(button('New gang')).toBeVisible();
  await game.selectOption('/');
  await expect(page.getByTestId('home-hero')).toBeVisible();
  expect(errors).toEqual([]);
});

test('browse Epic profiles and start with one empty detachment from the reference', async ({
  page
}) => {
  await page.goto('/epic-40k/reference');
  await expect(page.getByRole('combobox', { name: 'Game system' })).toHaveValue('/epic-40k');
  const search = page.getByLabel('Search Epic reference');
  await search.fill('Land Raider');
  await page.getByLabel('Filter by faction').selectOption('Imperium');
  await expect(page.getByRole('link', { name: 'Land Raider', exact: true })).toHaveCount(1);
  await expect(page.getByText('2 x Anti-tank')).toBeVisible();
  await fits(page);
  await search.fill('Space Marine Detachment');
  await page.getByRole('button', { name: 'Detachments', exact: true }).click();
  await expect(page.getByText('2 Space Marine Units', { exact: true })).toBeVisible();
  await fits(page);
  await page.getByRole('link', { name: 'Start an army' }).click();
  await expect(page.getByLabel('First detachment')).toHaveValue('E40K_Imperium_SM_Detachment');
  await page.getByLabel('Army name').fill('Epic reference ' + Date.now());
  await page.getByRole('button', { name: 'Create army' }).click();
  await expect(page.getByRole('heading', { name: 'Space Marine Detachment' })).toBeVisible();
  await expect(page.getByText('2 Space Marine Units', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Add unit' }).click();
  await expect(
    page.getByRole('button', { name: /Main force.*2 Space Marine Units.*30 pts/i })
  ).toHaveCount(1);
  await fits(page);
});
