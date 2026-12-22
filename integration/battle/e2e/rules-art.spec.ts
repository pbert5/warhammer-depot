import { test, expect } from './fixtures';

test.describe('Rules unit art', () => {
  test('shows faction and model glyphs in the Ork rules catalogue', async ({ page }) => {
    await page.goto('/factions');

    const orks = page
      .getByRole('link', { name: /Orks/i })
      .filter({ has: page.locator('[data-glyph="ork-boy"]') });
    await expect(orks).toHaveCount(1);
    await expect(orks.locator('[data-glyph="ork-boy"]')).toBeVisible();
    await orks.click();

    await expect(page).toHaveURL(/\/faction\/orks$/);
    const boyz = page
      .getByTestId('unit-catalogue-card')
      .filter({ has: page.locator('a[href="/faction/orks/datasheet/boyz"]') });
    await expect(boyz).toHaveCount(1);
    await expect(boyz.locator('[data-glyph="ork-nob"]')).toBeVisible();
    await expect(boyz.locator('[data-glyph="ork-boy"]')).toBeVisible();

    await boyz.getByRole('link', { name: /Ork Boyz|Boyz/i }).click();
    await expect(page).toHaveURL(/\/faction\/orks\/datasheet\/boyz$/);
    const profile = page.getByTestId('datasheet-profile');
    await expect(profile).toBeVisible();

    const boy = profile.getByTestId('rules-model').filter({ hasText: /^Boy\b/ });
    const nob = profile.getByTestId('rules-model').filter({ hasText: /^Nob\b/ });
    await expect(boy).toHaveCount(1);
    await expect(nob).toHaveCount(1);
    await expect(boy.locator('[data-glyph="ork-boy"]')).toBeVisible();
    await expect(nob.locator('[data-glyph="ork-nob"]')).toBeVisible();

    // The local portrait cache is optional in clean builds.
    const portraits = profile.getByTestId('rules-model').locator('img');
    if (await portraits.count()) {
      await expect(boy.locator('img')).toHaveCount(9);
      await expect(nob.locator('img')).toHaveCount(1);
      await expect
        .poll(() =>
          portraits.evaluateAll(
            (images) =>
              new Set(
                images
                  .filter((img) => img instanceof HTMLImageElement && img.naturalWidth > 0)
                  .map((img) => [img.style.left, img.style.top].join(','))
              ).size
          )
        )
        .toBe(10);
    }

    await page.setViewportSize({ width: 390, height: 844 });
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth
        )
      )
      .toBe(true);
  });

  test('uses the faction glyph for a non-Ork Rules model', async ({ page }) => {
    await page.goto('/faction/space-marines/datasheet/intercessor-squad');
    const profile = page.getByTestId('datasheet-profile');
    await expect(profile).toBeVisible();
    const model = profile.getByTestId('rules-model').first();
    await expect(model.locator('[data-glyph="space-marines"]')).toBeVisible();
    await expect(model.locator('[data-glyph^="ork-"]')).toHaveCount(0);
  });
});
