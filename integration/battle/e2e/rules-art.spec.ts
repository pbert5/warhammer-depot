import { test, expect } from '@playwright/test';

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

      const trigger = boy.getByRole('button', { name: 'Enlarge Boy 1 portrait' });
      await trigger.click();
      const dialog = page.getByRole('dialog', { name: 'Boy 1' });
      await expect(dialog.getByRole('img', { name: 'Boy 1' })).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(trigger).toBeFocused();
    }

    const unitPhoto = profile.getByRole('button', { name: 'Enlarge photo of Boyz' });
    if (await unitPhoto.count()) {
      await unitPhoto.click();
      const dialog = page.getByRole('dialog', { name: 'Boyz', exact: true });
      await expect(dialog.getByRole('img', { name: 'Boyz' })).toBeVisible();
      await dialog.getByRole('button', { name: 'Close photo' }).click();
      await expect(dialog).toHaveCount(0);
      await expect(unitPhoto).toBeFocused();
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

  test('shows all Boyz loadouts and enlarges their reference photos', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/faction/orks/datasheet/boyz');
    await expect(page.getByTestId('datasheet-profile')).toBeVisible();
    const gallery = page.getByRole('region', { name: 'Wargear portraits' });
    test.skip((await gallery.count()) === 0, 'Requires the optional miniature photo cache');

    await expect(gallery.getByRole('listitem')).toHaveCount(11);
    for (const gear of ['Shoota', 'Big Shoota', 'Rokkit Launcha', 'Burna']) {
      await expect(gallery.getByRole('button', { name: `Enlarge Boy with ${gear} portrait` })).toBeVisible();
    }
    for (const gear of [
      'Big Choppa',
      'Kustom Choppa + Kombi-skorcha',
      'Kustom Choppa + Kombi-rokkit',
      'Kustom Choppa + Kustom Shoota',
      'Power Klaw + Kombi-skorcha',
      'Power Klaw + Kombi-rokkit',
      'Power Klaw + Kustom Shoota'
    ]) {
      await expect(gallery.getByText(gear, { exact: true })).toBeVisible();
    }
    await expect(gallery.getByText('Two reference photos')).toHaveCount(3);
    await expect(gallery.getByRole('button')).toHaveCount(14);
    await expect
      .poll(() => gallery.locator('img').evaluateAll((images) =>
        images.every((img) => img instanceof HTMLImageElement && img.naturalWidth >= 900)
      ))
      .toBe(true);

    const trigger = gallery.getByRole('button', { name: 'Enlarge Boy with Burna portrait' });
    await trigger.focus();
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: 'Boy with Burna' });
    const preview = dialog.getByRole('img', { name: 'Boy with Burna' });
    await expect(preview).toBeVisible();
    const dialogBox = await dialog.boundingBox();
    expect(dialogBox).not.toBeNull();
    expect(dialogBox!.width).toBeGreaterThan(300);
    expect(dialogBox!.x + dialogBox!.width).toBeLessThanOrEqual(390);
    await dialog.getByRole('button', { name: 'Close portrait' }).click();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await page.mouse.click(3, 3);
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test('uses the faction glyph for a non-Ork Rules model', async ({ page }) => {
    await page.goto('/faction/space-marines/datasheet/intercessor-squad');
    const profile = page.getByTestId('datasheet-profile');
    await expect(profile).toBeVisible();
    const model = profile.getByTestId('rules-model').first();
    await expect(model.locator('[data-glyph="space-marines"]')).toBeVisible();
    await expect(model.locator('[data-glyph^="ork-"]')).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Wargear portraits' })).toHaveCount(0);
  });
});
