import { test, expect, type Page } from './fixtures';
import { createRoster, openConfiguredCollectionUnits, resetClientState } from './utils';

const units = [
  { slug: 'trukk', name: 'Trukk' },
  { slug: 'boyz', name: 'Boyz' },
  { slug: 'beast-snagga-boyz', name: 'Beast Snagga Boyz' }
];

function pagerPosition(button: ReturnType<Page['getByRole']>) {
  return button.evaluate((element) => {
    const { x, y } = element.getBoundingClientRect();
    return [Math.round(x), Math.round(y)];
  });
}

async function createOrkRoster(page: Page) {
  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await page.getByTestId('add-units-button').click();
  const search = page.getByTestId('datasheet-search');
  await expect(search).toBeVisible({ timeout: 60000 });
  // Add in an order distinct from the default visible order.
  for (const { slug, name } of units) {
    await search.fill(name);
    await page.getByTestId(`add-datasheet-${slug}`).click();
  }
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(roster.rosterEditUrl);
  for (const { slug } of units) await expect(page.getByTestId(`roster-unit-card-${slug}`)).toBeVisible();
  return roster.rosterBaseUrl;
}

test.beforeEach(async ({ page }) => {
  await resetClientState(page);
});

test('steps through roster unit sheets in visible order and returns to the opening card', async ({ page }) => {
  const rosterUrl = await createOrkRoster(page);
  const listUrl = `${rosterUrl}?view=game#roster`;
  await page.goto(listUrl);

  const openSheet = page.getByRole('button', { name: 'Unit sheet for Beast Snagga Boyz' });
  await openSheet.press('Enter');
  const sheet = page.getByTestId('unit-sheet');
  const previous = sheet.getByRole('button', { name: 'Previous', exact: true });
  const next = sheet.getByRole('button', { name: 'Next', exact: true });
  const firstUrl = page.url();
  await expect(sheet).toHaveAccessibleName('Beast Snagga Boyz');
  await expect(sheet.getByRole('status').filter({ hasText: '1 of 3' })).toBeVisible();
  const nextPosition = await pagerPosition(next);
  await expect(previous).toBeDisabled();
  await previous.press('Enter');
  await expect(page).toHaveURL(firstUrl);

  await next.press('Enter');
  await expect(sheet).toHaveAccessibleName('Boyz');
  await expect.poll(() => pagerPosition(next)).toEqual(nextPosition);
  await expect(page).toHaveURL(/\?view=game&unit=[a-z0-9-]+#roster$/i);
  await expect(next).toBeFocused();

  await next.press('Enter');
  await expect(sheet).toHaveAccessibleName('Trukk');
  await expect(next).toBeDisabled();
  const lastUrl = page.url();
  await next.press('Enter');
  await expect(page).toHaveURL(lastUrl);
  expect(await next.evaluate((button) => {
    const bounds = button.getBoundingClientRect();
    return bounds.width >= 44 && bounds.height >= 44 && bounds.right <= innerWidth;
  })).toBe(true);

  await previous.click();
  await expect(sheet).toHaveAccessibleName('Boyz');
  await page.goBack();
  await expect(page).toHaveURL(listUrl);
  await expect(sheet).toBeHidden();
  await expect(openSheet).toBeFocused();

  // A direct link has no roster entry behind it. Close keeps the other URL state.
  await page.goto(lastUrl);
  await expect(sheet).toHaveAccessibleName('Trukk');
  await previous.click();
  await expect(sheet).toHaveAccessibleName('Boyz');
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(listUrl);
  await expect(sheet).toBeHidden();

  await openSheet.click();
  await sheet.getByRole('button', { name: 'All dead', exact: true }).click();
  await expect(sheet).toHaveAccessibleName('Beast Snagga Boyz');
  await expect(next).toBeDisabled();
  await previous.click();
  await expect(sheet).toHaveAccessibleName('Trukk');
});

test('honors organized Quick Nav order in the preview and full unit sheet', async ({ page }) => {
  const rosterUrl = await createOrkRoster(page);
  const quickUrl = `${rosterUrl}?view=quick`;
  await page.goto(quickUrl);
  const picker = page.getByRole('group', { name: 'Quick nav units' });
  await page.getByRole('button', { name: 'Organize', exact: true }).click();
  await picker.getByRole('button', { name: /^Trukk,/ }).click();
  await picker.getByRole('button', { name: 'Move before Beast Snagga Boyz' }).click();
  await picker.getByRole('button', { name: 'Finish organizing' }).click();
  const firstTile = picker.getByRole('button', { name: /^Trukk,/ });
  await expect(picker.getByRole('button').first()).toHaveAccessibleName(/^Trukk,/);
  await firstTile.click();

  const preview = page.getByRole('dialog', { name: /^(Trukk|Beast Snagga Boyz|Boyz)$/ });
  const previewNext = preview.getByRole('button', { name: 'Next', exact: true });
  await expect(preview).toHaveAccessibleName('Trukk');
  const previewPosition = await pagerPosition(previewNext);
  await expect(preview.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();
  await previewNext.click();
  await expect(preview).toHaveAccessibleName('Beast Snagga Boyz');
  await expect.poll(() => pagerPosition(previewNext)).toEqual(previewPosition);
  await previewNext.click();
  await expect(preview).toHaveAccessibleName('Boyz');
  await expect.poll(() => pagerPosition(previewNext)).toEqual(previewPosition);
  await expect(previewNext).toBeDisabled();
  await preview.getByRole('button', { name: 'Back to quick nav' }).click();
  await expect(page).toHaveURL(quickUrl);
  await expect(firstTile).toBeFocused();

  await firstTile.click();
  const previewUrl = page.url();
  const openSheet = preview.getByRole('button', { name: 'Unit sheet for Trukk' });
  await openSheet.click();
  const sheet = page.getByTestId('unit-sheet');
  await expect(sheet).toHaveAccessibleName('Trukk');
  await sheet.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(sheet).toHaveAccessibleName('Beast Snagga Boyz');
  await sheet.getByRole('button', { name: 'Close unit sheet' }).click();
  await expect(page).toHaveURL(previewUrl);
  await expect(openSheet).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL(quickUrl);
  await expect(firstTile).toBeFocused();

  await page.goto(previewUrl);
  await expect(preview).toHaveAccessibleName('Trukk');
  await previewNext.click();
  await expect(preview).toHaveAccessibleName('Beast Snagga Boyz');
  await preview.getByRole('button', { name: 'Back to quick nav' }).click();
  await expect(page).toHaveURL(quickUrl);
  await expect(preview).toBeHidden();
});

test('pages through configured unit details in the current collection', async ({ page }) => {
  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  const create = page.getByTestId('create-collection-sheet');
  await create.getByLabel('Name').fill('Unit summary navigation');
  await create.getByLabel('Faction').selectOption('orks');
  await create.getByRole('button', { name: 'Create' }).click();
  await expect(page.getByRole('heading', { name: 'Unit summary navigation' })).toBeVisible();
  const collectionUrl = page.url();

  await openConfiguredCollectionUnits(page);
  const search = page.getByTestId('datasheet-search');
  await search.fill('Trukk');
  await page.getByTestId('add-datasheet-trukk').click();
  await search.fill('Boyz');
  await page.getByTestId('add-datasheet-boyz').click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(collectionUrl);

  const cards = page.getByTestId('collection-unit-card');
  await expect(cards).toHaveCount(2);
  const first = cards.nth(0);
  const second = cards.nth(1);
  const toggle = 'collection-unit-toggle-details';
  await first.getByTestId(toggle).click();
  const pager = page.getByRole('navigation', { name: 'Collection unit navigation' });
  const next = pager.getByRole('button', { name: 'Next', exact: true });
  await expect(pager.getByRole('status')).toContainText('1 of 2');
  await expect(pager.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();
  await expect(next).toBeInViewport({ ratio: 1 });
  const nextPosition = await pagerPosition(next);
  await next.click();
  await expect(first.getByTestId(toggle)).toHaveAttribute('aria-expanded', 'false');
  await expect(second.getByTestId(toggle)).toHaveAttribute('aria-expanded', 'true');
  await expect(second.getByTestId(toggle)).toBeFocused();
  await expect(pager.getByRole('status')).toContainText('2 of 2');
  await expect(next).toBeDisabled();
  await expect.poll(() => pagerPosition(next)).toEqual(nextPosition);
  await pager.getByRole('button', { name: 'Previous', exact: true }).click();
  await expect(first.getByTestId(toggle)).toBeFocused();
  await expect(page).toHaveURL(collectionUrl);
});

test('pages through faction datasheets and restores the filtered card list', async ({ page }) => {
  await page.goto('/faction/orks');
  const search = page.getByTestId('datasheet-search');
  const cards = page.locator('main a[href^="/faction/orks/datasheet/"]');
  const first = cards.first();
  const second = cards.nth(1);
  const trukk = page.getByRole('link', { name: 'Trukk', exact: true });
  await expect(trukk).toBeVisible();
  await search.fill('Boyz');
  await expect(page).toHaveURL('/faction/orks?q=Boyz');
  await expect(trukk).toHaveCount(0);
  await expect(second).toBeVisible();
  const next = await second.getAttribute('href');
  await first.click();
  const pager = page.getByRole('navigation', { name: 'Datasheet navigation' });
  const nextButton = pager.getByRole('button', { name: 'Next', exact: true });
  await expect(pager.getByRole('status')).toContainText('1 of');
  await expect(pager.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();
  await expect(nextButton).toBeInViewport({ ratio: 1 });
  const nextPosition = await pagerPosition(nextButton);
  await nextButton.click();
  await expect(page).toHaveURL(next!);
  await expect(pager.getByRole('status')).toContainText('2 of');
  await expect.poll(() => pagerPosition(nextButton)).toEqual(nextPosition);
  await page.goBack();
  await expect(page).toHaveURL('/faction/orks?q=Boyz');
  await expect(search).toHaveValue('Boyz');
  await expect(first).toBeVisible();
});
