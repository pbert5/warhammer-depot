import { test, expect, type Page } from './fixtures';
import type { Locator } from '@playwright/test';
import { createRoster, resetClientState } from './utils';

async function noHorizontalOverflow(page: Page) {
  expect(await page.evaluate(() =>
    [document.documentElement, document.querySelector('#app-content')]
      .filter(el => el && el.scrollWidth > el.clientWidth + 1)
      .map(el => el?.id || 'document')
  )).toEqual([]);
}

async function switchToQuick(page: Page) {
  const quick = page.getByRole('button', { name: 'Quick nav', exact: true }).first();
  await expect(quick).toBeVisible();
  if (await quick.getAttribute('aria-pressed') !== 'true') await quick.click();
  await expect(quick).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-unit-view]').first()).toHaveAttribute('data-unit-view', 'quick');
  const settings = page.getByRole('button', { name: 'Quick view settings' }).first();
  await expect(settings).toBeVisible();
  await expect(page.getByRole('group', { name: 'Card layout' }).getByRole('button', { name: /settings/i })).toHaveCount(0);
  const separation = await settings.evaluate((button) => {
    const group = button.parentElement?.querySelector('[role="group"]');
    if (!group) return false;
    const left = button.getBoundingClientRect();
    const right = group.getBoundingClientRect();
    return left.right < right.left && right.left - left.right < 24 && left.bottom > right.top;
  });
  expect(separation).toBe(true);
  return { quick, settings };
}

async function exerciseQuickSettings(page: Page, settings: Locator) {
  await settings.click();
  const dialog = page.getByRole('dialog', { name: /settings$/i });
  await expect(dialog).toBeVisible();
  const auto = dialog.getByRole('button', { name: 'Auto', exact: true });
  if (await auto.count()) await auto.click();
  const thumbnails = dialog.getByRole('checkbox', { name: 'Show thumbnails' });
  if (await thumbnails.count()) await thumbnails.uncheck();
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect(settings).toBeFocused();
}

test('Quick View is available across Home, libraries, and Rules at phone widths', async ({ page }) => {
  await resetClientState(page);
  await page.setViewportSize({ width: 360, height: 844 });

  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  await page.getByLabel('Name', { exact: true }).fill(`Quick collection ${Date.now()}`);
  await page.getByLabel('Faction').selectOption('orks');
  await page.getByTestId('create-collection-submit').click();
  await expect(page).toHaveURL(/\/collections\/[0-9a-f-]{36}$/i);
  const collectionUrl = page.url();
  await page.getByTestId('add-collection-units-button').click();
  await page.getByTestId('datasheet-search').fill('Boyz');
  await page.getByTestId('inventory-card-boyz').getByRole('button', { name: 'Add Boyz', exact: true }).click();
  await page.getByTestId('inventory-editor').getByTestId('inventory-save').click();
  await expect(page).toHaveURL(collectionUrl);

  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await page.getByTestId('add-units-button').click();
  await page.getByTestId('datasheet-search').fill('Boyz');
  const picker = page.getByTestId('datasheet-card-boyz');
  await expect(page.getByTestId("datasheet-results").locator(":scope > section")).toHaveCount(0);
  const [size] = await picker.getByRole('combobox').selectOption({ index: 1 });
  await switchToQuick(page);
  await page.getByTestId('datasheet-results').locator('.quick-entry > button').filter({ hasText: /^Boyz/ }).first().click();
  await expect(picker.getByRole('combobox')).toHaveValue(size);
  await page.getByTestId('add-datasheet-boyz').click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(roster.rosterEditUrl);
  await expect(page.locator('.unit-group .quick-unit').first()).toBeVisible();
  await page.goto('/');
  const homeControls = await switchToQuick(page);
  await expect(page.getByTestId('rosters-section')).toBeVisible();
  await expect(page.getByTestId('collections-section')).toBeVisible();
  await exerciseQuickSettings(page, homeControls.settings);
  await page.getByRole('button', { name: 'List view', exact: true }).click();
  await expect(page.locator('[data-unit-view]').first()).toHaveAttribute('data-unit-view', 'list');
  await expect(page.getByTestId('rosters-section')).toBeVisible();
  await noHorizontalOverflow(page);
  const listSettings = page.getByRole('button', { name: 'List settings', exact: true });
  await expect(listSettings).toBeVisible();
  await listSettings.click();
  await expect(page.getByRole('dialog', { name: 'List settings' })).toBeVisible();
  await page.getByRole('dialog', { name: 'List settings' }).getByRole('button', { name: 'Done' }).click();

  await page.goto('/armies');
  await expect(page.getByRole('button', { name: 'List view' })).toHaveAttribute('aria-pressed', 'true');
  await noHorizontalOverflow(page);
  await page.goto('/collections');
  await switchToQuick(page);
  await expect(page.getByTestId('collections-grid')).toBeVisible();
  await noHorizontalOverflow(page);
  await page.goto(collectionUrl);
  await switchToQuick(page);
  const inventory = page.getByTestId('collection-inventory');
  await inventory.locator('.quick-entry > button').first().click();
  await expect(inventory.getByTestId('inventory-lot').first()).toBeVisible();
  await noHorizontalOverflow(page);

  await page.goto('/rosters');
  await switchToQuick(page);
  await expect(page.getByTestId('rosters-grid')).toBeVisible();
  await noHorizontalOverflow(page);
  await page.goto(roster.rosterBaseUrl);
  await switchToQuick(page);
  await expect(page.getByRole('group', { name: 'Quick nav units' })).toBeVisible();
  await noHorizontalOverflow(page);

  await page.getByTestId('roster-tabs').getByRole('button', { name: 'Rules', exact: true }).click();
  const guide = page.getByTestId('roster-rules-tab');
  await guide.getByRole('button', { name: /^Movement/ }).click();
  await expect(guide.getByRole('heading', { name: 'Movement phase' })).toBeVisible();
  await guide.locator('[data-rule-term="movement-phase"]').click();
  await expect(page.getByTestId('roster-rule-definition')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('/factions');
  await switchToQuick(page);
  await expect(page.locator('a[href^="/faction/"]').first()).toBeVisible();
  await noHorizontalOverflow(page);
  await page.goto('/faction/orks');
  const catalogue = await switchToQuick(page);
  const results = page.getByTestId('datasheet-results');
  const points = results.getByTestId('datasheet-points-info').first();
  await expect(points).toBeVisible();
  await catalogue.settings.click();
  const options = page.getByRole('dialog', { name: 'Quick view settings' });
  await options.getByLabel('Show details').uncheck();
  await options.getByRole('button', { name: '3 per row' }).click();
  await options.getByRole('button', { name: 'Done' }).click();
  await page.reload();
  await expect(results.getByTestId('unit-catalogue-card').first()).toBeVisible();
  await expect(points).toBeHidden();
  await catalogue.settings.click();
  await expect(options.getByRole('button', { name: '3 per row' })).toHaveAttribute('aria-pressed', 'true');
  await options.getByRole('button', { name: 'Reset this view' }).click();
  await options.getByRole('button', { name: 'Done' }).click();
  await expect(points).toBeVisible();
  await page.getByTestId('datasheet-search').fill('Boyz');
  await expect(page.getByText('Boyz', { exact: true }).first()).toBeVisible();
  await noHorizontalOverflow(page);
  await page.getByRole('button', { name: 'Grid view' }).click();
  await expect(page.getByTestId('datasheet-search')).toHaveValue('Boyz');
  await switchToQuick(page);
  await page.goto('/faction/orks/symbols');
  await switchToQuick(page);
  await page.locator('.symbol-results summary').first().click();
  await expect(page.locator('.symbol-results details[open]').first()).toBeVisible();
  await noHorizontalOverflow(page);
  await page.goto('/faction/orks/detachments');
  await switchToQuick(page);
  await expect(page.getByTestId('faction-detachments')).toBeVisible();
  await noHorizontalOverflow(page);

  await page.getByTestId('detachment-card').first().click();
  const ability = page.getByTestId('detachment-abilities').locator('.quick-unit').first();
  await ability.click();
  await page.getByRole('button', { name: 'Back to rules' }).click();
  await expect(ability).toBeFocused();
  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(page.locator('[data-unit-view]').first()).toHaveAttribute('data-unit-view', 'quick');
    await noHorizontalOverflow(page);
  }
});

test('stretch groups repeat under an outlier and respond to the magnifier limit', async ({ page }) => {
  await resetClientState(page);
  await page.goto('/factions');
  const { settings } = await switchToQuick(page);
  await settings.click();
  const dialog = page.getByRole('dialog', { name: 'Quick view settings' });
  await dialog.getByRole('button', { name: '3 per row' }).click();
  const slider = dialog.getByRole('slider', { name: 'Stretch limit' });
  await expect(slider).toHaveValue('150');
  await dialog.getByRole('button', { name: 'Done' }).click();
  const cards = page.locator('.faction-tiles').first().locator(':scope > [data-fill-tile]');
  await expect(cards.nth(4)).toBeVisible();
  await cards.evaluateAll(nodes => {
    [120, 400, 150, 120, 140].forEach((height, index) => {
      (nodes[index] as HTMLElement).style.minHeight = height + 'px';
    });
  });
  const sizes = () => cards.evaluateAll(nodes => nodes.slice(0, 5).map(n => Math.round(n.getBoundingClientRect().height)));
  await expect.poll(sizes).toEqual([150, 400, 150, 140, 140]);
  const positions = await cards.evaluateAll(nodes => nodes.slice(0, 5).map(n => n.getBoundingClientRect().top));
  expect(positions[3]).toBe(positions[4]);
  expect(positions[3] - positions[0]).toBeLessThan(180);

  await settings.click();
  await slider.press('Home');
  await expect(slider).toHaveValue('100');
  await dialog.getByRole('button', { name: 'Done' }).click();
  await expect.poll(sizes).toEqual([120, 400, 150, 120, 140]);
  await noHorizontalOverflow(page);
});
