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
  const term = (id: string) => rules.locator(`[data-rule-term="${id}"]`).first();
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

  const riledUp = page.getByRole('dialog', { name: 'Riled up', exact: true });
  const firstRiledUp = rules.locator('#rules-waaagh [data-rule-term="riled-up"]');
  const rosterRiledUp = rules.getByRole('region', { name: 'Ways to rile up units in this roster' })
    .locator('dd [data-rule-term="riled-up"]').first();
  await firstRiledUp.press('Enter');
  await expect(riledUp).toBeVisible();
  await expect(riledUp).toContainText(/5\+ invulnerable save/i);
  const riledUpDescription = await riledUp.locator('p').innerText();
  await page.keyboard.press('Escape');
  await expect(riledUp).toBeHidden();
  await expect(firstRiledUp).toBeFocused();
  await rosterRiledUp.click();
  await expect(riledUp.locator('p')).toHaveText(riledUpDescription);
  await riledUp.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(riledUp).toBeHidden();
  await expect(rosterRiledUp).toBeFocused();

  const palettes = [];
  for (const colorScheme of ['light', 'dark'] as const) {
    await page.emulateMedia({ colorScheme });
    await expect.poll(() => page.evaluate(() => document.documentElement.classList.contains('dark')))
      .toBe(colorScheme === 'dark');
    const colors = await Promise.all(['advance', 'riled-up', 'weapon-skill', 'battle-shock'].map((id) =>
      term(id).evaluate((element) => getComputedStyle(element).color)
    ));
    expect(new Set(colors).size).toBe(4);
    palettes.push(colors);
  }
  expect(palettes[0]).not.toEqual(palettes[1]);

  await rules.getByRole('navigation', { name: 'Rules sections' })
    .getByRole('link', { name: /^Movement(?: phase)?$/ }).press('Enter');
  const movementUrl = `${quickUrl}&tab=rules#rules-movement`;
  await expect(page).toHaveURL(movementUrl);
  await expect(rules.locator('#rules-movement')).toBeInViewport();
  await page.reload();
  await expect(rulesButton).toHaveAttribute('aria-current', 'page');
  await expect(rules.locator('#rules-movement')).toBeInViewport();

  const retreatTrigger = term('ordered-retreat');
  const escapeTrigger = term('desperate-escape');
  const retreat = page.getByRole('dialog', { name: 'Ordered Retreat', exact: true });
  const escape = page.getByRole('dialog', { name: 'Desperate Escape', exact: true });
  await expect(retreatTrigger).toHaveAttribute('aria-haspopup', 'dialog');
  await retreatTrigger.press('Enter');
  await expect(retreat).toBeVisible();
  await expect(retreat).toContainText(/not Battle.shocked/i);
  await expect(retreat).toContainText(/no hazard roll/i);
  await expect(retreat).toContainText(/11th edition/i);
  await expect(retreat.getByRole('link')).toHaveAttribute('href', /^https:\/\//);
  await retreat.getByRole('group', { name: 'Related rules' })
    .getByRole('button', { name: 'Desperate Escape', exact: true }).click();
  await expect(escape).toBeVisible();
  await expect(escape).toContainText(/hazard roll/i);
  await expect(escape).toContainText(/must choose it if the unit is Battle.shocked/i);
  await expect(page.locator('dialog[open]')).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(escape).toBeHidden();
  await expect(retreatTrigger).toBeFocused();
  await expect(page).toHaveURL(movementUrl);

  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(rulesButton).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await rules.evaluate((panel) => panel.scrollWidth <= panel.clientWidth)).toBe(true);
    if (width === 360) {
      await escapeTrigger.scrollIntoViewIfNeeded();
      const bounds = await escapeTrigger.boundingBox();
      if (!bounds) throw new Error('Desperate Escape needs a visible touch target');
      const touchPoint = { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 };
      const client = await page.context().newCDPSession(page);
      try {
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touchPoint] });
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      } finally {
        await client.detach();
      }
    } else {
      await escapeTrigger.click();
    }
    await expect(escape).toBeVisible();
    await expect(escape).toContainText(/hazard roll/i);
    await expect.poll(() => escape.evaluate((dialog) => {
      const { top, right, bottom, left } = dialog.getBoundingClientRect();
      return top >= -1 && left >= -1 && right <= window.innerWidth + 1 && bottom <= window.innerHeight + 1;
    })).toBe(true);
    await escape.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(escape).toBeHidden();
    if (width !== 360) await expect(escapeTrigger).toBeFocused();
  }
  await expect(page).toHaveURL(movementUrl);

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
  await expect(rules.locator('[data-rule-term="waaagh"], [data-rule-term="riled-up"], [data-rule-term="war-cry"]')).toHaveCount(0);

  const definitions = [
    ['assault-shooting', /^Assault Shooting$/, /advanc/i],
    ['indirect-fire', /^Indirect Fire$/i, /indirect shooting|visib/i],
    ['indirect-shooting', /^Indirect Shooting$/, /cover|unmodified/i],
    ['ballistic-skill', /^Ballistic Skill/i, /ranged/i],
    ['weapon-skill', /^Weapon Skill/i, /melee/i]
  ] as const;
  for (const [id, title, definition] of definitions) {
    const trigger = rules.locator(`[data-rule-term="${id}"]`).first();
    await expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
    await trigger.click();
    const dialog = page.getByRole('dialog', { name: title });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(definition);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  }
});
