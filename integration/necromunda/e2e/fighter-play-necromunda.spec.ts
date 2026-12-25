import { test, expect, type Page } from './fixtures';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function recruit(page: Page) {
  await page.goto('/necromunda');
  await button(page, 'New gang').click();
  await page.getByLabel('Gang name').fill('Fighter play ' + Date.now());
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption('House Orlock');
  await button(page, 'Create gang').click();
  await button(page, 'Add fighter').click();
  await button(page, 'Choose Orlock Road Captain').click();
  await page.getByLabel('Fighter name').fill('Rivet');
  await button(page, 'Save fighter').click();
  await expect(button(page, 'Edit Rivet')).toBeVisible();
}

test('award XP from the roster and details, correct an amount and retry a failed save', async ({
  page
}) => {
  await recruit(page);
  await expect(button(page, '61 XP')).toBeVisible();
  await button(page, 'Add XP to Rivet').click();
  const award = page.getByRole('dialog', { name: 'Add XP', exact: true });
  const amount = award.getByLabel('Amount to add');
  await expect(amount).toHaveValue('1');
  await button(page, '+3').click();
  await expect(award.getByRole('status')).toContainText('64 XP');
  await button(page, 'Cancel').click();
  await expect(button(page, '61 XP')).toBeVisible();
  await button(page, 'Add XP to Rivet').click();
  for (const invalid of ['', '-1', '0', '2.5', '9999999']) {
    await amount.fill(invalid);
    await expect(award.locator('button[type=submit]')).toBeDisabled();
  }
  await amount.fill('7');
  await page.route(
    '**/api/gangs/*',
    (route) => route.fulfill({ status: 503, json: { error: 'XP save interrupted' } }),
    { times: 1 }
  );
  await button(page, 'Add 7 XP').click();
  await expect(award).toContainText('XP save interrupted');
  await expect(amount).toHaveValue('7');
  await button(page, 'Add 7 XP').click();
  await expect(button(page, '68 XP')).toBeVisible();

  await button(page, 'Open details for Rivet').click();
  const details = page.getByRole('dialog', { name: 'Rivet', exact: true });
  await details.getByRole('button', { name: 'Add XP to Rivet' }).click();
  await expect(award).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(details.getByText('68 XP')).toBeVisible();
  await details.getByRole('button', { name: 'Add XP to Rivet' }).click();
  await button(page, 'Add 1 XP').click();
  await expect(details.getByText('69 XP')).toBeVisible();
  await page.reload();
  await expect(button(page, '69 XP')).toBeVisible();
  await expect(button(page, 'Roster cost, 135 cr')).toBeVisible();
  await button(page, 'Edit Rivet').click();
  await expect(page.getByLabel('Experience')).toHaveValue('69');
  await expect(page.getByLabel('Autogun cost')).toHaveValue('20');
});

test('keep defence visible, expand mental checks and refresh attack rolls from edited stats', async ({
  page
}) => {
  await recruit(page);
  const card = page.getByTestId('fighter-summary');
  await expect(card.locator('dl').first().locator('dt')).toHaveText(['M', 'I', 'T', 'W', 'Sv']);
  await expect(button(page, 'Attacks, 2')).toBeVisible();
  await expect(button(page, 'Cool, 8')).toBeHidden();
  await card.getByText('Mental stats', { exact: true }).press('Enter');
  await expect(button(page, 'Cool, 8')).toBeVisible();
  await button(page, 'Full profile').click();
  const profile = page.getByRole('dialog', { name: 'Full profile' });
  await expect(profile.locator('dt')).toHaveCount(13);
  await expect(profile.getByRole('link', { name: 'Full fighter reference' })).toHaveAttribute(
    'href', /edition=2026.*fighter=Orlock\+Road\+Captain/
  );
  await page.keyboard.press('Escape');
  await expect(button(page, 'Full profile')).toBeFocused();
  const mode = card.getByTestId('weapon-profile').first();
  await expect(mode).toContainText('8" / 24"');
  await expect(mode.getByRole('button', { name: 'Ballistic Skill, 3+' })).toBeVisible();
  await button(page, 'Edit Rivet').click();
  const editor = page.getByTestId('fighter-editor');
  await editor.getByLabel('BS', { exact: true }).fill('4');
  await editor.getByText('Mental stats', { exact: true }).click();
  await editor.getByLabel('Cl', { exact: true }).fill('7');
  await button(page, 'Save fighter').click();
  await expect(mode.getByRole('button', { name: 'Ballistic Skill, 4+' })).toBeVisible();
  await expect(button(page, 'Cool, 7')).toBeVisible();
  await button(page, 'Open details for Rivet').click();
  const details = page.getByRole('dialog', { name: 'Rivet' });
  await expect(details.getByRole('button', { name: 'Ballistic Skill, 4+' }).first()).toBeVisible();
  await details.getByText('Mental stats', { exact: true }).click();
  await expect(details.getByRole('button', { name: 'Cool, 7' })).toBeVisible();
});

test('use the bearer’s Weapon Skill and Strength with a melee weapon and keep custom gear', async ({
  page
}) => {
  await page.goto('/necromunda');
  await button(page, 'New gang').click();
  await page.getByLabel('Gang name').fill('Melee play ' + Date.now());
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption('House Goliath');
  await button(page, 'Create gang').click();
  await button(page, 'Add fighter').click();
  await page.getByRole('checkbox', { name: 'Include loadouts' }).uncheck();
  await button(page, 'Choose Goliath Bully').click();
  await page.getByLabel('Fighter name').fill('Hammer');
  await page.getByLabel('Filter recruitment gear').fill('Servo-arm');
  await button(page, 'Equip Servo-arm').click();
  await button(page, '+ Add custom equipment').click();
  await page.getByLabel('Custom equipment', { exact: true }).fill('Keepsake');
  const cost = page.getByLabel('Custom equipment cost');
  await cost.fill('1.2');
  await expect(button(page, 'Equip')).toBeDisabled();
  await cost.fill('7');
  await button(page, 'Equip').click();
  await button(page, 'Save fighter').click();
  await expect(button(page, 'Edit Hammer')).toBeVisible();
  await page.reload();
  const card = page.getByTestId('fighter-summary');
  const weapons = card.getByRole('region', { name: 'Weapons' });
  const gear = card.getByRole('region', { name: 'Wargear' });
  await expect(weapons.getByTestId('weapon-profile')).toHaveCount(1);
  await expect(weapons.getByRole('button', { name: 'Weapon Skill, 5+' })).toBeVisible();
  await expect(card.getByRole('button', { name: /Ballistic Skill/ })).toHaveCount(0);
  await expect(gear).toContainText('Keepsake');
  await expect(gear).toContainText('No catalogue profile');
  await expect(button(page, 'Roster cost, 97 cr')).toBeVisible();
  await button(page, 'Strength, 6').click();
  await expect(page.getByTestId('necromunda-context')).toContainText('3 +3 = 6');
  await page.keyboard.press('Escape');
  await expect(button(page, 'Strength, 6')).toBeFocused();
  const left = await weapons.boundingBox();
  const right = await gear.boundingBox();
  if (page.viewportSize()!.width >= 768) {
    expect(left!.x + left!.width).toBeLessThanOrEqual(right!.x);
  } else {
    expect(left!.y + left!.height).toBeLessThanOrEqual(right!.y);
  }
  expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});
