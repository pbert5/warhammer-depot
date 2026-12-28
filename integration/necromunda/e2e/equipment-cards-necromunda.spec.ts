import { test, expect, type Page } from './fixtures';
import { equipFromList } from './recruitment-gear';

const noOverflow = async (page: Page) => {
  expect(
    await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          'main, dialog[open], dialog[open] [role=dialog] > div, [data-testid=equipment-card], [data-testid=equipment-card] > div, [data-testid=weapon-profile] dl'
        )
      ]
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .map((element) => element.tagName)
    )
  ).toEqual([]);
};

test('renders and edits an N26 Goliath Bully weapon card and custom stash gear', async ({
  page
}) => {
  const gangName = `N26 card gang ${Date.now()}`;
  const button = (name: string) => page.getByRole('button', { name, exact: true });

  await page.goto('/necromunda');
  await button('New gang').click();
  await page.getByLabel('Gang name').fill(gangName);
  await page
    .getByRole('combobox', { name: 'Gang type', exact: true })
    .selectOption('House Goliath');
  await button('Create gang').click();
  await button('Add fighter').click();
  await expect(page.getByLabel('Preset edition')).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Include loadouts' }).uncheck();
  await button('Choose Goliath Bully').click();

  await page.getByLabel('Fighter name').fill('Bully');
  await expect(page.getByLabel('Fighter type')).toHaveValue('Goliath Bully');
  await expect(page.getByText(/N26 .* recruitment prices/)).toBeVisible();

  await equipFromList(page, 'Bolt pistol');
  await expect(page.getByLabel('Bolt pistol cost')).toHaveValue('45');
  await button('Save fighter').click();

  const weapon = page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' }).first();
  await expect(weapon).toContainText('Bolt pistol');
  await expect(weapon).toContainText('45 cr');
  await expect(weapon).toContainText('Bolt Weapons');
  await expect(weapon.locator('img, svg').first()).toBeVisible();
  const boltProfile = weapon.getByTestId('weapon-profile');
  await expect(boltProfile).toHaveCount(1);
  await expect(boltProfile.getByRole('button', { name: 'Ballistic Skill, 5+' })).toBeVisible();
  await expect(boltProfile.getByRole('button', { name: /Weapon Skill/ })).toHaveCount(0);
  // Bars carry the ordinary 6/12 range bands. The compact row keeps the
  // attack values together and leaves exact range details in the key.
  await expect(boltProfile.getByRole('button', { name: /Strength, 4/ })).toBeVisible();
  await expect(boltProfile.getByRole('button', { name: /Armour penetration, -1/ })).toBeVisible();
  await expect(boltProfile.getByRole('button', { name: /Lethality, 2/ })).toBeVisible();
  await expect(boltProfile.getByRole('button', { name: /Short range/ })).toHaveCount(0);
  await expect(boltProfile.getByRole('button', { name: /Long range/ })).toHaveCount(0);
  await expect(boltProfile.getByRole('listitem')).toHaveText([
    'Ammo (3+)',
    'Light',
    'Rapid Fire (1)'
  ]);
  await noOverflow(page);

  await button('Manage loadout for Bully').click();
  await expect(page.getByLabel('Filter recruitment gear')).toBeFocused();
  await expect(page.getByRole('heading', { name: 'Edit fighter', exact: true })).toBeInViewport();
  const editor = page.getByRole('dialog', { name: 'Edit fighter', exact: true });
  await expect.poll(() => editor.evaluate((el) => {
    const { width, height } = el.getBoundingClientRect();
    return width >= innerWidth - 1 && height >= innerHeight - 1;
  })).toBe(true);
  const results = editor.getByTestId('equipment-results');
  const view = editor.getByRole('group', { name: 'Equipment view' });
  await expect(view.getByRole('button', { name: /settings/i })).toHaveCount(0);
  await expect(view.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true');
  await expect(results.locator(':scope > details > summary')).toHaveText([
    /^Weapons · /,
    /^Armour · /,
    /^Wargear · /
  ]);
  await expect(results.getByTestId('equipment-kind-armour')).toContainText('Mesh armour');
  expect(await results.evaluate((el) => getComputedStyle(el).overflowY)).toBe('visible');
  const filter = page.getByLabel('Filter recruitment gear');
  await filter.fill('bolt');
  await view.getByRole('button', { name: 'Grid', exact: true }).click();
  await expect(view.getByRole('button', { name: 'Grid', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(filter).toHaveValue('bolt');
  const boltCards = results.getByTestId('equipment-kind-weapons').getByTestId('equipment-card');
  await expect(boltCards.first().getByTestId('weapon-profile')).toBeVisible();
  if (page.viewportSize()!.width >= 768) {
    const bolt = results.getByRole('button', { name: 'Equip Bolt pistol', exact: true });
    const boltgun = results.getByRole('button', { name: 'Equip Boltgun', exact: true });
    expect((await bolt.boundingBox())!.x).not.toBe((await boltgun.boundingBox())!.x);
  }
  await noOverflow(page);
  // Settings is adjacent to the mode group and intentionally has no group membership.
  const settings = editor.getByRole('button', { name: 'Grid settings' });
  await settings.click();
  const popup = page.getByRole('dialog', { name: 'Grid settings' });
  await popup.getByRole('button', { name: '1 per row' }).click();
  await popup.getByLabel('Show thumbnails').uncheck();
  await popup.getByLabel('Show icons').uncheck();
  await popup.getByRole('button', { name: 'Done' }).click();
  await expect(settings).toBeFocused();
  await expect(filter).toHaveValue('bolt');
  await expect(boltCards.first().getByTestId('weapon-profile')).toBeVisible();
  expect(await boltCards.first().evaluate(card =>
    getComputedStyle(card.parentElement!).gridTemplateColumns.split(' ').length
  )).toBe(1);
  await view.getByRole('button', { name: 'Quick', exact: true }).click();
  await expect(view.getByRole('button', { name: 'Quick', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await expect(results.locator('.equipment-quick-grid').first()).toBeVisible();
  await expect(editor.getByRole('button', { name: 'Quick view settings' })).toBeVisible();
  await noOverflow(page);
  await page.getByLabel('Filter recruitment gear').fill('salvo');
  await results.locator('summary.quick-unit').filter({ hasText: 'Combat shotgun' }).first().click();
  const shotgun = page.getByTestId('equipment-card').filter({ hasText: 'Combat shotgun' });
  await expect(shotgun.getByTestId('weapon-profile')).toHaveCount(2);
  await expect(shotgun).toContainText('shredder ammo');
  await button('Equip Combat shotgun with salvo and shredder ammo').click();
  await expect(page.getByText('1 equipped', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Combat shotgun with salvo and shredder ammo cost')).toHaveValue(
    '35'
  );
  await noOverflow(page);
  await button('Cancel').click();
  await expect(shotgun).toHaveCount(0);
  await button('Edit Bully').click();
  await expect(page.getByLabel('Fighter type')).toHaveValue('Goliath Bully');
  await expect(page.getByLabel('Bolt pistol cost')).toHaveValue('45');
  await page.getByLabel('Bolt pistol cost').fill('43');
  await button('Save fighter').click();
  await expect(page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' })).toHaveCount(
    1
  );
  await expect(page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' })).toContainText(
    '43 cr'
  );
  await page.reload();
  await expect(page.getByText('Roster cost', { exact: true }).locator('..')).toContainText('68 cr');
  const reloadedWeapon = page
    .getByTestId('equipment-card')
    .filter({ hasText: 'Bolt pistol' })
    .first();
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
  await expect(stash.getByTestId('weapon-profile')).toHaveCount(0);
  await noOverflow(page);
});

test('opens local equipment art inside fighter details and keeps a traded profile through export', async ({
  page
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const name = 'Equipment trade ' + Date.now();
  await page.goto('/necromunda');
  await button('New gang').click();
  await page.getByLabel('Gang name').fill(name);
  await page
    .getByRole('combobox', { name: 'Gang type', exact: true })
    .selectOption('House Goliath');
  await page.getByText('Campaign & notes', { exact: true }).click();
  await page.getByLabel('Credits on hand').fill('25');
  await button('Create gang').click();
  await button('Add fighter').click();
  await expect(page.getByLabel('Preset edition')).toHaveCount(0);
  await page.getByRole('checkbox', { name: 'Include loadouts' }).uncheck();
  await button('Choose Goliath Bully').click();
  await page.getByLabel('Fighter name').fill('Torch');
  await expect(page.getByLabel('Fighter type')).toHaveValue('Goliath Bully');
  await equipFromList(page, 'Flamer');
  await button('Save fighter').click();
  await button('Open details for Torch').click();
  const details = page.getByRole('dialog', { name: 'Torch', exact: true });
  const zoom = details.getByRole('button', { name: 'Enlarge photo for Flamer' });
  await zoom.click();
  const photo = page.getByTestId('necromunda-photo-dialog');
  await expect(photo).toBeVisible();
  await expect
    .poll(() =>
      photo
        .locator('img')
        .evaluate(
          (image: HTMLImageElement) =>
            image.naturalWidth > 0 && new URL(image.currentSrc).origin === location.origin
        )
    )
    .toBe(true);
  await page.keyboard.press('Escape');
  await expect(photo).toHaveCount(0);
  await expect(zoom).toBeFocused();
  await details.getByRole('button', { name: 'Close' }).click();
  const id = page.url().split('/').pop()!;

  await page.goto('/necromunda/reference?section=trading-post');
  await page.getByLabel('Trading gang').selectOption(id);
  await page.getByLabel('Search reference').fill('Autogun [N26]');
  await button('Trade Autogun [N26]').click();
  await button('Buy · 20 cr').click();
  await page.getByLabel('Move Autogun [N26] to fighter').selectOption({ label: 'Torch' });
  await button('Save Trading Post').click();
  await expect(page.getByText(name + ' saved · 5 cr on hand')).toBeVisible();
  await page.getByRole('link', { name: 'Open gang', exact: true }).click();
  await button('Manage loadout for Torch').click();
  const cost = page.getByLabel('Autogun [N26] cost');
  await expect(cost).toHaveValue('20');
  await cost.fill('17');
  await button('Save fighter').click();
  const owned = page.getByTestId('equipment-card').filter({ hasText: 'Autogun [N26]' });
  await expect(owned).toContainText('17 cr');
  const download = page.waitForEvent('download');
  await button('Export gang').click();
  const file = await (await download).path();
  await page.goto('/necromunda');
  await page.getByTestId('import-input').setInputFiles(file!);
  await button('Import as new gang').click();
  await expect(owned).toContainText('17 cr');
  await expect(
    owned.getByTestId('weapon-profile').first().getByRole('button', { name: 'Lethality, 1' })
  ).toBeVisible();
  await noOverflow(page);
});
