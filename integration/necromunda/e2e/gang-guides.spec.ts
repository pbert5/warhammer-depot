import { expect, test, type Page } from '@playwright/test';

const path = '/necromunda/reference';
const fighters = (page: Page) => page.getByTestId('guide-fighters').locator('article');
async function checkWidth(page: Page) {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('html, main, dialog[open]')]
        .filter((el) => el.scrollWidth > el.clientWidth + 1)
        .map((el) => el.tagName)
    )
  ).toEqual([]);
}

test('all sixteen additional guides open from the N26 directory', async ({ page }) => {
  test.setTimeout(90000);
  await page.goto(path);
  const directory = page.getByRole('region', { name: 'N26 gang guides' });
  const links = directory.locator('a:not([href$="guide=goliath"])');
  await expect(links).toHaveCount(16);
  const targets = await links.evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href')!));
  for (const target of targets) {
    await page.goto(target);
    await expect(fighters(page).first(), target).toBeVisible();
    const sections = page.getByRole('group', { name: 'Journal sections' });
    await expect(sections.getByRole('button'), target).toHaveCount(6);
    await sections.getByRole('button', { name: 'Gang rules' }).click();
    await expect(
      page.getByText(
        target.includes('spyre-hunters') ? 'Spyrer composition and territory' : 'Founding a gang',
        { exact: true }
      )
    ).toBeVisible();
    await sections.getByRole('button', { name: 'Armoury' }).click();
    await expect(
      page
        .getByRole('heading', { name: target.includes('venators') ? /Gang Legacies/ : /· Armoury/ })
        .first()
    ).toBeVisible();
    await checkWidth(page);
  }
});

test('Nomad search, profile deep link and recruitment prices on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(path);
  await page.getByLabel('Find a gang guide').fill('Stormcaller');
  await page
    .getByRole('link', { name: /Ash Waste Nomads/ })
    .first()
    .click();
  await expect(fighters(page)).toHaveCount(10);
  await page.getByLabel('Search Ash Waste Nomads').fill('Stormcaller');
  const caller = fighters(page).filter({ hasText: 'Ash Waste Nomad Stormcaller' }).first();
  await caller.getByRole('button', { name: 'Compare lists & equipment' }).click();
  const sheet = page.getByTestId('guide-profile');
  await expect(sheet).toBeVisible();
  await page.reload();
  await expect(sheet).toContainText('Dustback Helamite');
  await sheet.getByText(/Recruitment prices/).click();
  await expect(sheet.getByText(/Stormcaller staff\*/)).toBeVisible();
  await checkWidth(page);
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await checkWidth(page);
});

test('Grinder profiles and Escher variant switch at narrow width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 840 });
  await page.goto(path + '?guide=corpse-grinder-cults');
  await expect(fighters(page)).toHaveCount(5);
  await expect(fighters(page).first()).toContainText('Butcher');
  await checkWidth(page);
  await page.goto(path + '?guide=house-escher');
  const list = page.getByLabel('Gang list', { exact: true });
  await list.selectOption('Wyld Hunts');
  await expect(fighters(page)).toHaveCount(10);
  await expect(page.getByTestId('guide-fighters')).toContainText('Escher Wyld Leader');
  await list.selectOption('Chymist Cults');
  await expect(page.getByTestId('guide-fighters')).not.toContainText('Escher Wyld Leader');
  await expect(page.getByTestId('guide-fighters')).toContainText('Escher Chem Mother');
  await checkWidth(page);
});

test('the first panel opens any guide without starting a gang', async ({ page }) => {
  const writes: string[] = [];
  await page.route('**/api/gangs', (route) => {
    if (route.request().method() !== 'GET') writes.push(route.request().method());
    return route.fulfill({ json: [] });
  });
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto('/necromunda');
  const directory = page.getByRole('region', { name: 'N26 gang guides' });
  const links = directory.getByRole('link');
  await expect(links).toHaveCount(17);
  const routes = await links.evaluateAll((items) => items.map((item) => item.getAttribute('href')));
  expect(new Set(routes).size).toBe(17);
  await expect(directory.getByRole('button', { name: /^Start a gang with/ })).toHaveCount(17);
  await checkWidth(page);
  const search = directory.getByLabel('Find a gang guide');
  await search.fill('Unborn');
  await expect(links).toHaveCount(1);
  await expect(links).toHaveAttribute('href', path + '?guide=goliath');
  await search.fill('Corpse Grinder');
  await links.first().press('Enter');
  await expect(page).toHaveURL(/guide=corpse-grinder-cults/);
  await expect(fighters(page)).toHaveCount(5);
  await page.getByRole('combobox', { name: 'Switch guide' }).selectOption('ash-waste-nomads');
  await expect(fighters(page)).toHaveCount(10);
  await page.getByRole('combobox', { name: 'Switch guide' }).selectOption('goliath');
  await expect(page.getByLabel('Search House Goliath', { exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Necromunda reference', exact: true }).click();
  await expect(links).toHaveCount(17);
  await checkWidth(page);
  expect(writes).toEqual([]);
});

test('the guide picker stays available with a saved gang', async ({ page }) => {
  await page.route('**/api/gangs', (route) =>
    route.fulfill({
      json: [
        {
          id: 'test',
          house: 'House Escher',
          name: 'Test gang',
          fighters: [],
          vehicles: [],
          stash: []
        }
      ]
    })
  );
  await page.goto('/necromunda');
  await expect(page.getByRole('heading', { name: 'Test gang' })).toBeVisible();
  const picker = page.getByRole('combobox', { name: 'Browse a house or gang' });
  await expect(picker.locator('option:not([disabled])')).toHaveCount(17);
  await picker.selectOption('house-escher');
  await expect(fighters(page)).toHaveCount(19);
  await page.goBack();
  await expect(picker).toBeVisible();
});
