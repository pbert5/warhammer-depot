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
  const directory = page.getByRole('region', { name: 'More N26 gang guides' });
  const links = directory.getByRole('link');
  await expect(links).toHaveCount(16);
  const targets = await links.evaluateAll((anchors) => anchors.map((a) => a.getAttribute('href')!));
  for (const target of targets) {
    await page.goto(target);
    await expect(fighters(page).first(), target).toBeVisible();
    const sections = page.getByRole('group', { name: 'Journal sections' });
    await expect(sections.getByRole('button'), target).toHaveCount(6);
    await sections.getByRole('button', { name: 'Gang rules' }).click();
    await expect(page.getByText(target.includes('spyre-hunters') ? 'Spyrer composition and territory' : 'Founding a gang', { exact: true })).toBeVisible();
    await sections.getByRole('button', { name: 'Armoury' }).click();
    await expect(page.getByRole('heading', { name: target.includes('venators') ? /Gang Legacies/ : /· Armoury/ }).first()).toBeVisible();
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
