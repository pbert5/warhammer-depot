import { test, expect } from './fixtures';
import { createRoster, resetClientState } from './utils';

test('manual roster columns survive tablet rotation and phone widths without losing details', async ({ page }) => {
  await resetClientState(page);
  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await page.getByTestId('add-units-button').click();
  await page.getByTestId('datasheet-search').fill('Boyz');
  const add = page.getByTestId('add-datasheet-boyz');
  for (let i = 0; i < 3; i++) await add.click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(roster.rosterEditUrl);
  await page.goto(roster.rosterBaseUrl);
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.getByRole('button', { name: 'Grid view' }).click();
  const settings = page.getByRole('button', { name: 'Grid settings' });
  await settings.click();
  const popup = page.getByRole('dialog', { name: 'Grid settings' });
  await popup.getByRole('button', { name: '3 per row' }).click();
  await popup.getByRole('button', { name: 'Done' }).click();
  const cards = page.getByTestId('roster-unit-card-boyz');
  await expect(cards).toHaveCount(3);
  for (const [width, height] of [[820, 1180], [1180, 820], [768, 1024], [360, 844]]) {
    await page.setViewportSize({ width, height });
    await expect.poll(() => cards.evaluateAll(items => {
      const boxes = items.map(item => item.getBoundingClientRect());
      return boxes.every((box, i) =>
        Math.abs(box.top - boxes[0].top) < 1 && box.width > 0 && box.right <= innerWidth &&
        (!i || box.left >= boxes[i - 1].right) && items[i].scrollWidth <= items[i].clientWidth + 1
      );
    })).toBe(true);
    await expect(cards.first().getByTestId('attack-summary')).toBeVisible();
    await expect(cards.first().getByTestId('casualties')).toContainText('10/10 alive');
    const actions = cards.first().getByRole('button', { name: 'More actions for Boyz' });
    await expect(actions).toBeVisible();
    await expect(actions).toHaveText('');
    // Forced columns scale the whole card on narrow screens.
    expect(await actions.evaluate((button) => parseFloat(getComputedStyle(button).minWidth))).toBeGreaterThanOrEqual(44);
  }
  await cards.first().click({ position: { x: 4, y: 4 } });
  await expect(page.getByTestId('unit-sheet')).toBeVisible();
  await page.keyboard.press('Escape');
  await settings.click();
  await popup.getByRole('button', { name: 'Auto' }).click();
  await popup.getByRole('button', { name: 'Done' }).click();
  expect((await cards.nth(1).boundingBox())!.y).toBeGreaterThan((await cards.first().boundingBox())!.y);
});
