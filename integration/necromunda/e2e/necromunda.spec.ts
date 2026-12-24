import { test, expect, type Page } from './fixtures';

const noOverflow = async (page: Page) => {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('main,dialog[open],dialog[open] [role=dialog] > div')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName)
    )
  ).toEqual([]);
};

test('switch games, manage a gang, export and import a separate copy', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (err) => errors.push(err.message));
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const game = page.getByRole('combobox', { name: 'Game system' });
  const name = 'Depot test gang ' + Date.now();
  await page.goto('/');
  await expect(game).toHaveValue('/');
  await game.selectOption('/necromunda');
  await button('New gang').click();
  await page.getByLabel('Gang name').fill(name);
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption('House Orlock');
  await noOverflow(page);
  await button('Create gang').click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await button('Add fighter').click();
  await page.getByLabel('Fighter name').fill('Rivet');
  await page.getByRole('combobox', { name: 'Fighter type', exact: true }).selectOption('Road Boss');
  await expect(page.getByLabel('Base cost')).toHaveValue('120');
  await page.getByLabel('Equipment', { exact: true }).selectOption('Autogun');
  await button('Add equipment').click();
  await expect(page.getByLabel('Autogun cost')).toHaveValue('15');
  await noOverflow(page);
  await button('Save fighter').click();
  await expect(page.getByText('865 cr remaining')).toBeVisible();
  await button('Edit Rivet').click();
  await page.getByLabel('Experience').fill('6');
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Recovery');
  await button('Save fighter').click();
  await expect(page.getByText('6 XP')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Recovery', { exact: true })).toBeVisible();
  await expect(page.getByText('Autogun', { exact: true })).toBeVisible();
  await noOverflow(page);
  await button('Edit gang').click();
  await page.getByLabel('Reputation').fill('3');
  await page.getByLabel('Vehicle', { exact: true }).selectOption('Orlock Outrider Quad');
  await button('Add vehicle').click();
  await button('Save gang').click();
  await expect(page.getByText('785 cr remaining')).toBeVisible();
  const download = page.waitForEvent('download');
  await button('Export gang').click();
  const file = await (await download).path();
  const original = page.url();
  await page.goto('/necromunda');
  await page.getByTestId('import-input').setInputFiles(file!);
  await button('Import as new gang').click();
  await expect(page.getByText('785 cr remaining')).toBeVisible();
  expect(page.url()).not.toEqual(original);
  await button('Delete gang').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Delete gang' }).click();
  await expect(page.getByRole('link', { name: new RegExp(name) })).toHaveCount(1);
  await game.selectOption('/age-of-sigmar');
  await expect(page.getByRole('heading', { name: 'Age of Sigmar' })).toBeVisible();
  await game.selectOption('/');
  await expect(page.getByTestId('home-hero')).toBeVisible();
  await expect(page.getByText(name)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('search reference and review Munda Manager details before importing', async ({ page }) => {
  await page.goto('/necromunda/reference');
  const search = page.getByLabel('Search reference');
  await search.fill('Road Boss');
  await expect(page.getByText('Road Boss', { exact: true })).toBeVisible();
  await expect(page.getByText('Forge Tyrant', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Equipment' }).click();
  await search.fill('Plentiful');
  await expect(page.getByText('Lasgun', { exact: true })).toBeVisible();
  await noOverflow(page);
  await page.getByRole('link', { name: 'Gangs', exact: true }).click();
  const input = page.getByTestId('import-input');
  const load = (data: unknown) =>
    input.setInputFiles({
      name: 'gang.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data))
    });
  await load({ name: 'Missing house' });
  await expect(page.getByRole('alert')).toContainText('no gang or house type');
  await load([
    {
      name: 'Import check',
      gang_type: 'House Escher',
      fighters: [
        {
          fighter_name: 'Lark',
          fighter_type: 'Sister',
          credits: 65,
          weapons: [{ weapon_name: 'Lasgun', cost: 15 }]
        }
      ]
    }
  ]);
  await expect(page.locator('dialog[open]')).toContainText('Lark · Sister · 65 cr');
  await page.getByRole('button', { name: 'Import as new gang' }).click();
  await expect(page.getByText('Lasgun', { exact: true })).toBeVisible();
  await noOverflow(page);
});
