import { expect, test } from './fixtures';
import { createRoster, resetClientState } from './utils';

test.beforeEach(async ({ page }) => {
  await resetClientState(page);
});

test('walks through an Ork turn from Quick View', async ({ page }) => {
  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await page.getByTestId('add-units-button').click();
  await page.getByTestId('datasheet-search').fill('Stompa', { timeout: 60_000 });
  await page.getByTestId('add-datasheet-stompa').click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(roster.rosterEditUrl);
  await expect(page.getByTestId('roster-unit-card-stompa')).toBeVisible();

  const quickUrl = `${roster.rosterBaseUrl}?view=quick`;
  await page.goto(quickUrl);
  const tile = page.getByRole('group', { name: 'Quick nav units' })
    .getByRole('button', { name: /^Stompa(?:,|$)/ });
  await expect(tile).toBeVisible();

  const tabs = page.getByTestId('roster-tabs');
  const rulesButton = tabs.getByRole('button', { name: 'Rules', exact: true });
  const rules = page.getByTestId('roster-rules-tab');
  await rulesButton.press('Enter');
  await expect(rulesButton).toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveURL(`${quickUrl}&tab=rules`);
  await expect(rules).toContainText(/11th edition/i);
  await expect(rules.getByRole('heading', { name: 'Turn sequence' })).toBeVisible();
  await expect(rules.getByRole('heading', { name: /^(Command|Movement|Shooting|Charge|Fight) phase$/ })).toHaveText([
    'Command phase', 'Movement phase', 'Shooting phase', 'Charge phase', 'Fight phase'
  ]);
  await expect(rules).toContainText(/Waaagh!/i);
  await expect(rules).toContainText(/War Cry/i);
  await expect(rules).toContainText(/once per battle/i);
  await expect(rules).toContainText(/start of (?:either player['’]s |the )?Command phase/i);
  await expect(rules).toContainText(/end of the next (?:player )?turn/i);
  await expect(rules).toContainText(/5\+ invulnerable/i);
  await expect(rules).toContainText(/Assault/i);
  await expect(rules).toContainText(/Fall Back/i);
  await expect(rules.getByRole('heading', { name: 'Ways to rile up units in this roster' })).toBeVisible();
  await expect(rules.getByRole('link', { name: 'Stompa', exact: true })).toBeVisible();
  await expect(rules).toContainText(/always riled up/i);

  await rules.getByRole('navigation', { name: 'Rules sections' })
    .getByRole('link', { name: /^Movement(?: phase)?$/ }).press('Enter');
  await expect(page).toHaveURL(`${quickUrl}&tab=rules#rules-movement`);
  await expect(rules.locator('#rules-movement')).toBeInViewport();
  await page.reload();
  await expect(rulesButton).toHaveAttribute('aria-current', 'page');
  await expect(rules.locator('#rules-movement')).toBeInViewport();

  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(rulesButton).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await rules.evaluate((panel) => panel.scrollWidth <= panel.clientWidth)).toBe(true);
  }

  const unitsButton = tabs.getByRole('button', { name: 'Units', exact: true });
  await unitsButton.click();
  await expect(unitsButton).toHaveAttribute('aria-current', 'page');
  await expect.poll(() => new URL(page.url()).search).toBe('?view=quick');
  await expect(tile).toBeVisible();

  await page.goto(`${quickUrl}&tab=unknown`);
  await expect(unitsButton).toHaveAttribute('aria-current', 'page');
  await expect(tile).toBeVisible();
});

test('shows the core walkthrough and coverage note for another faction', async ({ page }) => {
  const { rosterBaseUrl } = await createRoster(page, { factionLabel: 'Drukhari' });
  await page.goto(`${rosterBaseUrl}?view=quick&tab=rules`);
  const rules = page.getByTestId('roster-rules-tab');
  await expect(rules.getByRole('heading', { name: 'Turn sequence' })).toBeVisible();
  await expect(rules.getByRole('heading', { name: 'Movement phase' })).toBeVisible();
  await expect(rules).toContainText(/faction guides/i);
  await expect(rules).not.toContainText(/Waaagh!|War Cry|riled up/i);
});
