import { test, expect } from '@playwright/test';

test('shows Aeldari roles and weapon classes alongside their markings', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/faction/aeldari?q=Dire%20Avengers');
  const avengers = page.locator('a[href="/faction/aeldari/datasheet/dire-avengers"]');
  await expect(avengers.locator('[data-unit-role="Infantry"]')).toBeVisible();
  await expect(avengers.locator('[data-glyph="aeldari:dire-avengers"]').first()).toBeVisible();
  await avengers.click();
  const profile = page.getByTestId('datasheet-profile');
  await expect(profile.getByTestId('rules-model').locator('[data-glyph="aeldari:exarch"]')).toBeVisible();
  const wargear = profile.locator('summary').filter({ hasText: 'Wargear & Options' });
  await wargear.click();
  await expect(profile.locator('[data-weapon-glyph="pistol"]').first()).toBeVisible();

  await page.goto('/faction/aeldari/datasheet/fire-prism');
  await wargear.click();
  const dispersed = profile.getByRole('row').filter({ hasText: 'dispersed pulse' });
  await expect(dispersed.locator('[data-weapon-glyph="blast"]')).toBeVisible();
  await expect(dispersed.locator('[data-weapon-glyph="aeldari:prism-cannon"]')).toBeVisible();
  const focused = profile.getByRole('row').filter({ hasText: 'focused lances' });
  await expect(focused.locator('[data-weapon-glyph="lance"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await page.goto('/settings/configuration?sheet=factions');
  await page.getByRole('button', { name: /^weapons$/i }).click();
  await page.getByRole('searchbox', { name: 'Find weapons' }).fill('Prism cannon');
  const targets = page.getByRole('region', { name: 'Assignment targets' });
  await expect(targets.getByRole('button', { name: /Prism cannon.*dispersed pulse/i })
    .locator('[data-weapon-glyph="aeldari:prism-cannon"]')).toBeVisible();
});
