import { legacyTest } from './legacy-fixture';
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
  const picker = page.getByTestId('fighter-preset-picker');
  const inspect = button(page, 'View Orlock Road Captain details');
  const row = picker.getByRole('listitem').filter({ has: inspect });
  const captain = page.getByTestId('fighter-preset-detail');
  const rowLoadout = row.getByRole('group', { name: 'Loadout' });
  await expect(toggle).toBeChecked();
  await expect(row.getByText('135 cr', { exact: true })).toBeVisible();
  await expect(row.getByRole('button', { name: 'Movement, 5″' })).toBeVisible();
  await expect(row.getByRole('button', { name: 'Armour save, 5+' })).toBeVisible();
  await expect(row.getByRole('button', { name: '1 free choice' })).toBeVisible();
  await expect(rowLoadout.getByRole('button', { name: 'Autogun', exact: true })).toBeVisible();
  await inspect.click();
  await captain.locator('summary').filter({ hasText: 'Autogun' }).click();
  await expect(captain.getByTestId('equipment-card')).toBeVisible();
  await expect(captain.getByTestId('weapon-profile').first()).toBeVisible();
  await style.selectOption({ label: 'Close combat · 25 cr' });
  await expect(captain.locator('summary')).toHaveText([/Stub gun/, /Chainsword/]);
  expect(
    await captain.locator('article, article > div > div, summary, dl').evaluateAll((elements) =>
      elements.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.tagName)
    )
  ).toEqual([]);
  await captain.getByText('140 cr', { exact: true }).click();
  await expect(page.getByTestId('necromunda-context')).toContainText('115 cr base + 25 cr');
  await page.keyboard.press('Escape');
  await expect(captain).toBeVisible();
  await captain.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(inspect).toBeFocused();
  await expect(row.getByText('140 cr', { exact: true })).toBeVisible();
  await expect(rowLoadout.getByRole('button', { name: 'Chainsword', exact: true })).toBeVisible();
  await expect(rowLoadout.getByRole('button', { name: 'Autogun', exact: true })).toHaveCount(0);
  await toggle.press('Space');
  await expect(row.getByText('115 cr', { exact: true })).toBeVisible();
  await expect(rowLoadout).toHaveCount(0);
  await expect(row.getByRole('group', { name: 'Kit' })).toContainText('None included');
  await inspect.click();
  await expect(style).toHaveCount(0);
  await expect(captain.getByTestId('equipment-card')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await toggle.press('Space');
  await expect(row.getByText('140 cr', { exact: true })).toBeVisible();
  await picker.getByText('From your collection', { exact: true }).click();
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

legacyTest('change a Forge Boss build without changing another fighter or the classic list', async ({ page }) => {
  await recruit(page, 'House Goliath');
  const style = page.getByLabel('Loadout for Goliath Forge Boss');
  const boss = page.getByTestId('fighter-preset-detail');
  const inspect = button(page, 'View Goliath Forge Boss details');
  const row = page.getByRole('listitem').filter({ has: inspect });
  await inspect.click();
  await expect(boss.locator('summary')).toHaveText([/Stub gun/, /Forge hammer/]);
  await style.selectOption({ label: 'Heavy support · 95 cr' });
  await expect(boss.locator('summary')).toHaveText(/Heavy flamer/);
  await page.keyboard.press('Escape');
  await button(page, 'View Goliath Bruiser details').click();
  await expect(page.getByLabel('Loadout for Goliath Bruiser')).toHaveValue('0');
  await page.keyboard.press('Escape');
  await button(page, 'View Sumpkroc details').click();
  await expect(page.getByLabel('Loadout for Sumpkroc')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.getByLabel('Preset edition').selectOption('2023');
  await expect(inspect).toHaveCount(0);
  await button(page, 'View Forge Boss details').click();
  await expect(page.getByLabel('Loadout for Forge Boss')).toHaveValue('0');
  await page.keyboard.press('Escape');
  await page.getByLabel('Preset edition').selectOption('2026');
  await expect(row.getByText('195 cr', { exact: true })).toBeVisible();
  await button(page, 'Choose Goliath Forge Boss').click();
  await expect(page.getByLabel('Heavy flamer cost')).toHaveValue('95');
  await expect(page.getByLabel('Forge hammer cost')).toHaveCount(0);
});

test('shows compact searchable fighter rows and keeps a custom fighter available', async ({ page }) => {
  await recruit(page, 'House Goliath');
  const picker = page.getByTestId('fighter-preset-picker');
  const rows = picker.getByRole('list', { name: 'Fighter presets' }).getByRole('listitem');
  expect(await rows.count()).toBeGreaterThanOrEqual(6);
  await expect(rows.nth(2)).toBeInViewport({ ratio: 1 });
  await expect(picker.getByTestId('equipment-card')).toHaveCount(0);
  expect(
    await picker.locator('ul, li').evaluateAll((elements) =>
      elements.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.textContent)
    )
  ).toEqual([]);

  const search = picker.getByRole('searchbox', { name: 'Search fighters' });
  await search.fill('  sUmPkRoC ');
  await expect(rows).toHaveCount(1);
  const inspect = button(page, 'View Sumpkroc details');
  await expect(rows.first().getByRole('button', { name: 'Movement, 4″' })).toBeVisible();
  const jaws = rows.first()
    .getByRole('group', { name: 'Kit' })
    .getByRole('button', { name: 'Ferocious jaws', exact: true });
  await jaws.click();
  await expect(page.getByTestId('necromunda-context')).toContainText('Included');
  await page.keyboard.press('Escape');
  await expect(jaws).toBeFocused();
  await inspect.press('Enter');
  const detail = page.getByTestId('fighter-preset-detail');
  await expect(detail.getByRole('heading', { name: 'Sumpkroc', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(inspect).toBeFocused();
  await expect(search).toHaveValue('  sUmPkRoC ');

  await search.fill('no matching fighter');
  await expect(picker.getByRole('status')).toHaveText('No fighters match your search.');
  await button(page, 'Add custom').click();
  await expect(page.getByLabel('Fighter name')).toBeFocused();
  await expect(page.getByLabel('Custom fighter type')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Add fighter')).toBeFocused();
});
