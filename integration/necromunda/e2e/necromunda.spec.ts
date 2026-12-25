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
  // Rapid round-trip navigation should not interrupt a previous route transition.
  await page.emulateMedia({ reducedMotion: 'reduce' });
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
  await expect(page.getByRole('button', { name: 'Add custom', exact: true })).toBeVisible();
  const edition = page.getByRole('combobox', { name: 'Preset edition', exact: true });
  await expect(edition).toHaveValue('2026');
  await expect(edition.locator('option').first()).toHaveValue('2026');
  await expect(button('Choose Orlock Wrecker')).toBeVisible();
  const picker = page.getByTestId('fighter-preset-picker');
  await expect(picker.locator('[data-munda-glyph="fighter"][data-glyph="boss"]').first()).toBeVisible();
  await picker.locator('dt button').first().click();
  await expect(page.getByText('Movement', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByText('Movement', { exact: true })).toBeHidden();
  await expect(picker).toBeVisible();
  await noOverflow(page);
  await button('Add custom').click();
  await expect(page.getByLabel('Fighter type')).toHaveValue('');
  await expect(page.getByLabel('Base cost')).toHaveValue('0');
  await expect(page.getByLabel('Armour save (Sv)')).toBeVisible();
  await button('Back to presets').click();
  await edition.selectOption('2023');
  await button('Choose Arbelesta Raen Catallus').click();
  await expect(page.getByLabel('Needle long rifle cost')).toHaveValue('0');
  await expect(button('Remove Infiltrate')).toBeVisible();
  await button('Back to presets').click();
  await edition.selectOption('2026');
  await expect(button('Choose Road Boss')).toHaveCount(0);
  const wrecker = page.locator('article').filter({has: button('Choose Orlock Wrecker')});
  await wrecker.getByText('Agility', {exact:true}).click();
  await expect(wrecker.getByRole('link', {name:'Sprint'})).toHaveAttribute('href', /6-sprint/);
  await noOverflow(page);
  await button('Choose Orlock Wrecker').click();
  await expect(page.getByLabel('Armour save (Sv)')).toHaveValue('6');
  await expect(page.getByLabel('Experience')).toHaveValue('4');
  await expect(page.getByLabel('Jump booster cost')).toHaveValue('0');
  await expect(button('Remove Nerves of Steel')).toBeVisible();
  await noOverflow(page);
  await button('Back to presets').click();
  await edition.selectOption('2023');
  await button('Choose Road Boss').click();
  await expect(button('Remove Nerves of Steel')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Back to presets', exact: true })).toBeVisible();
  const randomize = page.getByRole('button', { name: 'Randomize name', exact: true });
  await expect(randomize).toBeVisible();
  await randomize.click();
  const firstName = await page.getByLabel('Fighter name').inputValue();
  expect(firstName).toBeTruthy();
  await randomize.click();
  await expect(page.getByLabel('Fighter name')).not.toHaveValue(firstName);
  await page.getByLabel('Fighter name').fill('Rivet');
  const customPhoto = page.getByTestId('fighter-editor').locator('input[type="file"]');
  await expect(customPhoto).toHaveCount(1);
  await customPhoto.setInputFiles({
    name: 'rivet.png',
    mimeType: 'image/png',
    buffer: Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
      'base64'
    )
  });
  await expect(page.getByLabel('Base cost')).toHaveValue('120');
  await expect(button('Replace photo')).toBeVisible();
  await page.getByLabel('Equipment', { exact: true }).selectOption('Autogun');
  await button('Add equipment').click();
  await expect(page.getByLabel('Autogun cost')).toHaveValue('15');
  await expect(button('Autogun').locator('[data-weapon-glyph]')).toBeVisible();
  await noOverflow(page);
  await button('Save fighter').click();
  await expect(page.getByText('865 cr remaining')).toBeVisible();
  await button('Edit Rivet').click();
  await expect(page.getByLabel('Armour save (Sv)')).toHaveCount(0);
  await page.getByLabel('Experience').fill('6');
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Recovery');
  await button('Save fighter').click();
  await expect(page.getByText('6 XP')).toBeVisible();
  const portrait = button('Enlarge photo for Road Boss').locator('img');
  await page.reload();
  await expect(portrait).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
  await expect(page.getByText('Recovery', { exact: true })).toBeVisible();
  await expect(page.locator('[data-munda-glyph="status"][data-glyph="urty"]')).toBeVisible();
  await expect(button('Autogun').locator('[data-weapon-glyph]')).toBeVisible();
  await expect(page.getByText('Autogun', { exact: true })).toBeVisible();
  await noOverflow(page);
  await button('Edit gang').click();
  await page.getByLabel('Reputation').fill('3');
  const catalogueEdition = page.getByLabel('Stash and vehicle catalogue');
  await expect(catalogueEdition).toHaveValue('2026');
  await expect(page.getByRole('option', { name: /Orlock Outrider Quad/ })).toHaveCount(0);
  await catalogueEdition.selectOption('2023');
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
  await expect(portrait).toHaveAttribute('src', /^data:image\/jpeg;base64,/);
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
  const edition = page.getByLabel('Reference edition');
  await expect(edition).toHaveValue('2026');
  await page.getByLabel('Find a gang guide').fill('Orlock Wrecker');
  await expect(page.getByRole('link', { name: /House Orlock/ })).toBeVisible();
  await page.getByRole('button', { name: 'Trading Post' }).click();
  await page.getByLabel('Search reference').fill('Autogun');
  await expect(page.getByRole('heading', { name: 'Autogun', exact: true })).toBeVisible();
  await expect(page.getByText(/Lethality 1/).first()).toBeVisible();
  await page.getByRole('button', { name: 'Vehicles' }).click();
  await page.getByLabel('Search vehicles').fill('Tauros');
  await page.getByRole('link', { name: 'Enforcer Tauros Venator' }).click();
  await expect(page.getByRole('dialog', { name: 'Enforcer Tauros Venator' })).toContainText('N26');
  await page.goBack();
  await noOverflow(page);
  await page.getByRole('button', { name: 'Fighters' }).click();
  await edition.selectOption('2023');
  const search = page.getByLabel('Search reference');
  await search.fill('Road Boss');
  await expect(page.getByText('Road Boss', { exact: true })).toBeVisible();
  await expect(page.getByText('Forge Tyrant', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Trading Post' }).click();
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

test('house shortcuts, local catalogue photos and keyboard enlargement', async ({ page }) => {
  const externalImages: string[] = [];
  // A worker profile can contain gangs from earlier tests. Show the first-visit shortcuts.
  await page.route('**/api/gangs', route => route.fulfill({ json: [] }));
  page.on('request', req => {
    if (req.resourceType() === 'image' && new URL(req.url()).origin !== new URL(page.url()).origin)
      externalImages.push(req.url());
  });
  await page.goto('/necromunda');
  const houses = page.getByRole('button', { name: /^Start a gang with House/ });
  await expect(houses).toHaveCount(6);
  await expect(page.getByRole('region', { name: 'N26 gang guides' }).getByRole('link', { name: /^House / }).locator('img')).toHaveCount(6);
  await noOverflow(page);
  await page.getByRole('button', { name: 'Start a gang with House Goliath' }).click();
  await expect(page.getByRole('combobox', { name: 'Gang type', exact: true })).toHaveValue('House Goliath');
  await expect(page.getByRole('button', { name: 'Enlarge photo for House Goliath' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption('custom');
  await expect(page.locator('dialog[open] img')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Browse reference' }).click();
  await page.getByLabel('Reference edition').selectOption('2023');
  const photos = page.locator('main button[aria-label^="Enlarge photo for "] img, main button[aria-label^="View "][aria-label$=" details"] img');
  for (const [tab, count] of [['Fighters', 27], ['Trading Post', 14], ['Vehicles', 3]] as const) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    await expect(photos).toHaveCount(count);
    const decoded = await photos.evaluateAll(async (images) => {
      const files = images as HTMLImageElement[];
      files.forEach(img => { img.loading = "eager"; });
      await Promise.all(files.map(img => img.decode()));
      return files.every(img => img.naturalWidth > 0 && img.alt && new URL(img.src).origin === location.origin);
    });
    expect(decoded).toBe(true);
    await noOverflow(page);
    const button = page.locator('main button[aria-label^="Enlarge photo for "]').first();
    await button.focus();
    await page.keyboard.press('Enter');
    const viewer = page.getByTestId('necromunda-photo-dialog');
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('img')).toHaveAttribute('src', (await photos.first().getAttribute('src'))!);
    await noOverflow(page);
    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
    await expect(button).toBeFocused();
  }
  expect(externalImages).toEqual([]);
});

test('gang scope follows the Trading Post and interactive glyphs', async ({ page }) => {
  await page.goto('/necromunda/reference?edition=2023');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const gang = (name: string) => page.getByRole('group', { name: 'Gang', exact: true })
    .getByRole('button', { name, exact: true });
  await expect(gang('All')).toHaveAttribute('aria-pressed', 'true');
  await button('WS').first().click();
  await expect(page.getByRole('dialog')).toContainText('Weapon Skill');
  await page.keyboard.press('Escape');
  await gang('Cawdor').click();
  await expect(button('Road Boss')).toHaveCount(0);
  await button('Trading Post').click();
  await expect(button('Sheenbird (Exotic Beast)')).toBeVisible();
  const category = page.getByLabel('Trading Post category');
  await category.selectOption('Personal Equipment');
  await expect(button('Lasgun')).toHaveCount(0);
  await gang('Orlock').click();
  await expect(category).toHaveValue('');
  await expect(button('Sheenbird (Exotic Beast)')).toHaveCount(0);
  await expect(button('Needle pistol')).toHaveCount(0);
  await expect(button('Lasgun').locator('[data-weapon-glyph="zzap"]')).toHaveCount(1);
  await button('Lasgun').focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Linked gangs');
  await noOverflow(page);
  await page.keyboard.press('Escape');
  await expect(button('Lasgun')).toBeFocused();
  await gang('Hired Guns').click();
  await expect(button('Needle pistol')).toBeVisible();
  await expect(button('Lasgun')).toHaveCount(0);
  await gang('All').click();
  await expect(page.getByText('14 of 14')).toBeVisible();
  await page.getByLabel('Sort reference').selectOption('name');
  await expect(page.locator('main h3 button').first()).toHaveText('Autogun');
  await page.getByLabel('Search reference').fill('Plentiful');
  await expect(button('Lasgun')).toBeVisible();
  await button('Plentiful').click();
  await expect(dialog).toContainText('Lasgun');
  await noOverflow(page);
});

test('gang details link to stock and vehicle glyphs show profiles', async ({ page }) => {
  await page.goto('/necromunda/reference?edition=2023');
  const button = (name: string) => page.getByRole('button', {name, exact: true});
  await button('Orlock').click();
  await button('House Orlock').click();
  await page.getByRole('dialog').getByRole('button', {name: 'Lasgun', exact: true}).click();
  await expect(page.getByText(/Linked gangs ·/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', {name: 'House Orlock'}).getByText(/Trading Post ·/)).toBeVisible();
  await page.keyboard.press('Escape');
  await button('Vehicles').click();
  await button('Orlock Outrider Quad').click();
  await expect(page.getByRole('dialog', {name: 'Orlock Outrider Quad'})).toContainText('4 / 3 / 3');
  await noOverflow(page);
});
