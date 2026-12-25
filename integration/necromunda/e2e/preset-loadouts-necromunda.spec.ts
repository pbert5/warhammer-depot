import { expect, test, type Page } from './fixtures';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function recruit(page: Page, house = 'House Orlock') {
  await page.goto('/necromunda');
  await button(page, 'New gang').click();
  await page.getByLabel('Gang name').fill('Loadout test ' + Date.now());
  await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption(house);
  await button(page, 'Create gang').click();
  await button(page, 'Add fighter').click();
}

test('compare loadouts, choose a style from the collection and save editable gear', async ({
  page
}) => {
  await page.route('**/api/necromunda/collection', (route) =>
    route.fulfill({
      json: {
        revision: 1,
        items: [
          {
            id: 'captain',
            name: 'Orlock Road Captain',
            kind: 'Fighter',
            house: 'House Orlock',
            quantity: 1,
            state: 'Built',
            notes: ''
          }
        ]
      }
    })
  );
  await recruit(page);
  const toggle = page.getByRole('checkbox', { name: 'Include loadouts' });
  const style = page.getByLabel('Loadout for Orlock Road Captain');
  const captain = page
    .locator('article')
    .filter({ has: button(page, 'Choose Orlock Road Captain') });
  await expect(toggle).toBeChecked();
  await expect(captain.getByText('135 cr', { exact: true })).toBeVisible();
  await captain.locator('summary').filter({ hasText: 'Autogun' }).click();
  await expect(captain.getByTestId('equipment-card')).toBeVisible();
  await expect(captain.getByTestId('weapon-profile').first()).toBeVisible();
  await style.selectOption({ label: 'Close combat · 25 cr' });
  await expect(captain.locator('summary')).toHaveText([/Stub gun/, /Chainsword/]);
  const picker = page.getByTestId('fighter-preset-picker');
  expect(
    await picker.locator('article, article > div > div, summary, dl').evaluateAll((elements) =>
      elements.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.tagName)
    )
  ).toEqual([]);
  await captain.getByText('140 cr', { exact: true }).click();
  await expect(page.getByTestId('necromunda-context')).toContainText('115 cr base + 25 cr');
  await page.keyboard.press('Escape');
  await toggle.press('Space');
  await expect(style).toHaveCount(0);
  await expect(captain.getByTestId('equipment-card')).toHaveCount(0);
  await expect(captain.getByText('115 cr', { exact: true })).toBeVisible();
  await toggle.press('Space');
  await expect(captain.getByText('140 cr', { exact: true })).toBeVisible();
  await button(page, 'Orlock Road Captain · 1 available').click();
  await expect(page.getByLabel('Fighter name')).toBeFocused();
  await expect(page.getByLabel('Stub gun cost')).toHaveValue('5');
  await expect(page.getByLabel('Chainsword cost')).toHaveValue('20');
  await expect(page.getByLabel('Autogun cost')).toHaveCount(0);
  await page.getByLabel('Fighter name').fill('Rivet');
  await page.getByLabel('Chainsword cost').fill('18');
  await button(page, 'Change fighter preset').click();
  await button(page, 'Continue to presets').click();
  await expect(toggle).toHaveCount(0);
  await expect(page.getByText(/Your current equipment will be kept/)).toBeVisible();
  await button(page, 'Choose Orlock Road Captain').click();
  await expect(page.getByLabel('Chainsword cost')).toHaveValue('18');
  await page.route(
    '**/api/gangs/*',
    (route) => route.fulfill({ status: 503, json: { error: 'Save interrupted' } }),
    { times: 1 }
  );
  await button(page, 'Save fighter').click();
  await expect(page.getByText('Save interrupted')).toBeVisible();
  await expect(page.getByLabel('Chainsword cost')).toHaveValue('18');
  await button(page, 'Save fighter').click();
  await expect(button(page, 'Edit Rivet')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Roster cost', { exact: true }).locator('..')).toContainText(
    '138 cr'
  );
  await button(page, 'Edit Rivet').click();
  await expect(page.getByLabel('Chainsword cost')).toHaveValue('18');
  await expect(page.getByLabel('Stub gun cost')).toHaveValue('5');
});

test('switch from the default loadout to included kit only and cancel', async ({ page }) => {
  await recruit(page);
  await button(page, 'Choose Orlock Road Captain').click();
  await expect(page.getByLabel('Autogun cost')).toHaveValue('20');
  await button(page, 'Change fighter preset').click();
  await button(page, 'Continue to presets').click();
  await page.getByRole('checkbox', { name: 'Include loadouts' }).uncheck();
  await button(page, 'Choose Orlock Wrecker').click();
  await expect(page.getByLabel('Autogun cost')).toHaveCount(0);
  await expect(page.getByLabel('Jump booster cost')).toHaveValue('0');
  await expect(button(page, 'Remove Nerves of Steel')).toBeVisible();
  await expect(button(page, 'Fighter cost 65 cr')).toBeVisible();
  await button(page, 'Cancel').click();
  await button(page, 'Add fighter').click();
  await expect(page.getByRole('checkbox', { name: 'Include loadouts' })).toBeChecked();
});

test('change a Forge Boss build without changing another fighter or the classic list', async ({ page }) => {
  await recruit(page, 'House Goliath');
  const style = page.getByLabel('Loadout for Goliath Forge Boss');
  const boss = page.locator('article').filter({ has: button(page, 'Choose Goliath Forge Boss') });
  await expect(boss.locator('summary')).toHaveText([/Stub gun/, /Forge hammer/]);
  await style.selectOption({ label: 'Heavy support · 95 cr' });
  await expect(boss.locator('summary')).toHaveText(/Heavy flamer/);
  await expect(page.getByLabel('Loadout for Goliath Bruiser')).toHaveValue('0');
  await expect(page.getByLabel('Loadout for Sumpkroc')).toHaveCount(0);
  await page.getByLabel('Preset edition').selectOption('2023');
  await expect(style).toHaveCount(0);
  await expect(page.getByLabel('Loadout for Forge Boss')).toHaveValue('0');
  await page.getByLabel('Preset edition').selectOption('2026');
  await expect(boss.getByText('195 cr', { exact: true })).toBeVisible();
  await button(page, 'Choose Goliath Forge Boss').click();
  await expect(page.getByLabel('Heavy flamer cost')).toHaveValue('95');
  await expect(page.getByLabel('Forge hammer cost')).toHaveCount(0);
});
