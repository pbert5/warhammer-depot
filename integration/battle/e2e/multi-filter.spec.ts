import { expect, test } from '@playwright/test';

test('combines battlefield roles and restores the filtered list after reload', async ({ page }) => {
  await page.goto('/faction/orks');
  const characters = page.getByTestId('datasheet-role-character');
  const battleline = page.getByTestId('datasheet-role-battleline');
  const results = page.getByTestId('datasheet-results');
  const ids = () => results.locator(':scope > [id]').evaluateAll(cards => cards.map(card => card.id).sort());
  await characters.click();
  const characterIds = await ids();
  expect(characterIds.length).toBeGreaterThan(0);
  await battleline.click();
  const combined = await ids();
  expect(combined.length).toBeGreaterThan(characterIds.length);
  expect(combined).toEqual(expect.arrayContaining(characterIds));
  await page.reload();
  await expect(characters).toBeVisible();
  expect(await ids()).toEqual(combined);
  await characters.click();
  const battlelineIds = await ids();
  expect(battlelineIds.length).toBeGreaterThan(0);
  expect([...new Set([...characterIds, ...battlelineIds])].sort()).toEqual(combined);
  await page.getByTestId('datasheet-role-all').click();
  expect((await ids()).length).toBeGreaterThan(combined.length);
});

test('combines supplements, retaining shared core datasheets once', async ({ page }) => {
  await page.goto('/faction/space-marines');
  const options = page.getByTestId('supplement-tabs');
  const chapters = options.locator('button').filter({ hasNotText: /^(All|None)/ });
  const results = page.getByTestId('datasheet-results');
  const ids = () => results.locator(':scope > [id]').evaluateAll(cards => cards.map(card => card.id));
  await chapters.nth(0).click();
  const first = await ids();
  await chapters.nth(1).click();
  const both = await ids();
  await chapters.nth(0).click();
  const second = await ids();
  expect(first.length).toBeGreaterThan(0);
  expect(second.length).toBeGreaterThan(0);
  expect(both.length).toBeGreaterThan(Math.max(first.length, second.length));
  expect(both.sort()).toEqual([...new Set([...first, ...second])].sort());
  await page.getByTestId('supplement-tab-all').click();
  await expect(page.getByTestId('supplement-summary')).toBeHidden();
});
