import { test, expect, type Page } from './fixtures';

const noOverflow = async (page: Page) => {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('main,dialog[open],dialog[open] [role=dialog] > div')]
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .map((element) => element.tagName)
    )
  ).toEqual([]);
};

const externalLinksAreSafe = async (page: Page) => {
  const links = page.locator('main a[target="_blank"]');
  const count = await links.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    await expect(links.nth(index)).toHaveAttribute('rel', /(^| )noopener( |$)/);
    await expect(links.nth(index)).toHaveAttribute('href', /^https:\/\//);
  }
};

test.describe('Age of Sigmar', () => {
  test('switches between the army library and 40K', async ({ page }) => {
    const errors: string[] = [];
    const failedRequests: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('requestfailed', (request) => {
      if (new URL(request.url()).origin === new URL(page.url()).origin)
        failedRequests.push(request.url());
    });

    await page.goto('/age-of-sigmar');
    await expect(page.getByRole('heading', { name: 'Age of Sigmar' })).toBeVisible();
    await noOverflow(page);

    await page.getByRole('combobox', { name: 'Game system' }).selectOption('/');
    await expect(page.getByTestId('home-hero')).toBeVisible();
    await page.getByRole('combobox', { name: 'Game system' }).selectOption('/age-of-sigmar');
    await expect(page.getByRole('heading', { name: 'Age of Sigmar' })).toBeVisible();
    expect(errors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('searches the unit reference and starts an army from a unit', async ({ page }) => {
    await page.goto('/age-of-sigmar/reference');
    await expect(page.getByRole('heading', { name: 'Reference', exact: true })).toBeVisible();
    await externalLinksAreSafe(page);

    const search = page.getByLabel('Search units');
    await expect(search).toBeVisible();
    await search.fill('Liberators');
    await expect(page.getByText('Liberators', { exact: true }).first()).toBeVisible();
    await search.fill('this unit does not exist');
    await expect(page.getByText(/no matches|no units/i)).toBeVisible();
    await search.fill('Liberators');
    await noOverflow(page);

    await page
      .getByRole('link', { name: /Start army with Liberators/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/age-of-sigmar(?:\?.*)?$/);
    await expect(page.getByRole('button', { name: /create army/i })).toBeVisible();
  });

  test('creates, reloads, and exports a separate AoS army', async ({ page }) => {
    const name = `AoS browser army ${Date.now()}`;
    await page.goto('/age-of-sigmar');
    await page.getByRole('button', { name: /new army/i }).click();
    await page.getByLabel('Army name').fill(name);
    const faction = page.getByRole('combobox', { name: 'Faction', exact: true });
    await faction.selectOption({ label: 'Stormcast Eternals' });
    await page.getByRole('button', { name: 'Create army', exact: true }).click();
    await expect(page.getByRole('heading', { name })).toBeVisible();

    await page.getByRole('button', { name: 'Add unit', exact: true }).click();
    await page.getByLabel('Search units').fill('Liberators');
    await page
      .getByRole('button', { name: /Liberators/i })
      .first()
      .click();
    await page.getByLabel('Reinforced').check();
    await page.getByRole('combobox', { name: 'Regiment' }).selectOption('1');
    await page.getByRole('button', { name: 'Save unit', exact: true }).click();
    await expect(page.getByText('Liberators', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText('Liberators', { exact: true })).toBeVisible();
    await noOverflow(page);

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export army', exact: true }).click();
    const original = page.url();
    const file = await (await download).path();
    expect(file).toBeTruthy();
    await page.goto('/age-of-sigmar');
    await expect(page.getByRole('button', { name: 'Import army', exact: true })).toBeVisible();
    const importInput = page.locator('input[type="file"]').first();
    await expect(importInput).toBeAttached();
    await importInput.setInputFiles(file!);
    await page.getByRole('button', { name: 'Import as new army', exact: true }).click();
    await expect(page.getByText('Liberators', { exact: true })).toBeVisible();
    expect(page.url()).not.toBe(original);
    await expect(page.getByRole('heading', { name })).toBeVisible();
  });
});
