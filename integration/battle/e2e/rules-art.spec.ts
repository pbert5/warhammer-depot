import { test, expect } from './fixtures';

test.describe('Rules unit art', () => {
  test('configuration exposes symbol families and paired variants', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/settings/configuration?sheet=symbols');
    await expect(page.getByTestId('configuration-editor')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Symbol assignments' })).toBeVisible();
    await page.getByLabel('Search configuration').fill('Dakkajet');
    await expect(page.getByRole('button').filter({ hasText: 'Dakkajet' }).first()).toBeVisible();
    await page.getByLabel('Search symbols').fill('Rokkit');
    await expect(page.getByRole('button', { name: /Rokkit/ }).first()).toBeVisible();
  });

  test('personal paired assignments persist without changing shared defaults', async ({ page, request, e2eProfileId }) => {
    const initial = await request.get('/api/profile-configuration', { headers: { 'x-depot-profile-id': e2eProfileId } });
    const personal = await initial.json();
    const response = await request.put('/api/profile-configuration', {
      headers: { 'x-depot-profile-id': e2eProfileId, 'if-match': initial.headers()['etag'], 'content-type': 'application/json' },
      data: { ...personal, values: { ...personal.values, 'model:dakkajet': 'default|glyph:rokkit:0' } }
    });
    expect(response.ok()).toBeTruthy();
    await page.goto('/faction/orks/datasheet/dakkajet');
    await expect(page.getByTestId('rules-model').locator('[data-symbol-pair]').first()).toBeVisible();
    const shared = await request.get('/api/configuration');
    expect((await shared.json()).base['model:dakkajet']).toBeUndefined();
  });

  test('unit group layout and role aliases remain configurable', async ({ page }) => {
    await page.goto('/settings/configuration?sheet=units');
    await page.getByLabel('Search units').fill('Breaka Boyz');
    await expect(page.getByTestId('unit-row-breaka-boyz')).toContainText('Breaka Boy');
    await expect(page.getByRole('combobox', { name: 'Breaka Boyz layout', exact: true })).toBeVisible();
    for (const role of ['Nob', 'Breaka Boy']) {
      await expect(page.getByLabel(`Include Breaka Boyz ${role}`, { exact: true })).toBeChecked();
      const alias = page.getByLabel(`Breaka Boyz ${role} label`, { exact: true });
      await alias.fill(`Custom ${role}`);
      await expect(alias).toHaveValue(`Custom ${role}`);
    }
  });

  for (const { width, view, hideLore } of [
    { width: 1366, view: 'Grid', hideLore: false },
    { width: 390, view: 'List', hideLore: true }
  ]) {
    test(`opens the datasheet and enlarges its photo from ${view} view`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      if (hideLore) {
        await page.goto('/settings');
        await expect(page.getByRole('combobox', { name: 'Configuration pack' })).toBeVisible();
        const lore = page.getByTestId('show-fluff-text-toggle');
        if (await lore.isChecked()) await lore.click();
        await expect(lore).toHaveAttribute('aria-checked', 'false');
      }
      await page.goto('/faction/orks?q=Painboy');
      await page.getByRole('button', { name: `${view} view` }).click();

      const card = page.getByTestId('unit-catalogue-card').filter({
        has: page.getByRole('link', { name: 'Painboy', exact: true })
      });
      await expect(card).toBeVisible();
      const expand = card.getByRole('button', { name: 'Enlarge photo of Painboy' });
      test.skip((await expand.count()) === 0, 'Requires the optional miniature photo cache');

      await expand.click();
      const dialog = page.getByTestId('unit-photo-dialog');
      await expect(dialog).toBeVisible();
      await expect(page).toHaveURL(/\/faction\/orks\?q=Painboy$/);
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await expect(expand).toBeFocused();

      const photo = card.locator('img');
      await photo.scrollIntoViewIfNeeded();
      const box = await photo.boundingBox();
      expect(box).not.toBeNull();
      await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
      await expect(page).toHaveURL(/\/faction\/orks\/datasheet\/painboy$/);
      await expect(dialog).toHaveCount(0);

      if (hideLore) await expect(page.getByTestId('datasheet-fluff')).toHaveCount(0);
      const datasheetPhoto = page.getByTestId('datasheet-profile').getByTestId('unit-photo');
      await datasheetPhoto.locator('img').click();
      await expect(dialog.getByRole('img', { name: 'Painboy' })).toBeVisible();
      await expect(page).toHaveURL(/\/faction\/orks\/datasheet\/painboy$/);
      await dialog.getByRole('button', { name: 'Close photo' }).click();
      await expect(dialog).toHaveCount(0);
      await expect(datasheetPhoto.getByRole('button', { name: 'Enlarge photo of Painboy' })).toBeFocused();
    });
  }

  test('shows faction and model glyphs in the Ork rules catalogue', async ({ page }) => {
    await page.goto('/factions');

    const orks = page
      .getByRole('link', { name: /Orks/i })
      .filter({ has: page.locator('[data-glyph="ork-boy"]') });
    await expect(orks).toHaveCount(1);
    await expect(orks.locator('[data-glyph="ork-boy"]')).toBeVisible();
    await expect(orks.locator('[data-glyph="ork-boy"]')).toHaveCSS('width', '22px');
    await orks.click();

    await expect(page).toHaveURL(/\/faction\/orks$/);
    const boyz = page
      .getByTestId('unit-catalogue-card')
      .filter({ has: page.locator('a[href="/faction/orks/datasheet/boyz"]') });
    await expect(boyz).toHaveCount(1);
    const group = boyz.locator('[data-unit-symbol="group"]');
    await expect(group).toHaveCSS('width', '33px');
    await expect(group).toHaveCSS('height', '33px');
    await expect(group.locator('[data-unit-symbol-leader="Nob"] [data-glyph="ork-nob"]')).toBeVisible();
    await expect(group.locator('[data-glyph="ork-boy"]')).toHaveCount(2);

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
    await expect(boy.locator('[data-glyph="ork-boy"]')).toHaveCSS('width', '26px');
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= document.documentElement.clientWidth
        )
      )
      .toBe(true);
  });

  test('uses distinct Ork glyphs on catalogue cards and their model profiles', async ({ page }) => {
    await page.goto('/faction/orks');

    const units = [
      ['nobz', 'ork-nob'],
      ['meganobz', 'ork-meganob'],
      ['dakkajet', 'ork-flya'],
      ['weirdboy', 'ork-oddboy', 'warp'],
      ['warboss-in-mega-armour', 'ork-meganob', 'boss']
    ];
    for (const [slug, glyph, mark] of units) {
      const link = page.locator(`a[href="/faction/orks/datasheet/${slug}"]`);
      const icon = `[data-glyph="${glyph}"]`;
      await expect(link.locator(icon).first()).toBeVisible();
      if (mark) await expect(link.locator(`${icon} [data-glyph-mark="${mark}"]`)).toBeVisible();

      await link.click();
      const profile = page.getByTestId('rules-model');
      await expect(profile.locator(icon)).toBeVisible();
      if (mark) await expect(profile.locator(`${icon} [data-glyph-mark="${mark}"]`)).toBeVisible();
      await page.goBack();
    }
  });

  test('shows Boyz loadout photos in a collapsed section inside Wargear & Options', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/faction/orks/datasheet/boyz');
    await expect(page.getByTestId('datasheet-profile')).toBeVisible();
    test.skip((await page.getByText('Wargear portraits', { exact: true }).count()) === 0,
      'Requires the optional miniature photo cache');
    const wargear = page.locator('summary').filter({ hasText: 'Wargear & Options' });
    const gallery = wargear.locator('..').getByTestId('wargear-portraits');
    await expect(gallery).toHaveCount(1);
    await expect(wargear.locator('..')).not.toHaveAttribute('open');
    await wargear.click();
    const galleryToggle = gallery.locator('summary');
    await expect(galleryToggle).toBeVisible();
    await expect(gallery).not.toHaveAttribute('open');
    await expect(gallery.locator('img').first()).toBeHidden();
    await galleryToggle.click();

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
    await expect(gallery.locator('ul').getByRole('button')).toHaveCount(14);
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
    await galleryToggle.click();
    await expect(gallery).not.toHaveAttribute('open');
    await expect(trigger).toBeHidden();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });

  test('uses the faction glyph for a non-Ork Rules model', async ({ page }) => {
    await page.goto('/faction/space-marines/datasheet/intercessor-squad');
    const profile = page.getByTestId('datasheet-profile');
    await expect(profile).toBeVisible();
    const model = profile.getByTestId('rules-model').first();
    await expect(model.locator('[data-glyph="space-marines"]')).toBeVisible();
    await expect(model.locator('[data-glyph^="ork-"]')).toHaveCount(0);
    await expect(page.getByTestId('wargear-portraits')).toHaveCount(0);
  });
});
