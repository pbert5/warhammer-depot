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
