import type { Locator } from '@playwright/test';
import { test, expect, type Page } from './fixtures';

const palette: Record<string, readonly [light: string, dark: string]> = {
  gold: ['rgb(153, 96, 0)', 'rgb(255, 208, 85)'],
  red: ['rgb(189, 39, 67)', 'rgb(255, 120, 135)'],
  orange: ['rgb(181, 71, 8)', 'rgb(255, 164, 94)'],
  blue: ['rgb(35, 90, 195)', 'rgb(129, 184, 255)'],
  green: ['rgb(57, 115, 25)', 'rgb(156, 216, 93)'],
  teal: ['rgb(0, 117, 112)', 'rgb(81, 223, 204)'],
  violet: ['rgb(121, 65, 186)', 'rgb(196, 160, 255)'],
  bone: ['rgb(134, 97, 62)', 'rgb(235, 214, 173)'],
  steel: ['rgb(66, 84, 108)', 'rgb(177, 191, 210)']
};

const button = (scope: Page | Locator, name: string) =>
  scope.getByRole('button', { name, exact: true });
const kind = (name: string) => `[data-munda-glyph="${name}"]`;
const weapon = '[data-weapon-glyph]';
const colorSwitch = (page: Page) => page.getByRole('switch', { name: 'Color symbols' });

function paintedGlyph(entry: Locator, selector: string) {
  return entry
    .locator(`:is(${selector})[data-symbol-color], :is(${selector}) [data-symbol-color]`)
    .first();
}

async function expectPalette(glyph: Locator, theme: 'light' | 'dark' = 'light') {
  await expect(glyph).toBeVisible();
  const key = (await glyph.getAttribute('data-symbol-color')) ?? '';
  expect(palette[key], `missing palette entry for ${key}`).toBeDefined();
  const color = palette[key][theme === 'light' ? 0 : 1];
  await expect(glyph).toHaveCSS('color', color);
  return color;
}

async function expectFits(page: Page) {
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true);
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
});

test('Necromunda reference icons follow the color setting and keep their labels', async ({ page }) => {
  await page.goto('/necromunda/reference?edition=2023');
  const gangs = page.getByRole('group', { name: 'Gang', exact: true });
  const orlock = button(gangs, 'Orlock');
  const orlockGlyph = paintedGlyph(orlock, kind('gang'));
  await expect(orlockGlyph).toBeVisible();
  const original = await orlockGlyph.evaluate((element) => getComputedStyle(element).color);

  await page.goto('/settings');
  await expect(colorSwitch(page)).not.toBeChecked();
  await colorSwitch(page).click();
  await expect(colorSwitch(page)).toBeChecked();
  await page.route('**/api/gangs', (route) => route.fulfill({ json: [] }));
  await page.goto('/necromunda');
  const house = page.getByRole('link', { name: 'House Orlock', exact: true });
  await expect(house).toContainText('House Orlock');
  await expectPalette(paintedGlyph(house, kind('gang')), 'dark');
  await expectFits(page);
  await page.getByRole('link', { name: 'Browse reference', exact: true }).click();
  await page.getByLabel('Reference edition').selectOption('2023');
  await expect(orlock).toHaveText('Orlock');
  const light = await expectPalette(orlockGlyph);
  expect(light).not.toBe(original);
  await page.reload();
  await expect(orlockGlyph).toHaveCSS('color', light);
  await page.emulateMedia({ colorScheme: 'dark' });
  const dark = await expectPalette(orlockGlyph, 'dark');
  await page.emulateMedia({ forcedColors: 'active' });
  await expect(orlockGlyph).toBeVisible();
  await expect(orlockGlyph).not.toHaveCSS('color', dark);
  const mask = paintedGlyph(button(gangs, 'Hired Guns'), kind('gang'));
  await expect(mask).toBeVisible();
  await expect(mask).toHaveCSS('background-color', await mask.evaluate(el => getComputedStyle(el).color));
  await expect(orlock).toHaveText('Orlock');
  await page.emulateMedia({ colorScheme: 'light', forcedColors: 'none' });

  const hired = button(gangs, 'Hired Guns');
  await expectPalette(paintedGlyph(hired, kind('gang')));
  await hired.click();
  await expectPalette(paintedGlyph(button(page, 'Arbelesta Raen Catallus'), kind('fighter')));
  await expectPalette(paintedGlyph(button(page, 'Infiltrate'), kind('skill')));
  await expectFits(page);

  await button(gangs, 'All').click();
  const tabs = page.getByRole('navigation', { name: 'Reference sections' });
  await button(tabs, 'Trading Post').click();
  for (const name of ['Lasgun', 'Fighting Knife']) {
    const entry = button(page, name);
    await expect(entry).toHaveText(name);
    await expectPalette(paintedGlyph(entry, weapon));
  }
  await expectPalette(paintedGlyph(button(page, 'Mesh Armour'), kind('equipment')));
  const melee = button(page, 'Melee profile').first();
  await melee.click();
  await expect(page.getByRole('dialog')).toContainText('engagement range');
  await page.keyboard.press('Escape');
  await expect(melee).toBeFocused();
  await expectFits(page);

  await button(tabs, 'Vehicles').click();
  await expectPalette(paintedGlyph(button(page, 'Orlock Outrider Quad'), kind('vehicle')));
  await expectFits(page);

  await page.goto('/settings');
  await expect(colorSwitch(page)).toBeChecked();
  await colorSwitch(page).click();
  await expect(colorSwitch(page)).not.toBeChecked();
  await page.goto('/necromunda/reference?edition=2023');
  await expect(orlockGlyph).toHaveCSS('color', original);
});

test('Gorkamunda shows colored fighter, armoury and chassis icons beside their names', async ({ page }) => {
  await page.goto('/settings');
  await expect(colorSwitch(page)).not.toBeChecked();
  await colorSwitch(page).click();
  await expect(colorSwitch(page)).toBeChecked();
  await page.goto('/necromunda/reference?section=gorkamunda');

  const fighter = button(page, 'View profile for Dakkaboss');
  await expect(fighter).toContainText('Dakkaboss');
  await expectPalette(paintedGlyph(fighter, kind('fighter')));
  await expectFits(page);

  const tabs = page.getByRole('group', { name: 'Gorkamunda reference' });
  await button(tabs, 'Equipment').click();
  await page.getByLabel('Search Equipment').fill('Shokk Attackgun');
  const gun = button(page, 'Shokk Attackgun');
  await expect(gun).toHaveText('Shokk Attackgun');
  await expectPalette(paintedGlyph(gun, weapon));
  await expectFits(page);

  await button(tabs, 'Vehicles').click();
  const chassis = button(page, 'Choose Medium chassis');
  await expect(chassis).toContainText('Medium chassis');
  await expectPalette(paintedGlyph(chassis, kind('vehicle')));
  await expectFits(page);
});
