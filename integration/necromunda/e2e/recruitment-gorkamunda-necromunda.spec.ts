import { test, expect } from './fixtures';

test('preset inspection controls stay usable and changing a draft requires confirmation', async ({
  page
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/necromunda');
  await expect(page.getByRole('link', { name: /Gorkamunda reference/ })).toBeVisible();
  const launcher = page.getByRole('button', { name: 'Gorkamunda', expanded: false });
  if (await launcher.isVisible()) await launcher.click();
  await page.getByRole('button', { name: /Ork Mobs.*Start mob/ }).click();
  await page.getByLabel('Gang name').fill('Preset controls ' + Date.now());
  await page.getByLabel('Allegiance').selectOption('Gork');
  await page.getByLabel('Warpaint').selectOption('Blue');
  await button('Create gang').click();
  await button('Add fighter').click();

  const boss = page.locator('article').filter({ has: button('Choose Dakkaboss') });
  await boss.locator('dt button').first().click();
  await expect(page.getByText('Movement', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await boss.getByRole('button', { name: 'Choose Dakkaboss', exact: true }).click();
  await page.getByLabel('Fighter name').fill('Draft boss');
  await button('Back to presets').click();
  await button('Choose Ardboss').click();
  await expect(page.getByRole('alertdialog')).toContainText('Replace this fighter preset?');
  const preview = page.getByRole('alertdialog');
  await expect(preview.locator('[data-munda-glyph="fighter"]')).toBeVisible();
  await expect(preview.locator('[data-munda-glyph="equipment"]')).toBeVisible();
  await expect(page.getByLabel('Fighter name')).toHaveValue('Draft boss');
  await button('Keep editing').click();
  await expect(page.getByLabel('Fighter name')).toHaveValue('Draft boss');
  await button('Back to presets').click();
  await button('Choose Ardboss').click();
  await button('Replace with Ardboss').click();
  await expect(page.getByLabel('Fighter type')).toHaveValue('Ardboss');
});
