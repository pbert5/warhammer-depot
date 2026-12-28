import { legacyTest } from './legacy-fixture';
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

legacyTest('inspect 2026 house rules, change profiles and preserve deliberate edits', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/necromunda');
  await button('New gang').click();
  await page.getByLabel('Gang name').fill('Profile test ' + Date.now());
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption('House Orlock');
  await button('Create gang').click();
  await button('Add fighter').click();
  await page.getByLabel('Preset edition').selectOption('2026');
  await button('View Orlock Road Captain details').click();
  const captain = page.getByTestId('fighter-preset-detail');
  const reference = captain.getByRole('link', { name: 'Full fighter reference' });
  await expect(reference).toHaveAttribute('target', '_blank');
  const path = await reference.getAttribute('href');
  const tab = await page.context().newPage();
  await tab.goto(path!);
  await expect(tab.getByRole('combobox', { name: 'Fighter edition' })).toHaveValue('2026');
  await expect(tab.getByTestId('fighter-reference').getByRole('heading', { name: 'Orlock Road Captain', exact: true })).toBeVisible();
  await expect(tab.getByRole('button', { name: /^Choose Orlock/ })).toHaveCount(0);
  await noOverflow(tab);
  await tab.close();
  await captain.getByRole('button', { name: 'Bravado', exact: true }).click();
  await expect(page.getByTestId('necromunda-context')).toContainText('Skill set');
  await page.keyboard.press('Escape');
  await captain.getByRole('button', { name: 'Choose Orlock Road Captain' }).click();
  await expect(page.getByLabel('Fighter name')).toBeFocused();
  await expect(page.getByRole('combobox', { name: 'Fighter type', exact: true })).toHaveValue('Orlock Road Captain');
  await expect(page.getByLabel('Base cost')).toHaveValue('115');
  await expect(page.getByLabel('Experience')).toHaveValue('61');
  await expect(page.getByRole('spinbutton', { name: 'Armour save', exact: true })).toHaveValue('5');
  const stock = page.getByTestId('equipment-browser');
  await expect(stock.getByLabel('Edition', { exact: true })).toHaveValue('2026');
  await expect(stock).toContainText('House Orlock offers');
  await expect(stock.getByTestId('equipment-card').first()).toBeVisible();
  await page.getByLabel('Fighter name').fill('Draft');
  await button('Change fighter preset').click();
  await button('Continue to presets').click();
  await page.getByLabel('Preset edition').selectOption('2023');
  await button('Choose Road Captain').click();
  await expect(page.getByLabel('Fighter name')).toHaveValue('Draft');
  await expect(page.getByLabel('Base cost')).toHaveValue('95');
  await expect(page.getByRole('spinbutton', { name: 'Armour save', exact: true })).toHaveCount(0);
  await expect(stock.getByLabel('Edition', { exact: true })).toHaveValue('2023');
  await noOverflow(page);
});

legacyTest('switch games, manage a gang, export and import a separate copy', async ({ page }) => {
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
  await button('Add custom').click();
  await page.getByLabel('Fighter name').fill('Rivet');
  await page.getByRole('combobox', { name: 'Fighter type', exact: true }).selectOption('Road Boss');
  await expect(page.getByLabel('Base cost')).toHaveValue('120');
  const gear = page.getByTestId('equipment-browser');
  await gear.getByLabel('Search equipment').fill('needle');
  await expect(gear.getByText('No matching equipment.')).toBeVisible();
  await gear.getByLabel('Equipment source').selectOption('trading');
  await expect(gear.getByText('Needle pistol', { exact: true })).toBeVisible();
  await gear.getByLabel('Equipment source').selectOption('fighter');
  await gear.getByLabel('Search equipment').fill('rapid fire');
  await expect(gear.locator('summary').filter({ hasText: 'Basic Weapons' })).toBeVisible();
  await expect(gear.getByText('Lasgun', { exact: true })).toHaveCount(0);
  await gear.getByText('Autogun', { exact: true }).click();
  await gear.getByRole('button', { name: /^Add · 15 cr/ }).click();
  await expect(page.getByLabel('Autogun cost')).toHaveValue('15');
  await noOverflow(page);
  await button('Save fighter').click();
  await expect(page.getByText('865 cr remaining')).toBeVisible();
  await button('Open details for Rivet').click();
  const fighterDetails = page.getByRole('dialog', { name: 'Rivet', exact: true });
  await expect(fighterDetails.getByText('Autogun', { exact: true })).toBeVisible();
  await noOverflow(page);
  await fighterDetails.getByRole('button', { name: 'Edit fighter', exact: true }).click();
  await expect(page.getByLabel('Fighter name')).toHaveValue('Rivet');
  await page.getByLabel('Experience').fill('3');
  await button('Cancel').click();
  await expect(fighterDetails.getByText('0 XP')).toBeVisible();
  await fighterDetails.getByRole('button', { name: 'Edit fighter', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(fighterDetails.getByText('0 XP')).toBeVisible();
  await fighterDetails.getByRole('button', { name: 'Edit fighter', exact: true }).click();
  await page.getByLabel('Experience').fill('6');
  await page.getByRole('combobox', { name: 'Status', exact: true }).selectOption('Recovery');
  await button('Save fighter').click();
  await expect(fighterDetails.getByText('6 XP')).toBeVisible();
  await expect(fighterDetails.getByText('Recovery', { exact: true })).toBeVisible();
  await fighterDetails.getByRole('button', { name: 'Close' }).click();
  await expect(fighterDetails).toHaveCount(0);
  await expect(button('Edit Rivet')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Recovery', { exact: true })).toBeVisible();
  await expect(page.getByText('Autogun', { exact: true })).toBeVisible();
  const autogun = page.getByTestId('equipment-card').filter({ hasText: 'Autogun' }).first();
  await expect(autogun).toContainText('Autogun — static rounds');
  await expect(autogun).toContainText('Autogun — warp rounds');
  await expect(autogun.getByTestId('weapon-profile')).toHaveCount(3);
  await expect(autogun).toContainText('8"');
  await expect(autogun).toContainText('24"');
  await expect(autogun).toContainText('3');
  await expect(autogun).toContainText('1');
  await expect(autogun).toContainText('4+');
  await expect(autogun).toContainText('Rapid Fire (1)');
  await expect(autogun).toContainText('Limited');
  await expect(autogun).toContainText('Shield Breaker');
  await expect(autogun).toContainText('Shock');
  await expect(autogun).toContainText('Cursed');
  await expect(autogun).toContainText('Single Shot');
  await noOverflow(page);
  await button('Trading Post').click();
  await button('Move Autogun to stash').click();
  await page.getByLabel('Move Autogun to fighter').selectOption({ label: 'Rivet' });
  await expect(button('Move Autogun to stash')).toBeVisible();
  await button('Save Trading Post').click();
  await button('Edit gang').click();
  const stashSearch = page.getByLabel('Search equipment');
  await stashSearch.fill('armour');
  await stashSearch.press('Enter');
  await expect(gear.getByText('Mesh Armour', { exact: true })).toBeVisible();
  await gear.getByLabel('Maximum price').fill('10');
  await expect(gear.getByText('Mesh Armour', { exact: true })).toHaveCount(0);
  await expect(gear.getByText('Flak Armour', { exact: true })).toBeVisible();
  await button('+ Add custom equipment').click();
  await page.getByLabel('Custom equipment', { exact: true }).fill('Test keepsake');
  await page.getByLabel('Custom equipment cost').fill('7');
  await button('Add · 7 cr').click();
  await expect(page.getByLabel('Test keepsake cost')).toHaveValue('7');
  await button('Remove Test keepsake').click();
  await page.getByRole('spinbutton', { name: 'Reputation' }).fill('3');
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

legacyTest('search reference and review Munda Manager details before importing', async ({ page }) => {
  await page.goto('/necromunda/reference?edition=2023');
  const search = page.getByLabel('Search reference');
  await search.fill('Road Boss');
  await expect(page.getByText('Road Boss', { exact: true })).toBeVisible();
  await expect(page.getByText('Forge Tyrant', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Trading Post', exact: true }).click();
  await search.fill('Plentiful');
  await expect(page.getByRole('heading', { name: 'Lasgun', exact: true })).toBeVisible();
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

legacyTest('house shortcuts, local catalogue photos and keyboard enlargement', async ({ page }) => {
  const externalImages: string[] = [];
  // A worker profile can contain gangs from earlier tests. Show the first-visit shortcuts.
  await page.route('**/api/gangs', (route) => route.fulfill({ json: [] }));
  page.on('request', (req) => {
    if (req.resourceType() === 'image' && new URL(req.url()).origin !== new URL(page.url()).origin)
      externalImages.push(req.url());
  });
  await page.goto('/necromunda');
  const houses = page.getByRole('button', { name: /^Start a gang with House/ });
  await expect(houses).toHaveCount(6);
  await expect(page.getByRole('region', { name: 'N26 gang guides' }).getByRole('link', { name: /^House / }).locator('img')).toHaveCount(6);
  await noOverflow(page);
  await page.getByRole('button', { name: 'Start a gang with House Goliath' }).click();
  await expect(page.getByRole('combobox', { name: 'Gang type', exact: true })).toHaveValue(
    'House Goliath'
  );
  await expect(page.getByRole('button', { name: 'Enlarge photo for House Goliath' })).toBeVisible();
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption('custom');
  await expect(page.locator('dialog[open] img')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: 'Browse reference' }).click();
  await page.getByLabel('Fighter edition').selectOption('2023');
  for (const [tab, count] of [
    ['Fighters', 26],
    ['Trading Post', 14],
    ['Vehicles', 3]
  ] as const) {
    await page.getByRole('button', { name: tab, exact: true }).click();
    if (tab === 'Trading Post') {
      await page.getByLabel('Edition', { exact: true }).selectOption('2023');
      await page.getByLabel('Market', { exact: true }).selectOption('General');
    }
    const photos = page.locator('main button[aria-label^="View "][aria-label$=" details"] img');
    if (tab === 'Fighters') {
      // The catalogue supplies a needle rifle image for Arbelesta, not a portrait.
      const hiredGun = page.getByRole('heading', { name: 'Arbelesta Raen Catallus' }).locator('../..');
      await expect(hiredGun.locator('svg').first()).toBeVisible();
      await expect(hiredGun.locator('img')).toHaveCount(0);
    }
    if (tab === 'Trading Post')
      await expect.poll(() => photos.count()).toBeGreaterThanOrEqual(count);
    else await expect(photos).toHaveCount(count);
    const decoded = await photos.evaluateAll(async (images) => {
      const files = images as HTMLImageElement[];
      files.forEach((img) => {
        img.loading = 'eager';
      });
      await Promise.all(files.map((img) => img.decode()));
      return files.every(
        (img) => img.naturalWidth > 0 && img.alt && new URL(img.src).origin === location.origin
      );
    });
    expect(decoded).toBe(true);
    await noOverflow(page);
    const button = photos.first().locator('../..').getByRole('button', { name: /^Enlarge photo for / });
    await button.focus();
    await page.keyboard.press('Enter');
    const viewer = page.getByTestId('necromunda-photo-dialog');
    await expect(viewer).toBeVisible();
    await expect(viewer.locator('img')).toHaveAttribute(
      'src',
      (await photos.first().getAttribute('src'))!
    );
    await noOverflow(page);
    await page.keyboard.press('Escape');
    await expect(viewer).toHaveCount(0);
    await expect(button).toBeFocused();
  }
  expect(externalImages).toEqual([]);
});

legacyTest('uses spare collection models as editable recruitment suggestions', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/necromunda/collection');
  await button('Add model').click();
  await page.getByRole('combobox', { name: 'House or faction', exact: true }).selectOption('House Orlock');
  await page.getByLabel('Model name').fill('Road Boss');
  await page.getByLabel('Quantity', { exact: true }).fill('2');
  await button('Add to collection').click();
  await expect(page.getByRole('heading', { name: 'Road Boss', exact: true })).toBeVisible();
  await page.goto('/necromunda');
  await button('New gang').click();
  await page.getByLabel('Gang name').fill('Collection matches ' + Date.now());
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption('House Orlock');
  await button('Create gang').click();
  await button('Add fighter').click();
  await page.getByLabel('Preset edition').selectOption('2023');
  await page.getByText('From your collection', { exact: true }).click();
  await button('Road Boss · 2 available').click();
  await expect(page.getByLabel('Base cost')).toHaveValue('120');
  await page.getByLabel('Fighter name').fill('Rivet');
  await button('Save fighter').click();
  await button('Add fighter').click();
  await page.getByLabel('Preset edition').selectOption('2023');
  await page.getByText('From your collection', { exact: true }).click();
  await expect(button('Road Boss · 1 available')).toBeVisible();
  await page.goto('/necromunda/collection');
  await expect(page.getByText('House Orlock · Fighter · ×2')).toBeVisible();
});

test('manages Necromunda collection entries independently of gangs', async ({ page }) => {
  await page.goto('/necromunda/collection');
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await button('Add model').click();
  await page.getByRole('combobox', { name: 'House or faction', exact: true }).selectOption('House Orlock');
  // Other recruitment tests can share this worker's collection.
  const model = 'Road Boss conversion';
  await page.getByLabel('Model name').fill(model);
  await page.getByLabel('Quantity', { exact: true }).fill('2');
  await page.getByLabel('Build state').selectOption('Built');
  await noOverflow(page);
  await button('Add to collection').click();
  const entry = page.getByTestId('collection-item').filter({ hasText: model });
  await expect(entry).toBeVisible();
  await page.reload();
  await expect(entry).toContainText('House Orlock · Fighter · ×2');
  await noOverflow(page);
  await entry.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByLabel('Model name').fill('Rivet');
  await button('Save changes').click();
  await expect(entry).toHaveCount(0);
  await page.getByLabel('Search collection').fill('unrelated');
  await expect(button('Remove')).toHaveCount(0);
  await page.getByLabel('Search collection').clear();
  page.once('dialog', (dialog) => dialog.accept());
  const edited = page.getByTestId('collection-item').filter({ hasText: 'Rivet' });
  await edited.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(edited).toHaveCount(0);
});

legacyTest('stage purchases and settle a sale against campaign credits', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const gear = page.getByTestId('equipment-browser');
  const name = 'Trading test ' + Date.now();
  await page.goto('/necromunda');
  await button('New gang').click();
  await page.getByLabel('Gang name').fill(name);
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption('House Orlock');
  await page.getByText('Campaign & notes', { exact: true }).click();
  await page.getByLabel('Credits on hand').fill('35');
  await button('Create gang').click();
  await button('Trading Post').click();
  await gear.getByLabel('Search equipment').fill('lasgun');
  await gear.getByText('Lasgun', { exact: true }).click();
  await gear.getByLabel('Equipment quantity').fill('3');
  await expect(gear.getByRole('button', { name: /^Buy/ })).toBeDisabled();
  const view = gear.getByRole('group', { name: 'Equipment view' });
  await view.getByRole('button', { name: 'Grid', exact: true }).click();
  await expect(gear.getByLabel('Search equipment')).toHaveValue('lasgun');
  await expect(gear.getByRole('button', { name: 'Select Lasgun', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  await expect(gear.getByLabel('Equipment quantity')).toHaveValue('3');
  await gear.getByLabel('Equipment quantity').fill('2');
  await noOverflow(page);
  await gear.getByRole('button', { name: /^Buy/ }).click();
  await expect(page.getByLabel('Sale price for Lasgun')).toHaveCount(2);
  await button('Cancel').click();
  await expect(page.getByText('35 cr', { exact: true })).toBeVisible();
  await button('Trading Post').click();
  await expect(page.getByLabel('Sale price for Lasgun')).toHaveCount(0);
  await gear.getByLabel('Search equipment').fill('lasgun');
  await gear.getByText('Lasgun', { exact: true }).click();
  await gear.getByLabel('Equipment quantity').fill('2');
  await gear.getByRole('button', { name: /^Buy/ }).click();
  await button('Save Trading Post').click();
  await expect(page.getByText('5 cr', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText('Lasgun', { exact: true })).toHaveCount(2);
  await button('Trading Post').click();
  await page.getByLabel('Sale price for Lasgun').first().fill('9');
  await button('Sell').first().click();
  await expect(page.getByLabel('Sale price for Lasgun')).toHaveValue('');
  await noOverflow(page);
  await button('Save Trading Post').click();
  await expect(page.getByText('14 cr', { exact: true })).toBeVisible();
  await expect(page.getByText('Lasgun', { exact: true })).toHaveCount(1);
});

legacyTest('filters reference fighters by faction without clearing search', async ({ page }) => {
  await page.goto('/necromunda/reference');
  await expect(page.getByLabel('Fighter edition')).toHaveValue('2026');
  await page.getByLabel('Fighter edition').selectOption('all');
  const group = page.getByRole('group', { name: 'Filter by faction' });
  const chip = (name: string) => group.getByRole('button', { name, exact: true });
  await expect(chip('All')).toHaveAttribute('aria-pressed', 'true');
  await expect(group.getByRole('button')).toHaveCount(7);
  await expect(group.locator('button [data-munda-glyph]')).toHaveCount(7);
  await expect(chip('Hired Guns').locator('[data-glyph="villun"]')).toBeVisible();
  for (const name of ['Cawdor', 'Delaque', 'Escher', 'Goliath', 'Orlock']) {
    const button = chip('House ' + name);
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(group.locator('[aria-pressed=true]')).toHaveCount(['Cawdor', 'Delaque', 'Escher', 'Goliath', 'Orlock'].indexOf(name) + 1);
    await expect(page.getByText('House ' + name + ' ·', { exact: false }).first()).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Forge Tyrant', exact: true })).toBeVisible();
  await chip('House Goliath').click();
  await expect(page.getByRole('heading', { name: 'Forge Tyrant' })).toHaveCount(0);
  await noOverflow(page);
  await chip('All').click();
  await chip('Hired Guns').press('Enter');
  await expect(page.getByText('Hired Guns ·', { exact: false }).first()).toBeVisible();
  const search = page.getByLabel('Search reference');
  await search.fill('Road Boss');
  await expect(page.getByText(/No matches/)).toBeVisible();
  await chip('All').press('Space');
  await expect(search).toHaveValue('Road Boss');
  await expect(page.getByRole('heading', { name: 'Road Boss', exact: true })).toBeVisible();
});

legacyTest('Reference links fighter lists to grouped stock and searches without a gang', async ({
  page
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const heading = (name: string) => page.getByRole('heading', { name, exact: true });
  await page.route('**/api/gangs', (route) => route.fulfill({ json: [] }));
  await page.goto('/necromunda/reference?edition=2023');
  await button('Equipment for Greenhorn').click();
  await expect(button('Trading Post')).toBeFocused();
  await expect(page.getByLabel('Fighter equipment list')).toHaveValue('Greenhorn');
  await expect(heading('Stub Gun')).toBeVisible();
  await expect(heading('Boltgun')).toHaveCount(0);
  await page.getByLabel('Fighter equipment list').selectOption('Road Boss');
  await expect(heading('Boltgun')).toBeVisible();
  await page.getByLabel('Equipment source').selectOption('trading');
  await page.getByLabel('Edition', { exact: true }).selectOption('2023');
  await page.getByLabel('Market', { exact: true }).selectOption('General');
  const basic = page.locator('summary').filter({ hasText: 'Basic Weapons' });
  await basic.press('Enter');
  await expect(heading('Boltgun')).toBeHidden();
  await page.getByLabel('Search reference').fill('Rapid Fire');
  await expect(heading('Boltgun')).toBeVisible();
  await page.getByLabel('Maximum price').fill('15');
  await expect(heading('Autogun')).toBeVisible();
  await expect(heading('Boltgun')).toHaveCount(0);
  await page.getByLabel('Maximum price').fill('1');
  await page.getByLabel('Filter by availability').selectOption('Rare 9');
  await expect(page.getByText('No matching equipment.')).toBeVisible();
  await button('Clear search').click();
  await page.getByLabel('Maximum price').clear();
  await expect(heading('Needle pistol')).toBeVisible();
  await expect(button('Trade Needle pistol')).toHaveCount(0);
  await noOverflow(page);
  await button('Skills').click();
  await expect(heading('Nerves of Steel')).toBeVisible();
  await button('Campaigns').click();
  await expect(page.getByText('Dominion Campaign')).toBeVisible();
  await expect(page.getByText('Chaos Corrupted')).toBeVisible();
});

legacyTest('Reference opens the chosen item in the gang Trading Post and preserves the search', async ({
  page
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const name = 'Reference trade ' + Date.now();
  await page.goto('/necromunda');
  await button('New gang').click();
  await page.getByLabel('Gang name').fill(name);
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption('House Orlock');
  await page.getByText('Campaign & notes', { exact: true }).click();
  await page.getByLabel('Credits on hand').fill('35');
  await button('Create gang').click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  const id = page.url().split('/').pop()!;
  await page.goto('/necromunda/reference?section=trading-post');
  await page.getByLabel('Trading gang').selectOption(id);
  await page.getByLabel('Search reference').fill('plentiful');
  await page.getByLabel('Search reference').fill('Mung vase');
  await button('Trade Mung vase').click();
  const browser = page.getByTestId('equipment-browser');
  await expect(browser.getByRole('button', { name: /^Buy/ })).toBeDisabled();
  await browser.getByLabel('Equipment price').fill('20');
  await expect(button('Buy · 20 cr')).toBeEnabled();
  await button('Cancel').click();
  await page.getByLabel('Search reference').fill('plentiful');
  await button('Trade Lasgun').click();
  await expect(page.getByLabel('Search equipment')).toHaveValue('Lasgun');
  await button('Buy · 15 cr').click();
  await noOverflow(page);
  await button('Save Trading Post').click();
  await expect(page.getByText(name + ' saved · 20 cr on hand')).toBeVisible();
  await expect(page.getByLabel('Search reference')).toHaveValue('plentiful');
  await button('Trade & manage stash').click();
  await page.getByLabel('Sale price for Lasgun').fill('10');
  await button('Sell').click();
  await button('Cancel').click();
  await page.getByRole('link', { name: 'Open gang', exact: true }).click();
  await expect(page.getByText('20 cr', { exact: true })).toBeVisible();
  await expect(page.getByText('Lasgun', { exact: true })).toBeVisible();
  await button('Trading Post').click();
  await browser.getByLabel('Edition', { exact: true }).selectOption('2026');
  await browser.getByLabel('Search equipment').fill('Autogun');
  await browser.getByText('Autogun [N26]', { exact: true }).click();
  await button('Buy · 20 cr').click();
  await button('Save Trading Post').click();
  await page.reload();
  await expect(page.getByText('Autogun [N26]', { exact: true })).toBeVisible();
  await expect(page.getByText('Lasgun', { exact: true })).toBeVisible();
});

legacyTest('Reference distinguishes house prices, Nomad gear and N26 ammunition', async ({ page }) => {
  await page.goto('/necromunda/reference?section=trading-post');
  const search = page.getByLabel('Search reference');
  const heading = (name: string) => page.getByRole('heading', { name, exact: true });
  await expect(page.getByText(/^\d{4} listings of \d{4}$/)).toBeVisible();
  await search.fill('lasgun');
  await page.getByLabel('Gang equipment list').selectOption('House Escher');
  await expect(heading('Lasgun [Escher]')).toBeVisible();
  await expect(heading('Lasgun [Van Saar]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await search.fill('blast carbine');
  await page.getByLabel('Market', { exact: true }).selectOption('Nomad');
  await expect(heading('Blast carbine [Nomad]')).toBeVisible();
  await page.getByLabel('Market', { exact: true }).selectOption('General');
  await page.getByLabel('Edition', { exact: true }).selectOption('2026');
  await search.fill('Autogun');
  await expect(heading('Autogun [N26]')).toBeVisible();
  await page.getByLabel('Maximum price').fill('10');
  await expect(heading('Autogun [N26]')).toHaveCount(0);
  await expect(heading('Autogun — warp round [N26]')).toBeVisible();
  await noOverflow(page);
});
