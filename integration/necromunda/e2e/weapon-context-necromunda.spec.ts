import { legacyTest } from './legacy-fixture';
import { test, expect, type Page } from './fixtures';
import { equipFromList } from './recruitment-gear';

const noOverflow = async (page: Page) => {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('main, dialog[open], [data-testid="necromunda-context"]')]
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .map((element) => element.tagName)
    )
  ).toEqual([]);
};

const recruitBully = async (page: Page) => {
  await page.goto('/necromunda');
  await page.getByRole('button', { name: 'New gang', exact: true }).click();
  await page.getByLabel('Gang name').fill(`Weapon context ${Date.now()}`);
  await page
    .getByRole('combobox', { name: 'Gang type', exact: true })
    .selectOption('House Goliath');
  await page.getByRole('button', { name: 'Create gang', exact: true }).click();
  await page.getByRole('button', { name: 'Add fighter', exact: true }).click();
  await page.getByRole('button', { name: 'Add custom', exact: true }).click();
  await page.getByLabel('Fighter name').fill('Bully');
  await page
    .getByRole('combobox', { name: 'Fighter type', exact: true })
    .selectOption('Goliath Bully');
  await equipFromList(page, 'Bolt pistol');
  await expect(page.getByLabel('Bolt pistol cost')).toHaveValue('45');
  await page.getByRole('button', { name: 'Save fighter', exact: true }).click();
  return page.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' }).first();
};

test('opens N26 Bolt pistol range and trait context from roster and fighter details', async ({
  page
}) => {
  const weapon = await recruitBully(page);
  const gangUrl = page.url();
  const profile = weapon.getByTestId('weapon-profile');
  await expect(profile.locator('.weapon-range')).toHaveCount(1);
  await expect(profile.locator('.weapon-range .range-bars path')).toHaveCount(1);
  await expect(profile.locator('.weapon-range .range-effects path')).toHaveCount(1);
  await expect(profile.getByRole('button', { name: /Strength, 4/ })).toBeVisible();
  await expect(profile.getByRole('button', { name: /Armour penetration, -1/ })).toBeVisible();
  await expect(profile.getByRole('button', { name: /Lethality, 2/ })).toBeVisible();
  await expect(profile.getByRole('button', { name: /Short range/ })).toHaveCount(0);
  await expect(profile.getByRole('button', { name: /Long range/ })).toHaveCount(0);
  const armourPenetration = profile.getByRole('button', { name: /Armour penetration/i });
  await expect(armourPenetration).toBeVisible();
  await armourPenetration.click();
  const context = page.getByTestId('necromunda-context');
  await expect(context).toContainText(/Armour penetration/i);
  await expect(context).toContainText('Bolt pistol');
  await expect(context).toContainText('N26');
  await page.keyboard.press('Escape');
  await expect(context).toBeHidden();
  await expect(armourPenetration).toBeFocused();

  const key = profile.getByRole('button', { name: /^Range key for/ });
  await key.click();
  await expect(context).toContainText('Rapid Fire dice (1)');
  await expect(context).toContainText('12″');
  await page.keyboard.press('Escape');
  await expect(key).toBeFocused();

  await page.goto('/settings');
  const bars = page.getByRole('radio', { name: 'Bars' });
  const inches = page.getByRole('radio', { name: 'Inches' });
  await expect(bars).toBeChecked();
  await page.locator('label').filter({ has: inches }).click();
  await expect(inches).toBeChecked();
  await page.goto(gangUrl);
  const inchesProfile = page
    .getByTestId('equipment-card')
    .filter({ hasText: 'Bolt pistol' })
    .first()
    .getByTestId('weapon-profile');
  await expect(inchesProfile.getByRole('button', { name: /Short range, 6/ })).toBeVisible();
  await expect(inchesProfile.getByRole('button', { name: /Long range, 12/ })).toBeVisible();
  await page.goto('/settings');
  await page.locator('label').filter({ has: bars }).click();
  await expect(bars).toBeChecked();
  await page.goto(gangUrl);

  for (const trait of ['Light', 'Rapid Fire (1)', 'Ammo (3+)']) {
    const traitButton = weapon.getByRole('button', { name: trait, exact: true });
    await expect(traitButton).toBeVisible();
    await traitButton.click();
    const context = page.getByTestId('necromunda-context');
    await expect(context).toContainText(trait);
    await expect(context).toContainText('Bolt pistol');
    await expect(context).toContainText('N26');
    if (trait === 'Light') await expect(context).toContainText(/close combat/i);
    if (trait === 'Rapid Fire (1)') await expect(context).toContainText(/firepower/i);
    if (trait === 'Ammo (3+)') await expect(context).toContainText('3+');
    await noOverflow(page);
    await page.keyboard.press('Escape');
    await expect(context).toBeHidden();
    await expect(traitButton).toBeFocused();
  }

  await weapon.getByRole('button', { name: 'Light', exact: true }).click();
  await expect(context).toBeVisible();
  await context.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(context).toBeHidden();

  await page.getByRole('button', { name: 'Open details for Bully', exact: true }).click();
  const details = page.getByRole('dialog').last();
  const detailWeapon = details.getByTestId('equipment-card').filter({ hasText: 'Bolt pistol' });
  await expect(detailWeapon).toBeVisible();
  const detailTrait = detailWeapon.getByRole('button', { name: 'Light', exact: true });
  await detailTrait.click();
  await expect(page.getByTestId('necromunda-context')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('necromunda-context')).toBeHidden();
  await expect(detailTrait).toBeFocused();
  await expect(page.getByRole('dialog').last()).toContainText('Bully');
  await noOverflow(page);
});

test('keeps the recruitment filter while opening Knockback context', async ({ page }) => {
  await recruitBully(page);
  await page.getByRole('button', { name: 'Manage loadout for Bully', exact: true }).click();
  const filter = page.getByLabel('Filter recruitment gear', { exact: true });
  await filter.fill('salvo');
  const shotgun = page
    .getByTestId('equipment-card')
    .filter({ hasText: 'Combat shotgun with salvo and shredder ammo' })
    .first();
  await expect(shotgun).toBeVisible();
  const knockback = shotgun.getByRole('button', { name: 'Knockback (6+)', exact: true });
  await knockback.click();
  const context = page.getByTestId('necromunda-context');
  await expect(context).toContainText('Knockback (6+)');
  await expect(context).toContainText('Combat shotgun with salvo and shredder ammo');
  await expect(context).toContainText(/salvo ammo/i);
  await expect(context).toContainText('N26');
  await expect(context).not.toContainText(/Lethality/i);
  await noOverflow(page);
  await page.keyboard.press('Escape');
  await expect(filter).toHaveValue('salvo');
  await expect(knockback).toBeFocused();
});

legacyTest('opens 2023 Autogun trait context from Reference cards', async ({ page }) => {
  await page.goto('/necromunda/reference?section=trading-post');
  await page.getByLabel('Search reference', { exact: true }).fill('Autogun');
  await page.getByLabel('Edition', { exact: true }).selectOption('2023');
  const autogun = page
    .getByTestId('equipment-card')
    .filter({ has: page.getByRole('heading', { name: 'Autogun', exact: true }) })
    .first();
  await expect(autogun).toBeVisible();
  const rapidFire = autogun.getByRole('button', { name: 'Rapid Fire (1)', exact: true }).first();
  await rapidFire.click();
  const context = page.getByTestId('necromunda-context');
  await expect(context).toContainText('Autogun');
  await expect(context).toContainText('2023');
  await expect(context).toContainText('Rapid Fire (1)');
  await noOverflow(page);
  await page.keyboard.press('Escape');
  await expect(context).toBeHidden();
  await expect(rapidFire).toBeFocused();
});

legacyTest('inspects a Trading Post result and related traits without selecting or buying it', async ({
  page
}) => {
  await recruitBully(page);
  await page.getByRole('button', { name: 'Trading Post', exact: true }).click();
  const browser = page.getByTestId('equipment-browser');
  const search = browser.getByLabel('Search equipment');
  await search.fill('Autogun');
  const select = browser.getByRole('button', { name: 'Select Autogun', exact: true });
  await expect(select).toHaveAttribute('aria-pressed', 'false');
  const key = browser.getByRole('button', { name: /^Range key for 2023 · Autogun/ }).first();
  await key.click();
  const panel = page.getByRole('dialog', { name: 'Weapon key', exact: true });
  const trait = panel.getByRole('button', { name: 'Rapid Fire (1)', exact: true });
  await trait.click();
  await expect(page.getByRole('dialog', { name: 'Rapid Fire (1)', exact: true })).toContainText(
    'Firepower'
  );
  await page.keyboard.press('Escape');
  await expect(trait).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(key).toBeFocused();
  await expect(search).toHaveValue('Autogun');
  await expect(select).toHaveAttribute('aria-pressed', 'false');
  await expect(browser.getByLabel('Equipment quantity')).toHaveCount(0);
  await noOverflow(page);
});

test('explains roster totals and fighter characteristics without changing the draft', async ({
  page
}) => {
  await recruitBully(page);
  const context = page.getByTestId('necromunda-context');
  await page.getByText('Mental stats', { exact: true }).click();
  for (const [name, expected] of [
    ['Roster cost, 70 cr', 'Fighters and gear · 70 cr'],
    ['Cool, 6', '6 or lower on 2D6'],
    ['Weapon Skill, 5+', '5 or higher on a D6'],
    ['Active', 'crew'],
    ['1 XP', 'advancements']
  ]) {
    const button = page.getByRole('button', { name, exact: true });
    await button.click();
    await expect(context).toContainText(expected);
    await page.keyboard.press('Escape');
    await expect(button).toBeFocused();
  }
  await page.getByRole('button', { name: 'Edit Bully', exact: true }).click();
  const draft = page.getByLabel('Fighter name');
  await draft.fill('Bully draft');
  await page.getByRole('button', { name: 'About BS', exact: true }).click();
  await expect(context).toContainText('Ballistic Skill');
  await page.keyboard.press('Escape');
  await expect(draft).toHaveValue('Bully draft');
  await noOverflow(page);
});

test('returns from a nested N26 skill to the skill set and preserves focus', async ({ page }) => {
  await page.goto('/necromunda/reference?guide=goliath');
  const brawn = page.getByRole('button', { name: 'Brawn', exact: true }).first();
  await brawn.click();
  const set = page.getByRole('dialog', { name: 'Brawn', exact: true });
  const skill = set.getByRole('button', { name: 'Iron Jaw', exact: true });
  await skill.click();
  await expect(page.getByRole('dialog', { name: 'Iron Jaw', exact: true })).toContainText('N26');
  await page.keyboard.press('Escape');
  await expect(skill).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(brawn).toBeFocused();
});

legacyTest('opens skill and chassis context in Reference', async ({ page }) => {
  await page.goto('/necromunda/reference');
  const context = page.getByTestId('necromunda-context');
  await page.getByRole('button', { name: 'Skills', exact: true }).click();
  const steel = page.getByRole('button', { name: 'Nerves of Steel', exact: true });
  await expect(steel).toHaveCount(2);
  await steel.first().click();
  await expect(context).toContainText('Suppressed');
  await page.keyboard.press('Escape');
  await steel.last().click();
  await expect(context).toContainText('Pinned');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Vehicles', exact: true }).click();
  await page
    .getByRole('button', { name: /^Handling,/ })
    .first()
    .click();
  await expect(context).toContainText('Handling test');
  await noOverflow(page);
});
