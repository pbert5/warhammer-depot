import { legacyTest } from './legacy-fixture';
import { expect } from './fixtures';

legacyTest('inspect a Forge Boss and all illustrated loadouts without losing the reference search', async ({
  page
}) => {
  await page.goto('/necromunda/reference?edition=2023');
  const search = page.getByLabel('Search reference');
  await search.fill('Forge Boss');
  const trigger = page.getByRole('button', { name: 'Forge Boss', exact: true });
  await trigger.press('Enter');
  const sheet = page.getByTestId('fighter-reference');
  await expect(sheet).toBeVisible();
  await expect(sheet).toContainText('95 cr');
  await expect(sheet).toContainText('No equipment listed');
  await expect(sheet).toContainText('Choose one free skill');
  await expect(sheet).toContainText('Brawn · Ferocity');
  const ferocity = sheet.getByRole('button', { name: 'Ferocity', exact: true });
  await ferocity.click();
  const skills = page.getByRole('dialog', { name: 'Ferocity', exact: true });
  await skills.getByRole('button', { name: 'Nerves of Steel' }).click();
  await expect(page.getByRole('dialog', { name: 'Nerves of Steel' })).toContainText('Pinned');
  await page.keyboard.press('Escape');
  await expect(skills.getByRole('button', { name: 'Nerves of Steel' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(ferocity).toBeFocused();
  await sheet.getByText('Show all primary skills').click();
  await expect(sheet.getByText(/Nerves of Steel/)).toBeVisible();
  await expect(sheet.locator('figure')).toHaveCount(5);
  await expect(sheet).toContainText('Forge Boss with spud-jacker and brute cleaver');
  const second = sheet.getByRole('button', { name: /Enlarge illustrated variant 2/ });
  await second.click();
  const photo = page.getByTestId('necromunda-photo-dialog');
  await expect(photo).toHaveAccessibleName('Forge Boss with heavy flamer');
  await page.keyboard.press('ArrowRight');
  await expect(photo).toHaveAccessibleName('Forge Boss with brute cleaver');
  await page.keyboard.press('Escape');
  await expect(second).toBeFocused();
  await expect(sheet).toBeVisible();
  await sheet.getByText(/2023 equipment options/).click();
  await expect(sheet).toContainText('Stub Gun');
  await sheet.getByRole('button', { name: /Unborn.*0–1/ }).click();
  await expect(sheet).toContainText('100 cr');
  await expect(sheet).toContainText('Unborn · 2026 equipment options');
  await expect(sheet.getByText('Combat', { exact: true })).toBeVisible();
  await expect(sheet.getByText('Muscle', { exact: true })).toBeVisible();
  await expect(sheet.getByText('Brawn', { exact: true })).toBeVisible();
  expect(await sheet.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(search).toHaveValue('Forge Boss');
  await page.getByRole('button', { name: 'View Forge Boss details' }).click();
  await expect(sheet).toBeVisible();
  await page.goBack();
  await expect(sheet).toBeHidden();
  await expect(search).toHaveValue('Forge Boss');
});

legacyTest('Forge Tyrant portrait links to variant leaders and direct profiles keep their edition', async ({
  page
}) => {
  await page.goto('/necromunda/reference?edition=2023');
  await page.getByRole('button', { name: 'View Forge Tyrant details' }).click();
  const sheet = page.getByTestId('fighter-reference');
  await expect(sheet).toContainText('Brawn · Ferocity · Leadership');
  await expect(sheet).toContainText('Forge Tyrant with renderizer');
  await expect(sheet).toContainText('Furnace Brutes · Forge Tyrant unavailable');
  await expect(sheet.getByRole('button', { name: /Unborn Doc/ })).toBeVisible();
  await sheet.getByRole('button', { name: /Forge Despot/ }).click();
  await expect(sheet).toContainText('Fists of Steel');
  await page.reload();
  await expect(sheet).toContainText('Master of the Forge');
  await expect(sheet).toContainText('Forge Despot in spiked furnace plate');
  await page.goto('/necromunda/reference?guide=goliath');
  await page.getByRole('combobox', { name: 'Gang list' }).selectOption('Unborn');
  await page.getByRole('button', { name: 'Forge Boss', exact: true }).click();
  await expect(sheet).toContainText('Unborn · 2026 equipment options');
  await expect(sheet.locator('figure')).toHaveCount(5);
  await sheet.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Gang list' })).toHaveValue('Unborn');
});

legacyTest('starter profiles show specialist alternatives and included kit without guessing primary sets', async ({
  page
}) => {
  await page.goto('/necromunda/reference?fighter=Sister&house=House+Escher');
  const sheet = page.getByTestId('fighter-reference');
  await expect(sheet).toContainText('Not listed in the 2023 starter catalogue');
  await sheet.getByRole('button', { name: /View Sister \(Specialist\)/ }).click();
  await expect(sheet.getByRole('heading', { name: 'Sister (Specialist)' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(/\/necromunda\/reference$/);
  await page.getByRole('button', { name: 'Arbelesta Raen Catallus', exact: true }).click();
  await expect(sheet).toContainText('Needle long rifle');
  await expect(sheet.locator('[data-munda-glyph="fighter"]').first()).toBeVisible();
  await expect(sheet.locator('[data-weapon-glyph]').first()).toBeVisible();
  await expect(sheet.locator('[data-munda-glyph="skill"]').first()).toBeVisible();
  await expect(sheet).toContainText('Precision Shot');
  await expect(sheet).toContainText('Unique Partnership');
  await expect(sheet).not.toContainText('Choose one free skill');
});
