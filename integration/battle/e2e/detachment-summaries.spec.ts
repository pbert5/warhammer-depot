import { expect, test } from './fixtures';
import { resetClientState } from './utils';

test('uses the same summaries in the roster workflow and rules reference', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await resetClientState(page);
  await page.goto('/rosters');
  await page.getByRole('button', { name: 'Create new roster' }).click();
  const create = page.getByRole('dialog', { name: 'Create Roster' });
  await create.getByLabel('Roster Name').fill('Detachment summaries');
  await create.getByLabel('Faction').selectOption('astra-militarum');

  const names = ['Bridgehead Strike', 'Combined Arms'];
  const texts: string[] = [];
  for (const name of names) {
    await create.getByRole('button', { name: `View ${name} detachment rules` }).click();
    const rules = page.getByRole('dialog', { name, exact: true });
    const summary = rules.getByTestId('detachment-summary');
    await expect(summary).toBeVisible();
    texts.push((await summary.innerText()).trim());
    await page.keyboard.press('Escape');
    await expect(rules).toBeHidden();
    await create.getByRole('switch', { name: `Select ${name}` }).check();
  }
  expect(texts[0]).not.toBe(texts[1]);
  await create.getByTestId('submit-button').click();
  await expect(page).toHaveURL(/\/rosters\/[^/]+\/edit$/);
  const rosterUrl = page.url().replace(/\/edit$/, '');

  const rosterSummaries = page.getByTestId('roster-detachment-summaries');
  await expect(rosterSummaries.getByTestId('detachment-summary')).toHaveText(texts);
  const disclosure = rosterSummaries.locator('summary');
  const firstSummary = rosterSummaries.getByTestId('detachment-summary').first();
  await expect(disclosure).toBeVisible();
  await expect(firstSummary).toBeHidden();
  await disclosure.focus();
  await page.keyboard.press('Enter');
  await expect(firstSummary).toBeVisible();
  await expect(page.getByTestId('empty-roster-state')).toBeVisible();
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(() => rosterSummaries.evaluate((region) => (
      region.scrollWidth <= region.clientWidth + 1
    ))).toBe(true);
  }

  await disclosure.click();
  await expect(firstSummary).toBeHidden();

  const settings = page.getByRole('dialog', { name: 'List settings' });
  const toggle = settings.getByRole('checkbox', { name: 'Show detachment summaries' });
  await page.getByRole('button', { name: 'List settings' }).click();
  await expect(toggle).toBeChecked();
  await toggle.uncheck();
  await settings.getByRole('button', { name: 'Done' }).click();
  await expect(rosterSummaries).toHaveCount(0);

  await page.reload();
  await page.getByRole('button', { name: 'List settings' }).click();
  await expect(toggle).not.toBeChecked();
  await settings.getByRole('button', { name: 'Done' }).click();
  await expect(rosterSummaries).toHaveCount(0);

  await page.getByRole('button', { name: 'Edit roster details' }).click();
  await page.getByRole('button', { name: 'View Combined Arms detachment rules' }).click();
  const rules = page.getByRole('dialog', { name: 'Combined Arms' });
  await expect(rules.getByTestId('detachment-summary')).toHaveText(texts[1]);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('switch', { name: 'Select Combined Arms' })).toBeChecked();
  await expect(page.getByTestId('detachment-dp-total')).toHaveText('3 / 3 DP');

  await page.goto(rosterUrl);
  await expect(page.getByTestId('empty-roster-message')).toBeVisible();
  await expect(rosterSummaries).toHaveCount(0);
  await page.getByRole('button', { name: 'List settings' }).click();
  await expect(toggle).not.toBeChecked();
  await toggle.check();
  await settings.getByRole('button', { name: 'Done' }).click();
  await expect(rosterSummaries.getByTestId('detachment-summary')).toHaveText(texts);

  await page.getByRole('navigation', { name: 'Tabs' })
    .getByRole('button', { name: 'Combined Arms' }).click();
  const overview = page.getByTestId('detachment-overview');
  await expect(overview.getByTestId('detachment-summary')).toHaveText(texts[1]);
  await overview.getByTestId('detachment-link').click();
  await expect(page).toHaveURL(/\/faction\/astra-militarum\/detachment\/combined-arms$/);
  await expect(page.getByTestId('detachment-summary')).toHaveText(texts[1]);
  await expect(page.getByTestId('detachment-abilities')).toBeVisible();

  await page.goto('/faction/astra-militarum/detachments');
  const catalogueCard = page.getByRole('link', { name: 'Combined Arms', exact: true }).locator('..');
  await expect(catalogueCard.getByTestId('detachment-summary')).toHaveText(texts[1]);
});
