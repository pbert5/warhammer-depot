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

test('renders and edits an N26 Goliath Bully weapon card and custom stash gear', async ({ page }) => {
  const gangName = `N26 card gang ${Date.now()}`;
  const button = (name: string) => page.getByRole('button', { name, exact: true });

  await page.goto('/necromunda');
  await button('New gang').click();
  await page.getByLabel('Gang name').fill(gangName);
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption('House Goliath');
  await button('Create gang').click();
  await button('Add fighter').click();

  await page.getByLabel('Fighter name').fill('Bully');
  await page.getByRole('combobox', { name: 'Fighter type', exact: true }).selectOption('Goliath Bully');
  await expect(page.getByText(/N26 .* recruitment prices/)).toBeVisible();

  const equipment = page.getByRole('combobox', { name: 'Equipment', exact: true });
  await equipment.selectOption('Bolt pistol');
  await button('Add equipment').click();
  await expect(page.getByLabel('Bolt pistol cost')).toHaveValue('45');
  await button('Save fighter').click();

  const weapon = page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' }).first();
  await expect(weapon).toContainText('Bolt pistol');
  await expect(weapon).toContainText('45 cr');
  await expect(weapon).toContainText('Bolt Weapons');
  await expect(weapon.locator('img, svg').first()).toBeVisible();
  await expect(weapon.getByTestId('weapon-profile')).toHaveCount(1);
  await expect(weapon.locator('dl, table')).toHaveCount(1);
  await expect(weapon).toContainText('Rapid Fire');
  await noOverflow(page);

  await button('Edit Bully').click();
  await expect(page.getByLabel('Fighter type')).toHaveValue('Goliath Bully');
  await expect(page.getByLabel('Bolt pistol cost')).toHaveValue('45');
  await button('Save fighter').click();
  await expect(page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' })).toHaveCount(1);

  await button('Edit gang').click();
  await button('+ Add custom equipment').click();
  await page.getByLabel('Custom equipment', { exact: true }).fill('Bully trophy');
  await page.getByLabel('Custom equipment cost').fill('7');
  await button('Add · 7 cr').click();
  await expect(page.getByLabel('Bully trophy cost')).toHaveValue('7');
  await noOverflow(page);
  await button('Save gang').click();

  const stash = page.getByTestId('equipment-card').filter({ hasText: 'Bully trophy' }).first();
  await expect(stash).toContainText('Bully trophy');
  await expect(stash).toContainText('7 cr');
  await noOverflow(page);
});
