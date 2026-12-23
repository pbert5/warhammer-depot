import { expect, test } from './fixtures';

test('color symbols follow the theme and survive navigation until switched off', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/settings');
  await expect(page.getByRole('combobox', { name: 'Configuration pack' })).toBeVisible();
  const toggle = page.getByRole('switch', { name: 'Color symbols' });
  const moon = page.locator('[data-glyph="glyph:bad-moons:0"]').last();
  await expect(toggle).not.toBeChecked();
  const original = await moon.evaluate(el => getComputedStyle(el).color);
  await toggle.click();
  await expect(toggle).toBeChecked();
  await expect(moon).toHaveCSS('background-color', 'rgb(153, 96, 0)');
  await page.reload();
  await expect(toggle).toBeChecked();
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(moon).toHaveCSS('background-color', 'rgb(255, 208, 85)');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.goto('/faction/aeldari?q=Dire%20Avengers');
  await expect(page.locator('[data-glyph="aeldari:dire-avengers"]').first()).toHaveCSS('fill', 'rgb(129, 184, 255)');
  await page.goto('/settings');
  await expect(toggle).toBeChecked();
  await toggle.click();
  await expect(toggle).not.toBeChecked();
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(moon).toHaveCSS('color', original);
});
