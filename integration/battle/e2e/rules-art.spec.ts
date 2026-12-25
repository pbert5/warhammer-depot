import { test, expect } from '@playwright/test';

test.describe('Rules unit art', () => {
  test('assigns Drukhari branches and saves a shared transport insignia', async ({ page }) => {
    let assignments = { version: 1, models: {}, weapons: {} };
    await page.route('**/api/symbol-assignments', async (route) => {
      if (route.request().method() === 'PUT') assignments = route.request().postDataJSON();
      await route.fulfill({ json: assignments, headers: { etag: '"test"' } });
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/settings/symbols');
    await page.getByLabel('Model faction').selectOption('Drukhari');
    const search = page.getByRole('searchbox', { name: 'Find models' });
    const targets = page.getByRole('region', { name: 'Assignment targets' });
    for (const [name, glyph] of [
      ['Kabalite Warriors', 'drukhari:kabal'], ['Wyches', 'drukhari:wych-cult'],
      ['Wracks', 'drukhari:haemonculus-coven'], ['Incubi', 'drukhari']
    ]) {
      await search.fill(name);
      await expect(targets.getByRole('button', { name, exact: true }).locator(`[data-glyph="${glyph}"]`)).toBeVisible();
    }
    await expect(page.getByRole('group', { name: 'Drukhari insignia' })).toHaveCount(0);

    await search.fill('Raider');
    const picker = page.getByRole('group', { name: 'Drukhari insignia' });
    const symbol = picker.getByRole('button', { name: 'Wych Cult', exact: true });
    await expect(picker.getByRole('button', { name: 'Use automatic' })).toHaveAttribute('aria-pressed', 'true');
    await symbol.click();
    const save = page.getByRole('button', { name: 'Save to repo' });
    await save.click();
    await expect(page.getByRole('status')).toContainText('Saved to data/symbols/assignments.json');
    await page.reload();
    await page.getByLabel('Model faction').selectOption('Drukhari');
    await search.fill('Raider');
    await expect(symbol).toHaveAttribute('aria-pressed', 'true');
    await expect(targets.getByRole('button', { name: /^Raider/ }).locator('[data-glyph="drukhari:wych-cult"]')).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await picker.getByRole('button', { name: 'Use automatic' }).click();
    await save.click();
    await expect(page.getByRole('status')).toContainText('Saved to data/symbols/assignments.json');
    await expect(targets.getByRole('button', { name: /^Raider/ }).locator('[data-glyph="drukhari"]')).toBeVisible();
  });

  test('saves and displays two copies of the same symbol', async ({ page }) => {
    let assignments = { version: 1, models: {}, weapons: {} };
    await page.route('**/api/symbol-assignments', async (route) => {
      if (route.request().method() === 'PUT') assignments = route.request().postDataJSON();
      await route.fulfill({ json: assignments, headers: { etag: '"test"' } });
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/settings/symbols');
    const target = page.getByRole('searchbox', { name: 'Find models' });
    const picker = page.getByRole('region', { name: 'Choose symbol' });
    const search = picker.getByRole('textbox', { name: 'Search symbols' });
    const rokkit = picker.getByRole('button', { name: 'Rokkit', exact: true });
    await target.fill('Megatrakk Scrapjet');
    await search.fill('Rokkit');
    await rokkit.click();
    await picker.getByRole('button', { name: 'Add second symbol' }).click();
    await rokkit.click();
    await page.getByRole('button', { name: 'Save to repo' }).click();
    await expect(page.getByRole('status')).toContainText('Saved to data/symbols/assignments.json');
    expect(assignments.models).toEqual({ 'megatrakk-scrapjet': ['glyph:rokkit:0', 'glyph:rokkit:0'] });

    await page.reload();
    await target.fill('Megatrakk Scrapjet');
    await expect(picker.locator('[data-symbol-pair] [data-glyph="glyph:rokkit:0"]')).toHaveCount(2);
  });

  test('appends a second symbol to the existing default', async ({ page }) => {
    let assignments = { version: 1, models: {}, weapons: {} };
    await page.route('**/api/symbol-assignments', async (route) => {
      if (route.request().method() === 'PUT') assignments = route.request().postDataJSON();
      await route.fulfill({ json: assignments, headers: { etag: '"test"' } });
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/settings/symbols');
    const target = page.getByRole('searchbox', { name: 'Find models' });
    const picker = page.getByRole('region', { name: 'Choose symbol' });
    const save = page.getByRole('button', { name: 'Save to repo' });
    const pair = picker.locator('[data-symbol-pair]');
    await target.fill('Megatrakk Scrapjet');
    await expect(picker.getByText('Default symbol', { exact: true })).toBeVisible();
    await picker.getByRole('button', { name: 'Add second symbol' }).click();
    await picker.getByRole('textbox', { name: 'Search symbols' }).fill('Rokkit');
    await picker.getByRole('button', { name: 'Rokkit', exact: true }).click();
    await expect(pair.locator('[data-glyph]')).toHaveCount(2);
    await expect(pair.locator('[data-glyph="ork-buggy"]')).toBeVisible();
    await save.click();
    await expect(page.getByRole('status')).toContainText('Saved to data/symbols/assignments.json');
    expect(assignments.models).toEqual({ 'megatrakk-scrapjet': ['default', 'glyph:rokkit:0'] });
    await page.reload();
    await target.fill('Megatrakk Scrapjet');
    await expect(pair.locator('[data-glyph="glyph:rokkit:0"]')).toBeVisible();
    await picker.getByRole('button', { name: 'Remove second symbol' }).click();
    await expect(picker.getByText('Default symbol', { exact: true })).toBeVisible();
    await save.click();
    await expect(page.getByRole('status')).toContainText('Saved to data/symbols/assignments.json');
    expect(assignments.models).toEqual({});
  });

  test('saves and removes a second symbol for the Megatrakk Scrapjet', async ({ page }) => {
    let assignments = { version: 1, models: {}, weapons: {} };
    await page.route('**/api/symbol-assignments', async (route) => {
      if (route.request().method() === 'PUT') assignments = route.request().postDataJSON();
      await route.fulfill({ json: assignments, headers: { etag: '"test"' } });
    });
    await page.goto('/settings/symbols');
    const target = page.getByRole('region', { name: 'Assignment targets' });
    const picker = page.getByRole('region', { name: 'Choose symbol' });
    const rokkit = picker.getByRole('button', { name: 'Rokkit', exact: true });
    const save = page.getByRole('button', { name: 'Save to repo' });
    await target.getByRole('searchbox', { name: 'Find models' }).fill('Megatrakk Scrapjet');
    await picker.getByRole('textbox', { name: 'Search symbols' }).fill('Trukk');
    await picker.getByRole('button', { name: 'Trukk', exact: true }).click();
    await picker.getByRole('button', { name: 'Add second symbol' }).click();
    await picker.getByRole('textbox', { name: 'Search symbols' }).fill('Rokkit');
    await rokkit.click();
    await expect(rokkit).toHaveAttribute('aria-pressed', 'true');
    await expect(picker.getByText('Trukk + Rokkit', { exact: true })).toBeVisible();
    await save.click();
    await expect(page.getByRole('status')).toContainText('Saved to data/symbols/assignments.json');
    expect(assignments.models).toEqual({ 'megatrakk-scrapjet': ['model:trukk', 'glyph:rokkit:0'] });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload();
    await target.getByRole('searchbox', { name: 'Find models' }).fill('Megatrakk Scrapjet');
    const pair = picker.locator('[data-symbol-pair]');
    await expect(pair.locator('[data-glyph]')).toHaveCount(2);
    await expect(pair.locator('[data-glyph="ork-trukk"]')).toBeVisible();
    await expect(pair.locator('[data-glyph="glyph:rokkit:0"]')).toBeVisible();

    await picker.getByRole('button', { name: 'Remove second symbol' }).click();
    await save.click();
    await expect(page.getByRole('status')).toContainText('Saved to data/symbols/assignments.json');
    expect(assignments.models).toEqual({ 'megatrakk-scrapjet': 'model:trukk' });
  });

  test('groups alternate Ork model names into one symbol assignment', async ({ page }) => {
    let assignments = {
      version: 1,
      models: { 'mega-nobz': 'glyph:dakka:2', meganobz: 'glyph:bad-moons:1' },
      weapons: {}
    };
    await page.route('**/api/symbol-assignments', async (route) => {
      if (route.request().method() === 'PUT') assignments = route.request().postDataJSON();
      await route.fulfill({ json: assignments, headers: { etag: '"test"' } });
    });
    await page.goto('/settings/symbols');
    const targets = page.getByRole('region', { name: 'Assignment targets' });
    const search = targets.getByRole('searchbox', { name: 'Find models' });
    const row = targets.getByRole('button', { name: /^Meganob\b/ });
    await expect(targets.getByLabel('Customized only (1)')).toBeEnabled();
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Meganobz, Mega Nob, Mega Nobz');
    for (const name of ['Mega Nob', 'Mega Nobz', 'Meganobz']) {
      await search.fill(name);
      await expect(row).toHaveCount(1);
    }
    await row.click();
    await expect(page.getByText('Multiple saved symbols')).toBeVisible();
    await page.getByRole('button', { name: 'Dakka · 1', exact: true }).click();
    await page.getByRole('button', { name: 'Save to repo' }).click();
    await expect(page.getByRole('status').getByText('Saved to data/symbols/assignments.json')).toBeVisible();
    expect(assignments.models).toEqual({ meganob: 'glyph:dakka:0' });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(row).toBeVisible();
    await page.getByRole('button', { name: 'Add second symbol' }).click();
    await page.getByRole('button', { name: 'Dakka · 2', exact: true }).click();
    await page.getByRole('button', { name: 'Save to repo' }).click();
    await expect(page.getByRole('status').getByText('Saved to data/symbols/assignments.json')).toBeVisible();
    expect(assignments.models).toEqual({ meganob: ['glyph:dakka:0', 'glyph:dakka:1'] });

    await page.goto('/faction/orks?q=Meganobz');
    const squad = page.locator('a[href="/faction/orks/datasheet/meganobz"]');
    await expect(squad.locator('[data-symbol-pair] .model-glyph')).toHaveCount(6);
    await squad.click();
    await expect(page.getByTestId('rules-model').locator('[data-symbol-pair] .model-glyph')).toHaveCount(2);
  });

  test('saves and resets unit group layouts from the Models tab', async ({ page }) => {
    let assignments: { version: number; models: object; weapons: object; unitGroups?: Record<string, boolean> } = {
      version: 1, models: {}, weapons: {}
    };
    await page.route('**/api/symbol-assignments', async (route) => {
      if (route.request().method() === 'PUT') assignments = route.request().postDataJSON();
      await route.fulfill({ json: assignments, headers: { etag: '"test"' } });
    });
    await page.setViewportSize({ width: 390, height: 844 });
    const findModel = (name: string) => page.getByRole('searchbox', { name: 'Find models' }).fill(name);
    const save = async () => {
      await page.getByRole('button', { name: 'Save to repo' }).click();
      await expect(page.getByRole('status')).toContainText('Saved to data/symbols/assignments.json');
    };
    const layout = (name: string) => page.getByRole('group', { name, exact: true });
    const toggle = (name: string) => layout(name).getByRole('switch', { name: 'Show as a group' });
    const group = '[data-unit-symbol="group"]';
    await page.goto('/settings/symbols');
    await expect(page.getByRole('button', { name: /^models$/i })).toHaveAttribute('aria-pressed', 'true');
    await findModel('Breaka Boy');
    await expect(page.getByRole('heading', { name: 'Breaka Boy', level: 2, exact: true })).toBeVisible();
    await expect(toggle('Breaka Boyz')).toBeChecked();
    await toggle('Breaka Boyz').uncheck();
    await expect(layout('Breaka Boyz').getByRole('button', { name: 'Use automatic' })).toBeVisible();

    await findModel('Warboss');
    await page.getByRole('region', { name: 'Assignment targets' }).getByRole('button', { name: 'Warboss', exact: true }).click();
    await expect(toggle('Warboss')).not.toBeChecked();
    await toggle('Warboss').check();
    await save();
    expect(assignments.unitGroups).toEqual({ '000000001': true, '000003861': false });

    await page.reload();
    await findModel('Breaka Boyz');
    await expect(toggle('Breaka Boyz')).not.toBeChecked();
    await expect(layout('Breaka Boyz').getByRole('button', { name: 'Use automatic' })).toBeVisible();

    await page.goto('/faction/orks?q=Warboss');
    const warboss = page.locator('a[href="/faction/orks/datasheet/warboss"]');
    await expect(warboss.locator(`${group} .model-glyph`)).toHaveCount(3);
    await expect(warboss.locator('[data-unit-symbol-leader]')).toHaveCount(0);
    await page.goto('/faction/orks?q=Breaka%20Boyz');
    const squad = page.locator('a[href="/faction/orks/datasheet/breaka-boyz"]');
    await expect(squad.locator('.model-glyph')).toHaveCount(1);
    await squad.click();
    const model = page.getByTestId('rules-model').filter({ hasText: /^Breaka Boy\b/ });
    await expect(model.locator('.model-glyph')).toHaveCount(1);

    await page.goto('/settings/symbols');
    await findModel('Breaka Boyz');
    await layout('Breaka Boyz').getByRole('button', { name: 'Use automatic' }).click();
    await expect(toggle('Breaka Boyz')).toBeChecked();
    await save();
    expect(assignments.unitGroups).toEqual({ '000000001': true });
    await page.goto('/faction/orks?q=Breaka%20Boyz');
    await expect(squad.locator(`${group} .model-glyph`)).toHaveCount(3);
    await expect(squad.locator('[data-unit-symbol-leader="Nob"] [data-glyph="ork-nob"]')).toBeVisible();
    await expect(squad.locator(`${group} [data-glyph="ork-breaka"]`)).toHaveCount(2);

    await page.goto('/settings/symbols');
    await page.getByLabel('Model faction').selectOption('Space Marines');
    await findModel('Intercessor Squad');
    await page.getByRole('region', { name: 'Assignment targets' }).getByRole('button', { name: 'Intercessor Squad', exact: true }).click();
    await toggle('Intercessor Squad').uncheck();
    await save();
    expect(assignments.unitGroups).toEqual({ '000000001': true, '000001157': false });
  });

  for (const { width, view, hideLore } of [
    { width: 1366, view: 'Grid', hideLore: false },
    { width: 390, view: 'List', hideLore: true }
  ]) {
    test(`opens the datasheet and enlarges its photo from ${view} view`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      if (hideLore) {
        await page.goto('/settings');
        const lore = page.getByTestId('show-fluff-text-toggle');
        await lore.click();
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
    // SymbolTriangle uses one and a half single-symbol widths for a squad.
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
