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
  const selectedWeapon = page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' }).first();
  await expect(selectedWeapon).toBeVisible();
  await button('Add equipment').click();
  await expect(page.getByLabel('Bolt pistol cost')).toHaveValue('45');
  await button('Save fighter').click();

  const weapon = page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' }).first();
  await expect(weapon).toContainText('Bolt pistol');
  await expect(weapon).toContainText('45 cr');
  await expect(weapon).toContainText('Bolt Weapons');
  await expect(weapon.locator('img, svg').first()).toBeVisible();
  const boltProfile = weapon.getByTestId('weapon-profile');
  await expect(boltProfile).toHaveCount(1);
  await expect(boltProfile.locator('dl, table')).toHaveCount(1);
  await expect(boltProfile).toContainText('6"');
  await expect(boltProfile).toContainText('12"');
  await expect(boltProfile).toContainText('4');
  await expect(boltProfile).toContainText('-1');
  await expect(boltProfile).toContainText('2');
  await expect(boltProfile).toContainText('Ammo (3+)');
  await expect(boltProfile).toContainText('Light');
  await expect(boltProfile).toContainText('Rapid Fire (1)');
  await expect(
    (await boltProfile.locator('dd').allTextContents()).map((value) => value.trim())
  ).toEqual(['6"', '12"', '4', '-1', '2', 'Ammo (3+), Light, Rapid Fire (1)']);
  await noOverflow(page);

  await button('Edit Bully').click();
  await expect(page.getByLabel('Fighter type')).toHaveValue('Goliath Bully');
  await expect(page.getByLabel('Bolt pistol cost')).toHaveValue('45');
  await page.getByLabel('Bolt pistol cost').fill('43');
  await button('Save fighter').click();
  await expect(page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' })).toHaveCount(1);
  await expect(page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' })).toContainText('43 cr');
  await page.reload();
  await expect(page.getByText('Roster cost', { exact: true }).locator('..')).toContainText('68 cr');
  const reloadedWeapon = page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' }).first();
  await expect(reloadedWeapon).toContainText('43 cr');
  await expect(reloadedWeapon.getByTestId('weapon-profile')).toHaveCount(1);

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
