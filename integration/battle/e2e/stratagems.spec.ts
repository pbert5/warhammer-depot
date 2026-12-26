import { test, expect } from './fixtures';
import { createRoster, resetClientState } from './utils';

test('browses roster stratagems at desktop and phone widths', async ({ page }) => {
  await resetClientState(page);
  const { rosterBaseUrl } = await createRoster(page, { factionLabel: 'Orks' });
  await page.goto(rosterBaseUrl);
  await page.getByTestId('roster-tabs').getByRole('button', { name: 'Stratagems' }).click();
  const tab = page.getByTestId('stratagems-tab');
  const core = tab.getByTestId('core-stratagems-grid');
  await expect(core.getByTestId('stratagem-card').first()).toBeVisible();
  for (const name of [/^command re-roll$/i, /^counter-?offensive$/i, /^epic challenge$/i]) {
    await expect(core.getByText(name)).toHaveCount(1);
  }
  const counter = core.getByTestId('stratagem-card').filter({ hasText: /counter-offensive/i });
  await expect(counter).toContainText('Fights First');
  await counter.locator('summary').press('Enter');
  await expect(counter.getByText(/Your unit fights next/)).toBeVisible();
  await tab.getByRole('tab', { name: /Boarding Actions/ }).click();
  await expect(counter).not.toContainText('Fights First');
  await expect(counter.getByText(/Your unit fights next/)).toBeVisible();
  await tab.getByRole('tab', { name: /All/ }).click();
  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    for (const name of ['List view', 'Grid view', 'Quick nav']) {
      await tab.getByRole('button', { name }).click();
      await expect(tab.getByRole('button', { name, pressed: true })).toBeVisible();
      expect(await tab.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    }
    await tab.getByRole('button', { name: 'Quick view settings' }).click();
    const settings = page.getByRole('dialog', { name: 'Quick view settings' });
    await settings.getByRole('button', { name: '2 per row' }).click();
    await settings.getByRole('button', { name: 'Done' }).click();
    await expect.poll(() => core.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2);
    const tile = core.getByRole('button').first();
    await tile.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog').getByTestId('stratagem-card')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(tile).toBeFocused();
  }
});
