import { expect, test, type Page } from './fixtures';
import { createRoster, resetClientState } from './utils';

test.use({ hasTouch: true });

async function openRoster(page: Page, slug = 'stompa') {
  await resetClientState(page);
  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await page.getByTestId('add-units-button').click();
  await page.getByTestId('datasheet-search').fill(slug, { timeout: 60_000 });
  await page.getByTestId(`add-datasheet-${slug}`).click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(roster.rosterEditUrl);
  await page.goto(roster.rosterBaseUrl);
  return page.getByTestId(`roster-unit-card-${slug}`);
}

test('a Stompa turn shows one step, retains checked answers and discards a changed branch', async ({ page }) => {
  const card = await openRoster(page);
  const open = card.getByRole('button', { name: 'Walkthrough for Stompa' });
  const guide = page.getByRole('dialog', { name: 'Walkthrough for Stompa' });
  await expect(guide).toHaveCount(0);
  await open.press('Enter');
  await expect(page.getByTestId('unit-sheet')).toHaveCount(0);
  const title = guide.getByTestId('walkthrough-step-title');
  const next = guide.getByRole('button', { name: 'Next', exact: true });
  const back = guide.getByRole('button', { name: 'Back', exact: true });
  await expect(title).toHaveText('What are you doing?');
  await expect(guide).not.toContainText(/Deffkannon|Mega-choppa|Supa-gatler/);
  await expect(next).toBeDisabled();
  await expect(back).toBeDisabled();
  await guide.getByRole('radio', { name: 'Play my turn' }).check();
  await next.click();
  await expect(title).toHaveText('Already riled up');
  const rule = guide.getByRole('button', { name: 'Waaagh! Effigy', exact: true });
  await rule.press('Space');
  await expect(page.getByRole('dialog', { name: 'Waaagh! Effigy' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(rule).toBeFocused();

  const cp = guide.locator('fieldset [data-rule-term="command-points"]');
  await cp.tap();
  await expect(page.getByRole('dialog', { name: 'Command Points (CP)', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(cp).toBeFocused();
  await expect(guide.getByRole('checkbox')).not.toBeChecked();
  await expect(next).toBeDisabled();
  await guide.getByRole('checkbox').check();
  await next.click();
  await expect(title).toHaveText('Gain Command Points');
  await guide.getByRole('checkbox').check();
  await next.click();
  await expect(title).toHaveText('Already Battle-shocked?');
  const shock = title.locator('button[data-rule-term="battle-shock"]');
  await expect(shock).toHaveText('Battle-shocked');
  await shock.click();
  const definition = page.getByRole('dialog', { name: 'Battle-shock', exact: true });
  await expect(definition).toBeVisible();
  await expect(definition).toContainText('no OC');
  await page.keyboard.press('Escape');
  await expect(shock).toBeFocused();
  await expect(guide.getByRole('radio', { checked: true })).toHaveCount(0);
  await expect(next).toBeDisabled();
  await back.click();
  await back.click();
  await expect(guide.getByRole('checkbox')).toBeChecked();
  await page.keyboard.press('Escape');
  await expect(open).toBeFocused();
  await open.tap();
  await expect(title).toHaveText('Already riled up');
  await back.click();
  await expect(guide.getByRole('radio', { name: 'Play my turn' })).toBeChecked();
  await guide.getByRole('radio', { name: 'Take damage' }).check();
  await next.click();
  await expect(title).toHaveText('Identify the damage');
  await expect(next).toBeDisabled();
  await guide.getByRole('button', { name: 'Start over' }).click();
  await expect(back).toBeDisabled();
  await expect(next).toBeDisabled();
  await guide.getByRole('button', { name: 'Close walkthrough' }).click();
  await expect(open).toBeFocused();
});

test('inside the unit sheet, fire just the Point Blank profile without hit rolls or roster changes', async ({ page }) => {
  const card = await openRoster(page);
  await card.getByRole('button', { name: 'Unit sheet for Stompa' }).click();
  const sheet = page.getByTestId('unit-sheet');
  const open = sheet.getByRole('button', { name: 'Walkthrough for Stompa' });
  await open.tap();
  const guide = page.getByRole('dialog', { name: 'Walkthrough for Stompa' });
  const next = guide.getByRole('button', { name: 'Next', exact: true });
  const choose = async (name: string | RegExp) => {
    await guide.getByRole('radio', { name, exact: typeof name === 'string' }).check();
    await next.click();
  };
  await choose('Jump to a phase');
  const charge = guide.locator('fieldset').getByRole('button', { name: 'Charge', exact: true });
  await charge.press('Enter');
  await expect(page.getByRole('dialog', { name: /^Charge( Phase)?$/i })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(charge).toBeFocused();
  await expect(guide.getByRole('radio', { name: 'Charge', exact: true })).not.toBeChecked();
  await expect(next).toBeDisabled();
  await choose('Shooting');
  await choose('No');
  await choose('Advanced');
  await choose('Yes');
  await expect(guide).toContainText('5 × Big Shoota');
  for (let i = 0; i < 3; i++) await choose('Skip unused weapons');
  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(guide.getByRole('radio', { name: /Point Blank/ })).toBeVisible();
    expect(await guide.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return el.scrollWidth <= el.clientWidth && rect.left >= 0 && rect.right <= innerWidth &&
        rect.top >= 0 && rect.bottom <= innerHeight;
    })).toBe(true);
    await expect(next).toBeInViewport();
  }
  await choose(/Point Blank/);
  await choose(/new enemy/);
  await guide.getByRole('checkbox').check();
  await next.click();
  await expect(guide).toContainText('3D6+3 automatic hits');
  await expect(guide).not.toContainText(/Aimed|Sustained Hits/);
  await guide.getByRole('checkbox').check();
  await next.click();
  const input = guide.getByRole('textbox');
  await input.fill('3.5');
  await expect(next).toBeDisabled();
  await input.fill('7');
  await next.click();
  await expect(guide).toContainText('Roll to wound · 4+');
  await next.click();
  await choose('No');
  await guide.getByRole('button', { name: 'Finish' }).tap();
  await expect(open).toBeFocused();
  await expect(sheet).toBeVisible();
  await expect(sheet.getByRole('meter')).toHaveAttribute('aria-valuenow', '30');
});

test('Boyz keep independent decisions when switching models and resuming from Rules', async ({ page }) => {
  const card = await openRoster(page, 'boyz');
  await page.setViewportSize({ width: 360, height: 844 });
  const trigger = card.getByRole('button', { name: 'Walkthrough for Boyz' });
  const guide = page.getByRole('dialog', { name: /^Walkthrough for / });
  const step = guide.getByTestId('walkthrough-step');
  const title = step.getByTestId('walkthrough-step-title');
  const next = guide.getByRole('button', { name: 'Next', exact: true });
  const back = guide.getByRole('button', { name: 'Back', exact: true });
  const first = guide.getByRole('button', { name: /^Boy 1\b/ });

  await trigger.tap();
  await expect(guide.getByRole('heading', { name: 'Which model is acting?' })).toBeVisible();
  await expect(step).toHaveCount(0);
  await first.tap();
  await expect(guide).toHaveAccessibleName('Walkthrough for Boy 1');
  await expect(step).toHaveCount(1);
  await expect(next).toBeInViewport();
  await guide.getByRole('radio', { name: 'Jump to a phase' }).check();
  await next.tap();
  await expect(title).toHaveText('Which phase?');
  await guide.getByRole('radio', { name: 'Movement' }).check();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();

  await page.getByTestId('roster-tabs').getByRole('button', { name: 'Rules', exact: true }).tap();
  const rulesTrigger = page.getByTestId('roster-rules-tab').getByRole('button', { name: 'Walkthrough for Boyz' });
  await expect(guide).toHaveCount(0);
  await rulesTrigger.press('Enter');
  await guide.getByRole('button', { name: /^Boy 2\b/ }).tap();
  await expect(title).toHaveText('What are you doing?');
  await expect(next).toBeDisabled();
  await back.tap();
  await first.tap();
  await expect(title).toHaveText('Which phase?');
  await expect(guide.getByRole('radio', { name: 'Movement' })).toBeChecked();

  await back.tap();
  await guide.getByRole('radio', { name: 'Set up the battle' }).check();
  await next.tap();
  await expect(title).toHaveText('Prepare the battlefield');
  await expect(step).toHaveCount(1);
  await expect(guide.getByRole('radio')).toHaveCount(0);
  await expect(next).toBeDisabled();
  await back.tap();
  await guide.getByRole('radio', { name: 'Jump to a phase' }).check();
  await next.tap();
  await expect(guide.getByRole('radio', { name: 'Movement' })).not.toBeChecked();
  await expect(next).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(rulesTrigger).toBeFocused();
});
