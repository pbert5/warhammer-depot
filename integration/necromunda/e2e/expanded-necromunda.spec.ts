import { legacyTest } from './legacy-fixture';
import { test, expect } from './fixtures';
const path = '/necromunda/reference';
legacyTest('search for an Escher leader and compare the two alternate lists', async ({ page }) => {
  await page.goto(path + '?edition=all');
  const search = page.getByLabel('Search reference');
  await search.fill('Gang Queen');
  const photo = page.getByRole('button', { name: 'View Escher Gang Queen details', exact: true });
  await photo.press('Enter');
  const sheet = page.getByTestId('fighter-reference');
  await expect(sheet).toContainText('135 cr');
  await expect(sheet).toContainText('Wyld Hunts · Unavailable');
  await expect(sheet).toContainText('Primary skill sets');
  await expect(sheet).toContainText('Secondary skill sets');
  await expect(sheet).toContainText('Finesse');
  await expect(sheet).toContainText('Escher Chem Mother');
  await sheet.getByRole('button', { name: /Escher Wyld Leader/ }).click();
  await expect(sheet).toContainText('145 cr');
  await expect(sheet).toContainText('Catfall');
  await expect(sheet).toContainText('Infiltrate');
  await expect(sheet.getByText(/Recruitment prices/)).toBeVisible();
  await expect(sheet.locator('figure').first()).toBeVisible();
  expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(photo).toBeFocused();
  await expect(search).toHaveValue('Gang Queen');
  await page.getByRole('button', { name: 'Gang Queen', exact: true }).click();
  await expect(sheet).toContainText('Agility · Combat · Leadership');
  await expect(sheet).toContainText('Escher Wyld Leader');
  await sheet.getByRole('button', { name: /Escher Chem Mother/ }).click();
  await expect(sheet).toContainText('Mentor');
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(search).toHaveValue('Gang Queen');
});
test('compare Venator stat lines and preserve the guide filter', async ({ page }) => {
  await page.goto(path + '?guide=venators&q=Profile+1');
  const photo = page.getByRole('button', { name: 'View House Hunt Leader · Profile 1 details' });
  await photo.click();
  const sheet = page.getByTestId('guide-profile');
  await expect(sheet).toContainText('Different stats · M 4 · T 4');
  await sheet.getByRole('button', { name: /House Hunt Leader · Profile 2/ }).click();
  await expect(sheet.getByRole('heading', { name: 'House Hunt Leader · Profile 2' })).toBeVisible();
  await page.reload();
  await expect(sheet).toContainText('Ranks 1 and 2');
  await page.keyboard.press('Escape');
  await expect(page.getByLabel('Search Venators')).toHaveValue('Profile 1');
});
test('2026 reference names open profiles and list-specific equipment', async ({ page }) => {
  await page.goto(path + '?edition=2026');
  await page.getByLabel('Search reference').fill('Stormcaller');
  await page.getByRole('button', { name: 'Ash Waste Nomad Stormcaller', exact: true }).click();
  const sheet = page.getByTestId('fighter-reference');
  await expect(sheet).toContainText('Dustback Helamite');
  await sheet.getByText(/Recruitment prices/).click();
  await expect(sheet.getByText(/Stormcaller staff/).first()).toBeVisible();
  await sheet.getByRole('button', { name: /Open armoury/ }).click();
  await expect(page).toHaveURL(/topic=Armoury/);
  await expect(page.getByRole('heading', { name: /· Armoury/ }).first()).toBeVisible();
});
legacyTest('Trading Post and vehicle portraits retain offer and chassis details', async ({ page }) => {
  await page.goto(path + '?section=trading-post');
  await page.getByLabel('Search reference').fill('Lasgun');
  const card = page
    .getByTestId('equipment-card')
    .filter({ has: page.getByRole('heading', { name: 'Lasgun', exact: true }) })
    .first();
  await card.getByRole('button', { name: 'View Lasgun details' }).click();
  const info = page.getByTestId('necromunda-context');
  await expect(info).toContainText('Compare offers');
  await expect(info).toContainText('Lasgun [Escher]');
  await expect(info).toContainText('2026');
  await page.keyboard.press('Escape');
  await page.getByLabel('Search reference').fill('');
  await page.getByRole('button', { name: 'Vehicles', exact: true }).click();
  await page.getByRole('button', { name: 'View Orlock Outrider Quad details' }).click();
  await expect(info).toContainText('4 / 3 / 3');
  expect(await info.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});

legacyTest('a mob portrait opens comparisons and a campaign list opens its own roster', async ({
  page
}) => {
  await page.goto(path + '?section=gorkamunda');
  const opener = page.getByRole('button', { name: 'View Dakkaboss details', exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Dakkaboss', exact: true });
  await expect(dialog).toContainText('Compare this fighter');
  await dialog.getByRole('button', { name: /Ardboss/ }).click();
  await expect(page.getByRole('dialog', { name: 'Ardboss', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await page.goto(path + '?section=campaigns');
  await expect(page.getByText(/Meat · Scavenging Rolls/)).toBeVisible();
  await page.getByRole('link', { name: /Furnace Brutes/ }).click();
  await expect(page.getByLabel('Gang list', { exact: true })).toHaveValue('Furnace Brutes');
  await expect(page.getByRole('button', { name: 'Forge Despot', exact: true })).toBeVisible();
});
