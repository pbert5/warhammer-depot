import { test, expect, type Page } from './fixtures';
import { resetClientState, createRoster } from './utils';

const addBoyz = async (page: Page, regular = false) => {
  const datasheet = regular ? 'boyz' : 'beast-snagga-boyz';
  const boy = regular ? 'Boy' : 'Beast Snagga Boy';
  const weapon = regular ? 'Big Shoota' : 'Thump Gun';
  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await page.getByTestId('add-units-button').click();
  await expect(page.getByTestId('datasheet-search')).toBeVisible({ timeout: 60000 });
  await page.getByTestId('datasheet-search').fill(`${boy}z`);
  await page.getByTestId(`add-datasheet-${datasheet}`).click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(roster.rosterEditUrl);

  await page.getByTestId(`roster-unit-card-${datasheet}`).click();
  await expect(page.getByTestId('edit-unit-form')).toBeVisible();
  const equipped = page.getByTestId('equipped-models');
  await expect(equipped.locator('[data-glyph="ork-nob"]')).toBeVisible();
  await expect(equipped.locator(`[data-glyph="${regular ? 'ork-boy' : 'ork-snagga'}"]`)).toBeVisible();
  const assign = page.getByLabel('Assign to');
  await assign.selectOption({ label: `${boy} 4` });
  await page.getByRole('button', { name: `Increase ${weapon}` }).click();
  await page.getByTestId('save-button').click();
  await expect(page).toHaveURL(/\/rosters\/[a-z0-9-]+\/edit#unit-[a-z0-9-]+$/i);
  await page
    .getByTestId('view-roster-button')
    .or(page.getByRole('link', { name: 'Back to roster', exact: true }))
    .filter({ visible: true })
    .click();
  await expect(page).toHaveURL(roster.rosterBaseUrl);
  await expect(page.getByTestId('roster-tabs')).toBeVisible();
  return roster;
};

const addStompa = async (page: Page) => {
  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await page.getByTestId('add-units-button').click();
  await page.getByTestId('datasheet-search').fill('Stompa');
  await page.getByTestId('add-datasheet-stompa').click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(roster.rosterEditUrl);
  await page.goto(roster.rosterBaseUrl);
  return roster;
};

const casualtyButton = (page: Page) =>
  page
    .getByTestId('casualties')
    .filter({ hasText: /\d+\/\d+ alive/i })
    .first();

test.describe('Roster casualties and attack summary', () => {
  test.beforeEach(async ({ page }) => {
    await resetClientState(page);
  });
  test('Soft controls press and release on a live Boyz card', async ({ page, isMobile }) => {
    await page.goto('/settings');
    await page.getByRole('radio', { name: 'Test', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('data-test-finish', 'soft');
    await page.getByTestId('theme-dark').click();
    await addBoyz(page, true);
    const card = page.getByTestId('roster-unit-card-boyz');
    const minus = card.getByRole('button', { name: 'Decrease amount' });
    const plus = card.getByRole('button', { name: 'Increase amount' });
    const heal = card.getByRole('button', { name: 'Heal', exact: true });
    const damage = card.getByRole('button', { name: 'Apply damage' });
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const tray = card.locator('.battle-adjust');
    const adjust = card.getByRole('button', { name: 'Adjust wounds' });
    if (isMobile) {
      await expect(adjust).toBeHidden();
      await expect(tray).toBeVisible();
    } else {
      await page.mouse.move(0, 0);
      await expect(tray).toBeHidden();
      await card.getByRole('meter').hover();
      await expect(tray).toBeHidden();
      await adjust.click();
      await expect(adjust).toHaveAttribute('aria-expanded', 'true');
      await expect(tray).toHaveCSS('position', 'static');
      await expect(tray).toHaveCSS('box-shadow', 'none');
      await expect(tray).toBeVisible();
      await plus.hover();
      await expect(plus).toBeVisible();
      await expect(damage).toHaveCSS('border-radius', /[0-9]{3,}px/);
      await page.mouse.move(0, 0);
      await expect(tray).toBeVisible();
      await adjust.click();
      await expect(adjust).toHaveAttribute('aria-expanded', 'false');
      await expect(tray).toBeHidden();
      await adjust.press('Enter');
      await expect(tray).toBeVisible();
      await plus.press('Escape');
      await expect(tray).toBeHidden();
      await expect(adjust).toBeFocused();
      await adjust.press('Space');
    }
    await expect(heal).toBeDisabled();
    await expect(heal).toHaveCSS('box-shadow', 'none');
    await expect(minus).toBeDisabled();
    await expect(plus).toHaveCSS('border-radius', '50%');
    await expect(plus).toHaveCSS('background-image', /^radial-gradient/);
    await expect(damage).toHaveCSS('background-image', /^radial-gradient/);
    for (const control of [plus, damage, card.getByTestId('casualties'), card.locator('.battle-open'),
      card.locator('.battle-history-trigger'), card.locator('.guide-trigger')]) {
      await expect(control).not.toHaveCSS('box-shadow', 'none');
    }
    await plus.focus();
    const raisedShadow = await plus.evaluate(button => getComputedStyle(button).boxShadow);
    await page.keyboard.down('Space');
    await expect(plus).not.toHaveCSS('box-shadow', raisedShadow);
    await page.keyboard.up('Space');
    await expect(plus).toHaveCSS('box-shadow', raisedShadow);
    await expect(card.getByLabel('Damage or healing amount')).toHaveValue('2');
    await expect(minus).toBeEnabled();
    await card.getByLabel('Damage or healing amount').fill('10');
    await damage.click();
    await expect(card).toContainText('2/12 HP');
    await expect(heal).toBeEnabled();
    await expect(heal).toHaveCSS('background-image', /^radial-gradient/);
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await expect(heal).not.toHaveCSS('transition-property', /translate/);
    const reset = page.getByRole('button', { name: 'Reset game', exact: true });
    const resetCover = reset.locator('.battle-reset-cover');
    for (const width of [1280, 390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      if (width < 768) await expect(adjust).toBeHidden();
      await expect(heal).toBeVisible();
      await expect(reset).toBeVisible();
      await expect(reset).toHaveCSS('height', '44px');
      const overflow = await card.evaluate(el => el.scrollWidth - el.clientWidth);
      expect(overflow).toBeLessThanOrEqual(1);
    }
    await heal.click();
    await expect(card).toContainText('3/12 HP');
    await expect(reset).toHaveCSS('border-radius', '999px');
    await expect(reset).toHaveCSS('background-color', 'rgb(25, 79, 147)');
    await expect(resetCover).toHaveCSS('display', 'flex');
    await expect(resetCover).toHaveCSS('transition-duration', '0s');
    await expect(resetCover).toHaveCSS('--battle-reset-peel', '100%');
    if (!isMobile) {
      await reset.hover();
      await expect(resetCover).toHaveCSS('--battle-reset-peel', '0%');
      await page.mouse.move(0, 0);
    }
    page.once('dialog', prompt => prompt.dismiss());
    await reset.press('Enter');
    await expect(card).toContainText('3/12 HP');
    page.once('dialog', prompt => prompt.accept());
    await reset.click();
    await expect(reset).toBeHidden();
    await expect(card).toContainText('12/12 HP');
    await page.goto('/settings');
    await page.getByRole('radio', { name: 'Machine God', exact: true }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-test-finish');
  });


  test('edits from the preview without opening the sheet and returns to that card', async ({ page }) => {
    const { rosterBaseUrl } = await addBoyz(page, true);
    const card = page.getByTestId('roster-unit-card-boyz');
    const id = await card.getAttribute('id');
    const more = card.getByRole('button', { name: 'More actions for Boyz' });
    const actions = page.getByRole('dialog', { name: 'Boyz actions' });
    await expect(card.getByRole('link', { name: 'Edit Boyz' })).toBeHidden();
    await expect(card.getByRole('button', { name: 'Remove Boyz from roster' })).toHaveCount(0);
    await more.press('Enter');
    await expect(actions.getByRole('button', { name: 'Duplicate Boyz' })).toBeVisible();
    await expect(page.getByTestId('unit-sheet')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(actions).toBeHidden();
    await expect(more).toBeFocused();
    await more.click();
    await actions.getByRole('link', { name: 'Edit Boyz' }).click();
    await expect(page.getByTestId('edit-unit-form')).toBeVisible();
    await page.getByTestId('cancel-button').click();
    await expect(page).toHaveURL(`${rosterBaseUrl}#${id}`);
    await expect(card).toBeVisible();
    await expect(page.getByTestId('unit-sheet')).toHaveCount(0);
    const modelRoles = card.getByTestId('attack-model-roles');
    await expect(modelRoles.getByText('Sv 5+', { exact: true }).first()).toBeVisible();
    await expect(modelRoles.getByText(/^INV /)).toHaveCount(0);
    await card.getByTestId('unit-move').getByRole('button').click();
    await expect(page.getByRole('dialog', { name: 'Move', exact: true })).toContainText('Normal Move');
    await page.keyboard.press('Escape');
    await card.getByRole('button', { name: 'More actions for Boyz' }).click();
    await page.getByRole('dialog', { name: 'Boyz actions' }).getByRole('link', { name: 'Edit Boyz' }).click();
    await page.getByRole('button', { name: 'Decrease Big Shoota', exact: true }).click();
    await page.getByTestId('save-button').click();
    await expect(page).toHaveURL(`${rosterBaseUrl}#${id}`);
    await page.reload();
    await expect(card).toBeVisible();
    await expect(card.getByRole('button', { name: 'Ranged weapon icon, Big Shoota' })).toHaveCount(0);
    await card.getByRole('button', { name: 'Unit sheet for Boyz' }).click();
    const sheet = page.getByTestId('unit-sheet');
    const points = await card.getByTestId('unit-points').innerText();
    await sheet.getByRole('button', { name: points.toLowerCase() }).click();
    await expect(page.getByRole('dialog', { name: 'Unit points' })).toContainText('selected wargear');
  });

  test('nominates a Warlord directly from a linked unit sheet', async ({ page }) => {
    const { rosterBaseUrl, rosterEditUrl } = await createRoster(page, { factionLabel: 'Orks' });
    await page.getByTestId('add-units-button').click();
    await expect(page.getByTestId('datasheet-search')).toBeVisible({ timeout: 60000 });
    await page.getByTestId('datasheet-search').fill('Runtherd');
    await page.getByTestId('add-datasheet-runtherd').click();
    await page.getByRole('button', { name: /Review Selection/i }).click();
    await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
    await expect(page).toHaveURL(rosterEditUrl);

    await page.goto(rosterBaseUrl);
    await page.getByRole('button', { name: 'Unit sheet for Runtherd' }).click();
    const sheet = page.getByRole('dialog', { name: 'Runtherd' });
    await expect(sheet).toBeVisible();
    const sheetUrl = page.url();
    const unitId = new URL(sheetUrl).searchParams.get('unit');
    expect(unitId).toBeTruthy();

    await page.goto(sheetUrl);
    await sheet.getByRole('link', { name: 'Edit unit' }).click();
    await expect(page).toHaveURL(`${rosterBaseUrl}/units/${unitId}/edit?from=unit-sheet`);
    const warlord = page.getByRole('switch', { name: 'Nominate as warlord' });
    await warlord.check();
    await page.getByTestId('cancel-button').click();
    await expect(page).toHaveURL(sheetUrl);
    await expect(sheet.getByText('Warlord', { exact: true })).toHaveCount(0);

    await sheet.getByRole('link', { name: 'Edit unit' }).click();
    await expect(warlord).not.toBeChecked();
    await warlord.check();
    await page.getByTestId('save-button').click();
    await expect(page).toHaveURL(sheetUrl);
    await expect(sheet.getByText('Warlord', { exact: true })).toBeVisible();

    await page.reload();
    await expect(sheet.getByText('Warlord', { exact: true })).toBeVisible();
    await sheet.getByRole('button', { name: 'Close unit sheet' }).click();
    await expect(page).toHaveURL(rosterBaseUrl);
  });

  test('shows movement rules and wounds by model type on the roster card', async ({ page }) => {
    const { rosterBaseUrl } = await addBoyz(page, true);
    const card = page.getByTestId('roster-unit-card-boyz');
    const movement = card.getByTestId('unit-move');
    const rules = card.getByTestId('unit-movement-rules');
    await expect(movement.getByText('6″', { exact: true })).toBeVisible();
    await expect(rules).toHaveText('Waaagh!, Heroic Intervention');
    await expect(card.getByTestId('unit-points')).toHaveText(/^\d+ PTS$/);
    await expect(card.getByTestId('unit-wounds')).toHaveCount(0);
    const modelRoles = card.getByTestId('attack-model-roles');
    await expect(modelRoles.getByText(/^INV /)).toHaveCount(0);
    for (const [role, label, glyph] of [
      ['Boy', 'W1', 'ork-boy'],
      ['Nob', 'W3', 'ork-nob']
    ]) {
      const model = modelRoles.getByRole('button', { name: new RegExp(`^${role},`) });
      await expect(model.locator(`[data-glyph="${glyph}"]`)).toHaveCount(role === 'Boy' ? 3 : 1);
      await expect(model.locator('[data-unit-symbol-leader]')).toHaveCount(0);
      await expect(model.getByText(label, { exact: true })).toBeVisible();
      expect(await model.evaluate((button) => {
        const name = button.querySelector('span.leading-tight')!;
        const wound = name.lastElementChild!;
        const range = document.createRange();
        range.selectNode(name.firstChild!);
        return wound.getBoundingClientRect().top >= range.getBoundingClientRect().bottom - 1;
      })).toBe(true);
    }
    expect(await card.evaluate((element) => {
      const points = element.querySelector('[data-testid="unit-points"]')!;
      const move = element.querySelector('[data-testid="unit-move"] strong')!;
      const rules = element.querySelector('[data-testid="unit-movement-rules"]')!;
      return points.parentElement?.contains(move)
        && move.getBoundingClientRect().top >= points.getBoundingClientRect().bottom
        && rules.getBoundingClientRect().top >= move.getBoundingClientRect().bottom
        && parseFloat(getComputedStyle(move).fontSize) > parseFloat(getComputedStyle(points).fontSize);
    })).toBe(true);

    await rules.getByRole('button', { name: 'Waaagh!' }).click();
    await expect(page.getByRole('dialog', { name: 'Waaagh!' })).toContainText('advance rolls');
    await page.keyboard.press('Escape');

    await rules.getByRole('button', { name: 'Heroic Intervention' }).click();
    await expect(page.getByRole('dialog', { name: 'Heroic Intervention' })).toContainText('Into the Fray');
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(rosterBaseUrl);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });

  test('places armour saves to the right of invulnerable saves on cards and model profiles', async ({ page }) => {
    const { rosterBaseUrl } = await addBoyz(page);
    const card = page.getByTestId('roster-unit-card-beast-snagga-boyz');
    const roles = card.getByTestId('attack-model-roles');
    const boy = roles.getByRole('button', { name: /^Beast Snagga Boy,/ });
    const nob = roles.getByRole('button', { name: /^Nob,/ });
    const wound = boy.getByText('W1', { exact: true });
    const invulnerable = boy.getByText('INV 6+', { exact: true });
    const armour = boy.getByText('Sv 5+', { exact: true });
    await expect(nob.getByText('INV 6+', { exact: true })).toBeVisible();
    await expect(nob.getByText('Sv 5+', { exact: true })).toBeVisible();
    for (const width of [1280, 390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(wound).toBeVisible();
      await expect(invulnerable).toBeVisible();
      await expect(armour).toBeVisible();
      expect(await armour.evaluate((label) => {
        const invulnerable = label.previousElementSibling!.getBoundingClientRect();
        const armour = label.getBoundingClientRect();
        return armour.left >= invulnerable.right && armour.top === invulnerable.top;
      })).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    }

    await card.getByRole('button', { name: 'Unit sheet for Beast Snagga Boyz' }).click();
    const profile = page.getByTestId('unit-sheet').getByTestId('model-invulnerable-save').filter({ has: page.getByRole('button', { name: 'Invulnerable Save, 6+, Beast Snagga Boy', exact: true }) });
    const profileArmour = profile.getByRole('button', { name: 'Armour Save, 5+, Beast Snagga Boy' });
    await expect(profileArmour).toBeVisible();
    expect(await profileArmour.evaluate((button) => {
      const invulnerable = button.previousElementSibling!.getBoundingClientRect();
      const armour = button.getBoundingClientRect();
      return armour.left >= invulnerable.right && armour.top < invulnerable.bottom;
    })).toBe(true);
    await profileArmour.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Armour Save', exact: true })).toContainText('AP');
    await page.keyboard.press('Escape');
    await expect(profileArmour).toBeFocused();
    await page.keyboard.press('Escape');

    await page.goto('/settings');
    const toggle = page.getByRole('switch', { name: 'Hide W1 labels' });
    await expect(toggle).not.toBeChecked();
    await toggle.press('Space');
    await expect(toggle).toBeChecked();
    await page.reload();
    await expect(toggle).toBeChecked();

    await page.goto(rosterBaseUrl);
    await expect(boy).toHaveAccessibleName('Beast Snagga Boy, 6+ invulnerable save, 5+ armour save, Beast Snagga Boyz');
    await expect(wound).toHaveCount(0);
    await expect(invulnerable).toBeVisible();
    await expect(armour).toBeVisible();
    await expect(roles.getByText('W3', { exact: true })).toBeVisible();

    await page.goto('/settings');
    await toggle.press('Space');
    await expect(toggle).not.toBeChecked();
    await page.goto(rosterBaseUrl);
    await expect(wound).toBeVisible();
  });

  test('shows equipped weapon icons and marks only multi-wound models in the casualty picker', async ({ page }) => {
    await addBoyz(page, true);
    await casualtyButton(page).click();
    const dialog = page.getByRole('dialog', { name: 'Boyz' });
    const nob = dialog.getByRole('button', { name: /^Nob 1, alive, 3 of 3 wounds/ });
    const boy = dialog.getByRole('button', { name: /^Boy 4, alive/ });
    const shoota = boy.getByText('Big Shoota', { exact: true }).locator('..');
    await expect(shoota.locator('[data-weapon-glyph]')).toBeVisible();
    await expect(nob.locator('.battle-wounds')).toHaveText('3W');
    await expect(dialog.locator('.battle-wounds')).toHaveCount(1);

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(shoota.locator('[data-weapon-glyph]')).toBeVisible();
    await nob.click();
    const fallenNob = dialog.getByRole('button', { name: /^Nob 1, dead, 0 of 3 wounds/ });
    await expect(fallenNob.locator('.battle-wounds')).toBeVisible();
    await expect(fallenNob.locator('.battle-skull')).toBeVisible();
  });

  test('adjusts Stompa wounds with a life bar or ten hearts per row', async ({ page }) => {
    const roster = await addStompa(page);
    await casualtyButton(page).click();
    const track = page.getByRole('meter', { name: /Stompa.*wounds remaining/ });
    const panel = page.locator('.battle-dialog[open], .unit-sheet[open]');
    const count = panel.getByLabel('Damage or healing amount');
    const minus = panel.getByRole('button', { name: 'Decrease amount' });
    const plus = panel.getByRole('button', { name: 'Increase amount' });
    const apply = panel.getByRole('button', { name: 'Apply damage' });
    const heal = panel.getByRole('button', { name: 'Heal', exact: true });
    const clock = panel.getByRole('button', { name: 'Damage history', exact: true });
    const history = page.getByRole('dialog', { name: 'Damage history' });
    async function checkLayout() {
      await expect(clock).toBeVisible();
      await expect(history).toBeHidden();
      const layout = await panel.locator('.battle-adjust').evaluate((element) => {
        const stepper = element.querySelector('.battle-wound-stepper')!.getBoundingClientRect();
        const input = element.querySelector('input')!;
        const [damage, healing] = Array.from(element.querySelectorAll(':scope > button'),
          button => button.getBoundingClientRect());
        const actions = element.nextElementSibling!.getBoundingClientRect();
        return {
          extraSpace: element.clientWidth - stepper.width,
          fontSize: parseFloat(getComputedStyle(input).fontSize),
          inputHeight: input.clientHeight,
          aligned: damage.top === healing.top && Math.abs(damage.width - healing.width) < 1,
          ordered: element.previousElementSibling!.getBoundingClientRect().bottom <= stepper.top &&
            stepper.bottom <= damage.top && damage.right <= healing.left && healing.bottom <= actions.top
        };
      });
      expect(layout.extraSpace).toBeLessThanOrEqual(32);
      expect(layout.fontSize).toBeGreaterThanOrEqual(22);
      expect(layout.inputHeight).toBeGreaterThanOrEqual(40);
      expect(layout.aligned && layout.ordered).toBe(true);
    }
    await checkLayout();
    await expect(heal).toBeDisabled();
    await expect(track).toBeVisible();
    await expect(page.locator('.battle-heart')).toHaveCount(0);
    const maximum = Number(await track.getAttribute('aria-valuemax'));
    expect(maximum).toBeGreaterThan(12);
    await count.fill('0');
    await expect(apply).toBeDisabled();
    await count.fill('12');
    await minus.click();
    await expect(count).toHaveValue('11');
    await plus.click();
    await expect(track).toHaveText(new RegExp(`^${maximum}/`));
    await apply.click();
    await expect(track).toContainText(`${maximum - 12}/${maximum} W`);
    await count.fill('99');
    await heal.click();
    await expect(track).toContainText(`${maximum}/${maximum} W`);
    await clock.click();
    await expect(history.locator('li strong')).toHaveText(['+12 W', '−12 W']);
    await page.reload();
    await page.getByRole('button', { name: /Unit sheet for Stompa/ }).click();
    await checkLayout();
    await expect(track).toBeVisible();
    await clock.click();
    await expect(history.locator('li strong')).toHaveText(['+12 W', '−12 W']);
    await expect(history.locator('li').first()).toContainText(`${maximum - 12} → ${maximum}`);
    await page.goto(roster.rosterBaseUrl);
    page.once('dialog', prompt => prompt.accept());
    await page.getByRole('button', { name: 'Reset game' }).click();
    await page.reload();
    await casualtyButton(page).click();
    await clock.click();
    await expect(history).toContainText('No changes this game.');
    await page.keyboard.press('Escape');
    await expect(history).toBeHidden();
    await expect(clock).toBeFocused();
    await expect(count).toBeVisible();

    await page.goto('/settings');
    const bars = page.getByRole('switch', { name: 'Life bars above 10 wounds' });
    await expect(bars).toBeChecked();
    await bars.click();
    await expect(bars).not.toBeChecked();
    try {
      await page.goto(roster.rosterBaseUrl);
      await expect(page.locator('.battle-hp-hearts > span')).toHaveCount(maximum);
      await casualtyButton(page).click();
      const hearts = panel.locator('.battle-heart');
      await expect(hearts).toHaveCount(maximum);
      await expect(track).toHaveCount(0);
      const positions = await hearts.evaluateAll((nodes) => nodes.map(h => h.getBoundingClientRect().top));
      for (const top of new Set(positions)) {
        expect(positions.filter(y => y === top).length).toBeLessThanOrEqual(10);
      }
    } finally {
      await page.goto('/settings');
      await expect(bars).not.toBeChecked();
      await bars.click();
      await expect(bars).toBeChecked();
    }
  });

  test('marks every Stompa hit roll while Damaged and clears it after healing', async ({ page }) => {
    await addStompa(page);

    const card = page.getByTestId('roster-unit-card-stompa');
    const hp = card.getByRole('group', { name: 'Stompa HP' });
    const summary = card.getByTestId('attack-summary');
    const sheet = page.getByTestId('unit-sheet');
    const sheetSummary = sheet.getByTestId('attack-summary');
    const checkHits = async (view: typeof summary, ranged: string, melee: string) => {
      await expect(view.getByRole('button', { name: /Ballistic Skill/i })).toHaveText([ranged, ranged, ranged]);
      await expect(view.getByRole('button', { name: /Weapon Skill/i })).toHaveText(melee);
      await expect(view.getByRole('button', { name: /Automatic hits/i })).toHaveText(['Auto', 'Auto']);
    };

    await checkHits(summary, '5+', '3+');
    await hp.getByLabel('Damage or healing amount').fill('20');
    await hp.getByRole('button', { name: 'Apply damage' }).click();
    await expect(hp).toContainText('10/30 HP');
    await checkHits(summary, '6+*', '4+*');
    const hit = summary.getByRole('button', { name: /Ballistic Skill.*Big Shoota/i });
    await hit.click();
    await expect(page.getByRole('dialog', { name: /Ballistic Skill.*Damaged 10/i })).toContainText(/subtract 1 from .*hit rolls/i);
    await page.keyboard.press('Escape');
    await expect(hit).toBeFocused();

    await card.getByRole('button', { name: /Unit sheet for Stompa/ }).click();
    await checkHits(sheetSummary, '6+*', '4+*');
    await sheet.getByRole('button', { name: 'Heal', exact: true }).click();
    await checkHits(sheetSummary, '5+', '3+');
    await sheet.getByRole('button', { name: 'Close unit sheet' }).click();
    await expect(hp).toContainText('11/30 HP');
    await page.reload();
    await checkHits(summary, '5+', '3+');
  });

  test('edits HP on the roster overview without opening a sheet', async ({ page }) => {
    await addBoyz(page, true);
    const card = page.getByTestId('roster-unit-card-boyz');
    const hp = card.getByRole('group', { name: 'Boyz HP' });
    const amount = hp.getByLabel('Damage or healing amount');
    const apply = hp.getByRole('button', { name: 'Apply damage' });
    const heal = hp.getByRole('button', { name: 'Heal', exact: true });
    await expect(hp).toContainText('12/12 HP');
    await expect(heal).toBeDisabled();
    const layout = await hp.evaluate(el => {
      const input = el.querySelector('input')!;
      const [damage, healing] = Array.from(el.querySelectorAll('.battle-adjust > button'),
        button => button.getBoundingClientRect());
      return {
        height: el.getBoundingClientRect().height,
        font: parseFloat(getComputedStyle(input).fontSize),
        aligned: damage.top === healing.top && Math.abs(damage.width - healing.width) < 1 &&
          Math.abs(input.getBoundingClientRect().top - damage.top) <= 3,
        target: damage.height
      };
    });
    expect(layout.height).toBeLessThanOrEqual(104);
    expect(layout.font).toBeGreaterThanOrEqual(20);
    expect(layout.target).toBeGreaterThanOrEqual(44);
    expect(layout.aligned).toBe(true);
    await amount.fill('9');
    await hp.getByRole('button', { name: 'Increase amount' }).click();
    await expect(amount).toHaveValue('10');
    await apply.click();
    await expect(hp).toContainText('2/12 HP');
    await expect(hp.getByRole('meter')).toHaveAttribute('aria-valuenow', '2');
    await expect(card.getByTestId('casualties')).toHaveText('1/10 alive');
    await expect(page.getByTestId('unit-sheet')).toHaveCount(0);
    await page.reload();
    await expect(hp).toContainText('2/12 HP');
    await heal.click();
    await expect(hp).toContainText('3/12 HP');
    await expect(page.getByTestId('unit-sheet')).toHaveCount(0);
    await hp.getByRole('button', { name: 'Damage history' }).click();
    await expect(page.getByRole('dialog', { name: 'Damage history' }).locator('li strong'))
      .toHaveText(['+1 W', '−10 W · 9 killed']);
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('unit-sheet')).toHaveCount(0);
    await card.getByTestId('casualties').click();
    await page.getByRole('dialog', { name: 'Boyz' }).getByRole('button', { name: 'All alive' }).click();
    await page.keyboard.press('Escape');
    await expect(hp).toContainText('12/12 HP');
    expect(await hp.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  });

  test('tracks individual wounds for a multi-wound model and restores them after reload', async ({ page }) => {
    const { rosterBaseUrl } = await addBoyz(page, true);
    await casualtyButton(page).click();
    const dialog = page.getByRole('dialog', { name: 'Boyz' });
    const nob = dialog.getByTestId('battle-model').filter({ hasText: 'Nob 1' });

    await expect(dialog.getByRole('group', { name: 'Nob 1 wounds remaining' })).toBeVisible();
    await dialog.getByLabel('Damage or healing amount').fill('4');
    await dialog.getByRole('button', { name: 'Apply damage' }).click();
    await expect(dialog.getByRole('status')).toHaveText('6/10 alive');
    const clock = dialog.getByRole('button', { name: 'Damage history', exact: true });
    const history = page.getByRole('dialog', { name: 'Damage history' });
    await clock.click();
    await expect(history).toContainText('−4 W · 4 killed');
    await history.getByRole('button', { name: 'Close damage history' }).click();
    await expect(nob).toHaveAccessibleName(/Nob 1, alive, 3 of 3/);
    await dialog.getByRole('button', { name: 'All alive' }).click();
    await dialog.getByRole('button', { name: 'Nob 1 wound 1 remaining' }).click();
    await expect(nob).toHaveAccessibleName(/Nob 1, alive, 1 of 3 wounds remaining/);
    await dialog.getByRole('button', { name: 'Nob 1 wound 3 lost' }).click();
    const second = dialog.getByRole('button', { name: 'Nob 1 wound 2 remaining' });
    await second.click();
    await second.click();
    await expect(dialog.getByRole('button', { name: 'Nob 1 wound 3 lost' })).toBeVisible();
    await expect(nob).toHaveAccessibleName(/Nob 1, alive, 2 of 3 wounds remaining/);
    await dialog.getByRole('button', { name: 'Done' }).click();

    await expect(casualtyButton(page)).toHaveText('10/10 alive');
    await page.reload();
    await casualtyButton(page).click();
    const restored = page.getByRole('dialog', { name: 'Boyz' }).getByTestId('battle-model').filter({ hasText: 'Nob 1' });
    await expect(restored).toHaveAccessibleName(/Nob 1, alive, 2 of 3 wounds remaining/);
    await clock.click();
    await expect(history.locator('li strong')).toHaveText([
      '−1 W', '+2 W', '−2 W', '+4 W · 4 revived', '−4 W · 4 killed'
    ]);
    await expect(history.locator('li').first()).toContainText('Nob 1 3 → 2');
    await page.keyboard.press('Escape');
    await expect(dialog.getByRole('button', { name: 'Nob 1 wound 3 lost' })).toBeVisible();
    await page.getByRole('dialog', { name: 'Boyz' }).getByRole('button', { name: 'Done' }).click();
    await expect(page).toHaveURL(rosterBaseUrl);
  });

  test('grid flows across battlefield roles and list restores headings', async ({ page }) => {
    const roster = await createRoster(page, { factionLabel: 'Orks' });
    await page.getByTestId('add-units-button').click();
    for (const name of ['Warboss', 'Boyz']) {
      await page.getByTestId('datasheet-search').fill(name);
      await page.getByTestId('add-datasheet-' + name.toLowerCase()).click();
    }
    await page.getByRole('button', { name: /Review Selection/i }).click();
    await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
    await expect(page).toHaveURL(roster.rosterEditUrl);
    const warboss = page.getByTestId('roster-unit-card-warboss');
    const boyz = page.getByTestId('roster-unit-card-boyz');
    for (const path of [roster.rosterEditUrl, roster.rosterBaseUrl]) {
      await page.goto(path);
      await expect(warboss).toBeVisible();
      const headings = page.locator('.roster-role h2.type-section');
      await expect(headings).toHaveCount(2);
      await page.getByRole('button', { name: 'Grid view' }).click();
      await expect(headings.first()).toBeHidden();
      await page.getByRole('button', { name: 'Grid settings' }).click();
      const dialog = page.getByRole('dialog', { name: 'Grid settings' });
      await dialog.getByRole('button', { name: '2 per row' }).click();
      await dialog.getByLabel('Show thumbnails').uncheck();
      await page.keyboard.press('Escape');
      await expect(dialog).toBeHidden();
      await expect(warboss.locator('.unit-thumbnail').first()).toBeHidden();
      const grid = page.locator('.roster-tiles');
      expect(await grid.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
      if (page.viewportSize()!.width >= 1000) {
        expect((await warboss.boundingBox())!.y).toBe((await boyz.boundingBox())!.y);
      }
      await page.getByRole('button', { name: 'List view' }).click();
      await expect(headings.first()).toBeVisible();
    }
  });

  test('duplicates a configured card from Quick nav without copying casualties', async ({ page }) => {
    const { rosterBaseUrl } = await addBoyz(page, true);
    await casualtyButton(page).click();
    const dialog = page.getByRole('dialog', { name: 'Boyz', exact: true });
    await dialog.getByRole('button', { name: /^Boy 4, alive/ }).click();
    await dialog.getByRole('button', { name: 'Done' }).click();
    await page.getByRole('button', { name: 'Quick nav', exact: true }).click();
    const picker = page.getByRole('group', { name: 'Quick nav units' });
    await picker.getByRole('button', { name: 'Boyz, 9/10 alive' }).click();
    const saved = page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/api' + new URL(rosterBaseUrl).pathname &&
      response.request().method() === 'PUT'
    );
    await page.getByRole('button', { name: 'Duplicate Boyz', exact: true }).press('Enter');
    await expect(page.getByTestId('unit-sheet')).toHaveCount(0);
    const response = await saved;
    expect(response.ok()).toBe(true);
    const { units } = response.request().postDataJSON();
    expect(units).toHaveLength(2);
    expect(units[1].id).not.toBe(units[0].id);
    expect(units[1].selectedWargear).toEqual(units[0].selectedWargear);
    await page.getByRole('button', { name: 'Back to quick nav' }).click();
    await page.reload();
    await expect(picker.getByRole('button', { name: 'Boyz #1, 9/10 alive' })).toBeVisible();
    await picker.getByRole('button', { name: 'Boyz #2, 10/10 alive' }).click();
    await expect(page.getByTestId('attack-summary')).toContainText('Big Shoota');
    await page.getByRole('button', { name: 'Back to quick nav' }).click();
    await page.getByRole('button', { name: 'List view' }).click();
    await expect(page.getByRole('button', { name: 'More actions for Boyz', exact: true })).toHaveCount(2);
  });

  test('removes only the confirmed character from its quick nav card', async ({ page }) => {
    const roster = await createRoster(page, { factionLabel: 'Orks' });
    await page.getByTestId('add-units-button').click();
    await page.getByTestId('datasheet-search').fill('Warboss');
    const warboss = page.getByTestId('add-datasheet-warboss');
    await warboss.click();
    await warboss.click();
    await page.getByRole('button', { name: /Review Selection/i }).click();
    await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
    await expect(page).toHaveURL(roster.rosterEditUrl);
    await page.goto(roster.rosterBaseUrl);

    const cards = page.getByTestId('roster-unit-card-warboss');
    const survivorId = (await cards.first().getAttribute('id'))!;
    await expect(cards.getByRole('button', { name: 'More actions for Warboss', exact: true })).toHaveCount(2);
    await page.getByRole('button', { name: 'Quick nav', exact: true }).click();
    const picker = page.getByRole('group', { name: 'Quick nav units' });
    await picker.getByRole('button', { name: /^Warboss #2,/ }).click();
    const preview = page.getByRole('dialog', { name: 'Warboss #2', exact: true });
    const trash = preview.getByRole('button', { name: 'Remove Warboss from roster' });

    page.once('dialog', async (dialog) => {
      expect(dialog.message()).toBe('Remove "Warboss #2" from this roster?');
      await dialog.dismiss();
    });
    await trash.click();
    await expect(preview).toBeVisible();
    await expect(page.getByTestId('unit-sheet')).toHaveCount(0);

    const saved = page.waitForResponse((response) =>
      new URL(response.url()).pathname === `/api${new URL(roster.rosterBaseUrl).pathname}` &&
      response.request().method() === 'PUT'
    );
    page.once('dialog', (dialog) => dialog.accept());
    await trash.press('Enter');
    await expect(preview).toBeHidden();
    await expect(page).toHaveURL(/\?view=quick$/);
    await expect(picker.getByRole('button')).toHaveCount(1);
    await expect(picker.locator(`#quick-${survivorId.slice('unit-'.length)}`)).toBeFocused();
    expect((await saved).ok()).toBe(true);

    await page.reload();
    await expect(picker.getByRole('button')).toHaveCount(1);
    await page.getByRole('button', { name: 'List view' }).click();
    await expect(cards).toHaveCount(1);
    await expect(cards).toHaveAttribute('id', survivorId);
  });

  test('quick nav follows the selected Boyz through casualties, editing and Back', async ({ page }) => {
    const roster = await createRoster(page, { factionLabel: 'Orks' });
    await page.getByTestId('add-units-button').click();
    await page.getByTestId('datasheet-search').fill('Boyz');
    const boyz = page.getByTestId('add-datasheet-boyz');
    await boyz.click();
    await boyz.click();
    await page.getByRole('button', { name: /Review Selection/i }).click();
    await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
    await expect(page).toHaveURL(roster.rosterEditUrl);
    await page.goto(roster.rosterBaseUrl);

    const switcher = page.getByRole('group', { name: 'Card layout' });
    const quickNav = switcher.getByRole('button', { name: 'Quick nav', exact: true });
    await quickNav.click();
    await expect(quickNav).toHaveAttribute('aria-pressed', 'true');
    const picker = page.getByRole('group', { name: 'Quick nav units' });
    const first = picker.getByRole('button', { name: 'Boyz #1, 10/10 alive' });
    const second = picker.getByRole('button', { name: /^Boyz #2,/ });
    await expect(first).toBeVisible();
    await expect(second).toHaveAccessibleName('Boyz #2, 10/10 alive');
    await expect(second.locator('[data-unit-symbol], [data-glyph]').first()).toBeVisible();
    await expect(page.getByTestId('roster-unit-card-boyz')).toHaveCount(0);
    expect(await second.evaluate((el) => el.clientHeight >= 44 && el.clientWidth >= 44)).toBe(true);

    const gridSettings = page.getByRole('button', { name: 'Quick view settings' });
    await expect(switcher.getByRole('button', { name: 'Quick view settings' })).toHaveCount(0);
    expect(await gridSettings.evaluate(button => {
      const group = button.parentElement!.querySelector('[role="group"]')!;
      const left = button.getBoundingClientRect();
      const right = group.getBoundingClientRect();
      return left.right < right.left && right.left - left.right <= 16 && left.bottom > right.top;
    })).toBe(true);
    await gridSettings.click();
    const settings = page.getByRole('dialog', { name: 'Quick view settings' });
    await settings.getByRole('button', { name: '2 per row' }).click();
    await settings.getByRole('checkbox', { name: 'Show thumbnails' }).check();
    await settings.getByRole('checkbox', { name: 'Show icons' }).uncheck();
    await settings.getByRole('button', { name: 'Done' }).click();
    await expect(gridSettings).toBeFocused();
    await expect(second.locator('[data-unit-symbol], [data-glyph]')).toHaveCount(0);
    await expect(second.locator('img')).toBeVisible();
    await expect.poll(() => picker.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2);
    expect(await picker.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);

    await second.press('Enter');
    const preview = page.getByRole('dialog', { name: 'Boyz #2', exact: true });
    const card = preview.getByTestId('roster-unit-card-boyz');
    await expect(card.getByTestId('attack-summary')).toBeVisible();
    const header = preview.locator('header').first();
    for (const [role, name] of [
      ['button', 'Back to quick nav'], ['button', 'Unit sheet for Boyz'],
      ['link', 'Edit Boyz'], ['button', 'Duplicate Boyz'], ['button', 'Remove Boyz from roster']
    ] as const) {
      const action = header.getByRole(role, { name, exact: true });
      await expect(action).toBeInViewport({ ratio: 1 });
      await expect(action).toHaveText('');
      const bounds = (await action.boundingBox())!;
      expect(bounds.width).toBeGreaterThanOrEqual(44);
      expect(bounds.height).toBeGreaterThanOrEqual(44);
    }
    const composition = (await card.getByTestId('attack-model-roles').boundingBox())!;
    const waaagh = card.getByRole('button', { name: 'Waaagh!', exact: true });
    const rule = (await waaagh.boundingBox())!;
    expect(rule.x).toBeGreaterThanOrEqual(composition.x + composition.width - 1);
    expect(rule.y).toBeLessThan(composition.y + composition.height);
    const pager = preview.getByRole('navigation', { name: 'Quick nav units' });
    await expect(pager.getByRole('button', { name: 'Previous' })).toBeInViewport({ ratio: 1 });
    await expect(pager.getByRole('button', { name: 'Next' })).toBeInViewport({ ratio: 1 });
    const [drawerBounds, pagerBounds] = await Promise.all([preview.boundingBox(), pager.boundingBox()]);
    expect(drawerBounds!.y).toBeCloseTo(16, 0);
    expect(page.viewportSize()!.height - (pagerBounds!.y + pagerBounds!.height)).toBeCloseTo(16, 0);

    const casualties = page.getByRole('dialog', { name: 'Boyz', exact: true });
    await card.getByTestId('casualties').click();
    await casualties.getByTestId('battle-model').first().click();
    await casualties.getByRole('button', { name: 'Done' }).click();
    await expect(card.getByTestId('casualties')).toContainText('9/10 alive');
    await preview.getByRole('button', { name: 'Back to quick nav' }).click();
    await expect(second).toBeFocused();
    await expect(second).toHaveAccessibleName('Boyz #2, 9/10 alive');
    await expect(first).toBeVisible();

    await second.click();
    await header.getByRole('link', { name: 'Edit Boyz' }).click();
    await expect(page.getByTestId('edit-unit-form')).toBeVisible();
    await page.reload();
    await page.getByTestId('cancel-button').click();
    await expect(preview).toBeVisible();
    const openSheet = header.getByRole('button', { name: 'Unit sheet for Boyz' });
    await openSheet.click();
    const sheet = page.getByTestId('unit-sheet');
    await expect(sheet).toHaveAccessibleName('Boyz #2');
    await expect(sheet.getByRole('status').first()).toContainText('9/10 alive');
    await page.reload();
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: 'All dead' }).click();
    await page.goBack();
    await expect(openSheet).toBeFocused();
    await expect(card.getByTestId('casualties')).toContainText('0/10 alive');
    await page.goBack();
    await expect(second).toBeFocused();
    await expect(second).toHaveAccessibleName('Boyz #2, 0/10 alive');
    await expect(first).toBeVisible();

    await second.click();
    await card.getByTestId('casualties').click();
    await casualties.getByRole('button', { name: 'All alive' }).click();
    await casualties.getByRole('button', { name: 'Done' }).click();
    await expect(card.getByTestId('casualties')).toContainText('10/10 alive');
    await page.keyboard.press('Escape');
    await expect(second).toBeFocused();
    await expect(second).toHaveAccessibleName('Boyz #2, 10/10 alive');
    await switcher.getByRole('button', { name: 'List view' }).click();
    await expect(page.getByTestId('roster-unit-card-boyz')).toHaveCount(2);
    await expect(picker).toHaveCount(0);
    await expect(quickNav).toHaveAttribute('aria-pressed', 'false');
  });

  test('shows a Big Shoota crop and the equipped Boy in the unit sheet references', async ({ page }) => {
    await addBoyz(page, true);
    const card = page.getByTestId('roster-unit-card-boyz');
    await card.getByRole('button', { name: /Unit sheet for/ }).click();
    const summary = page.getByTestId('unit-sheet').getByTestId('attack-summary');

    await summary.getByRole('button', { name: 'Ranged weapon icon, Big Shoota' }).click();
    const weapon = page.getByRole('dialog', { name: 'Ranged weapon icon', exact: true });
    const weaponPhoto = weapon.getByRole('img', { name: 'Big Shoota', exact: true });
    await expect(weaponPhoto).toBeVisible();
    await expect.poll(() => weaponPhoto.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    const weaponCrop = await weaponPhoto.getAttribute('style');
    await expect(weapon).toContainText('Rapid Fire');
    await page.keyboard.press('Escape');
    await expect(weapon).toBeHidden();

    await page.setViewportSize({ width: 390, height: 844 });
    await summary.getByRole('button', { name: 'Boy, ×1, Big Shoota', exact: true }).click();
    const bearer = page.getByRole('dialog', { name: 'Boy', exact: true });
    const modelPhoto = bearer.getByRole('img', { name: 'Boy with Big Shoota', exact: true });
    await expect(modelPhoto).toBeVisible();
    await expect(modelPhoto).not.toHaveAttribute('style', weaponCrop!);
    await expect(bearer).toContainText('1 surviving model carries 1 copy of this weapon.');
    await page.keyboard.press('Escape');

    await summary.getByRole('button', { name: 'Boy, Boyz', exact: true }).click();
    await expect(bearer.getByRole('img', { name: 'Boy', exact: true })).toBeVisible();
  });

  test('remembers the dice-first layout on roster cards and unit sheets', async ({ page }) => {
    const { rosterBaseUrl } = await addBoyz(page);
    const card = page.getByTestId('roster-unit-card-beast-snagga-boyz');
    const headers = card.locator('.attack-row.type-label');
    await expect(headers.first().locator(':scope > *')).toHaveText(['Ranged', 'Dice', 'Hit', 'S']);

    await page.goto('/settings');
    const toggle = page.getByRole('switch', { name: 'Dice first' });
    await expect(toggle).not.toBeChecked();
    await toggle.press('Space');
    await expect(toggle).toBeChecked();
    await page.reload();
    await expect(toggle).toBeChecked();

    await page.goto(rosterBaseUrl);
    await expect(headers.first().locator(':scope > *')).toHaveText(['Dice', 'Hit', 'S', 'Ranged']);
    await card.getByRole('button', { name: /Unit sheet for/ }).click();
    const sheet = page.getByTestId('unit-sheet').getByTestId('attack-summary');
    for (const width of [1280, 390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await expect(sheet.locator('.attack-row.type-label').last().locator(':scope > *')).toHaveText(
        ['Dice', 'Hit', 'S', 'Melee']
      );
      const rows = sheet.locator('.attack-row:not(.type-label)');
      expect(await rows.count()).toBeGreaterThan(1);
      expect(
        await rows.evaluateAll((rows) =>
          rows.every((row) => {
            const [dice, hit, strength, details] = [...row.children].map((cell) =>
              cell.getBoundingClientRect()
            );
            return (
              dice.right < hit.left &&
              hit.right < strength.left &&
              strength.right < details.left &&
              details.right <= row.getBoundingClientRect().right
            );
          })
        )
      ).toBe(true);
      const profiles = sheet.getByRole('group', { name: 'Choppa', exact: true });
      const heading = (await profiles.locator('.attack-profile-heading').boundingBox())!;
      const details = (await profiles.locator('.attack-weapon').first().boundingBox())!;
      expect(heading.x).toBeCloseTo(details.x, 0);
    }

    await page.goto('/settings');
    await toggle.press('Space');
    await expect(toggle).not.toBeChecked();
    await page.goto(rosterBaseUrl);
    await expect(headers.first().locator(':scope > *')).toHaveText(['Ranged', 'Dice', 'Hit', 'S']);
  });

  test('remembers one range format across roster cards, the key and the unit sheet', async ({
    page
  }) => {
    const { rosterBaseUrl } = await addBoyz(page);
    const card = page.getByTestId('roster-unit-card-beast-snagga-boyz');
    const gunRow = card.locator('.attack-row').filter({ hasText: /Thump Gun/i });
    const choppaProfiles = card.getByRole('group', { name: 'Choppa', exact: true });
    await expect(gunRow.getByRole('button', { name: /^Strength,/ })).toHaveText('6');
    await expect(choppaProfiles.getByRole('button', { name: /^Strength,/ })).toHaveText(['5', '6']);
    const range = card.getByRole('button', { name: /^Range.*18 inches/i });
    const barPaths = range.locator('.range-bars path');
    await expect(barPaths).toHaveCount(2);
    await expect(barPaths.nth(0)).toHaveAttribute('d', /^M4 [\d.]+h16$/);
    await expect(barPaths.nth(1)).toHaveAttribute('d', /^M12 [\d.]+h8$/);
    expect(
      await range.locator('svg').evaluate((svg) => {
        const head = svg.querySelector('path')!;
        const [full, half] = svg.querySelectorAll<SVGPathElement>('.range-bars path');
        const strokeWidth = (path: SVGPathElement) => parseFloat(getComputedStyle(path).strokeWidth);
        const top = (path: SVGPathElement) => path.getBBox().y - strokeWidth(path) / 2;
        const bottom = (path: SVGPathElement) =>
          path.getBBox().y + path.getBBox().height + strokeWidth(path) / 2;
        return (
          strokeWidth(half) > strokeWidth(head) &&
          top(full) - bottom(head) >= 3 &&
          top(half) - bottom(full) >= 2
        );
      })
    ).toBe(true);
    await expect(range).not.toContainText('18″');

    await page.goto('/settings');
    const bars = page.getByRole('radio', { name: 'Bars' });
    const inches = page.getByRole('radio', { name: 'Inches' });
    await expect(bars).toBeChecked();
    await page.locator('label').filter({ has: inches }).click();
    await expect(inches).toBeChecked();
    await page.reload();
    await expect(inches).toBeChecked();

    await page.goto(rosterBaseUrl);
    await expect(range).toHaveText('18″');
    await expect(card.locator('.range-bars')).toHaveCount(0);
    const key = page.getByTestId('weapon-key');
    await key.locator('summary').click();
    for (const bonus of [1, 2, 4]) {
      const rapid = key.getByRole('img', { name: `18 inches · Rapid Fire ${bonus}` });
      await expect(rapid).toHaveText('18″');
      const branches = rapid.locator('.range-effects path');
      await expect(branches).toHaveCount(bonus);
      expect(await branches.evaluateAll((paths) => paths.map((path) => {
        const { x, y } = (path as SVGPathElement).getBBox();
        return [x < 12 ? 'left' : 'right', y];
      }))).toEqual([
        ['right', 20],
        ['left', 20],
        ['right', 27],
        ['left', 27]
      ].slice(0, bonus));
    }
    const largeBonus = key.getByRole('img', { name: '18 inches · Rapid Fire 5' });
    await expect(largeBonus).toHaveText('18″+5');
    await expect(largeBonus.locator('.range-effects path')).toHaveCount(0);
    await expect(key.locator('.range-bars')).toHaveCount(0);
    await card.getByRole('button', { name: /Unit sheet for/ }).click();
    const sheet = page.getByTestId('unit-sheet').getByTestId('attack-summary');
    await expect(sheet.getByRole('button', { name: /^Range.*18 inches/i })).toHaveText('18″');
    await expect(sheet.locator('.range-bars')).toHaveCount(0);
    await expect(
      sheet.getByRole('group', { name: 'Choppa', exact: true }).getByRole('button', { name: /^Strength,/ })
    ).toHaveText(['5', '6']);

    await page.goto('/settings');
    await page.locator('label').filter({ has: bars }).click();
    await expect(bars).toBeChecked();
    await page.goto(rosterBaseUrl);
    await expect(barPaths).toHaveCount(2);
    await expect(range).not.toContainText('18″');
    await key.locator('summary').click();
    const examples = [
      { label: '6″', full: 0, half: 1 },
      { label: '12″', full: 1, half: 0 },
      { label: '18″', full: 1, half: 1 },
      { label: '24″', full: 2, half: 0 }
    ];
    for (const { label, full, half } of examples) {
      const example = key.locator('.weapon-key-ranges').getByText(label);
      await expect(example).toBeVisible();
      await expect(example.locator('.range-bars path[d^="M4 "][d$="h16"]')).toHaveCount(full);
      await expect(example.locator('.range-bars path[d^="M12 "][d$="h8"]')).toHaveCount(half);
    }
  });

  test('shows surviving sources, the weapon key and a deep-linked unit sheet in grid view', async ({
    page
  }) => {
    const { rosterBaseUrl } = await addBoyz(page);
    const key = page.getByTestId('weapon-key');
    await key.locator('summary').click();
    await expect(key.getByRole('img', { name: /Rapid Fire 2/ })).toBeVisible();
    await expect(key.getByRole('img', { name: /Blast/ })).toBeVisible();
    await expect(key.getByRole('img', { name: /Torrent/ })).toBeVisible();
    for (const effect of [/Torrent/, /Rapid Fire 2/]) {
      const arrow = key.getByRole('img', { name: effect }).locator('svg');
      expect(
        await arrow.evaluate((svg) => {
          const box = svg.getBoundingClientRect();
          const midpoint = box.top + box.height / 2;
          const head = svg.querySelector('path')!.getBoundingClientRect();
          const bars = svg.querySelector('.range-bars')!.getBoundingClientRect();
          const marks = svg.querySelector('.range-effects')!.getBoundingClientRect();
          return (
            bars.width > 0 &&
            marks.height > 0 &&
            bars.bottom < midpoint &&
            marks.top > midpoint &&
            Math.abs((bars.top - head.bottom) - (marks.top - bars.bottom)) < 0.5
          );
        })
      ).toBe(true);
    }
    await key.locator('summary').click();
    const card = page.getByTestId('roster-unit-card-beast-snagga-boyz');
    if (page.viewportSize()!.width >= 1000) {
      await page.setViewportSize({ width: 1920, height: 900 });
    }
    for (const name of ['List view', 'Grid view']) {
      await page.getByRole('button', { name }).click();
      const rows = card.locator('.attack-row:not(.type-label)');
      await expect(rows.first()).toBeVisible();
      await expect(card.getByTitle('Strength', { exact: true })).toHaveCount(2);
      const spacing = await rows.evaluateAll((rows) =>
        rows.map((row) => {
          const header = row.closest('.attack-group')!.querySelector('.type-label')!;
          const details = [...row.querySelectorAll('.attack-weapon > *')];
          const end = Math.max(...details.map((detail) => detail.getBoundingClientRect().right));
          const dice = row.children[1].getBoundingClientRect();
          const hit = row.children[2].getBoundingClientRect();
          return {
            gap: dice.left - end,
            diceOffset: dice.right - header.children[1].getBoundingClientRect().right,
            hitOffset: hit.right - header.children[2].getBoundingClientRect().right,
            strengthOffset:
              row.children[3].getBoundingClientRect().right -
              header.children[3].getBoundingClientRect().right
          };
        })
      );
      for (const { gap, diceOffset, hitOffset, strengthOffset } of spacing) {
        expect(gap, name).toBeGreaterThan(0);
        expect(gap, name).toBeLessThan(200);
        expect(Math.abs(diceOffset), name).toBeLessThan(2);
        expect(Math.abs(hitOffset), name).toBeLessThan(2);
        expect(Math.abs(strengthOffset), name).toBeLessThan(2);
      }
    }
    const profiles = card.getByRole('group', { name: 'Choppa', exact: true });
    await expect(profiles.getByText('Choose 1')).toHaveCount(1);
    const groupedGlyph = profiles.locator('.attack-profile-heading [data-weapon-symbol="group"]');
    await expect(groupedGlyph).toBeVisible();
    await expect(groupedGlyph.locator('[data-weapon-glyph][aria-hidden="true"]')).toHaveCount(3);
    await expect(profiles.locator('.attack-row [data-weapon-glyph]')).toHaveCount(0);
    await expect(profiles.getByRole('button', { name: /Beast Snagga Boy.*9/ })).toHaveCount(1);
    await expect(profiles.locator('.attack-row .attack-name')).toHaveText(['Standard', 'Hunter']);
    const choppa = profiles.locator('.attack-row').filter({ hasText: 'Standard' });
    await expect
      .poll(() =>
        profiles.evaluate((group) => {
          const heading = group.querySelector('.attack-profile-heading')!.getBoundingClientRect();
          return [...group.querySelectorAll('.attack-row .attack-name')].every(
            (name) => name.getBoundingClientRect().left >= heading.left + 16
          );
        })
      )
      .toBe(true);
    await expect(choppa).toContainText('AP −1');
    await expect(profiles).not.toContainText('OR A');
    await expect(choppa).not.toContainText('D 1');
    const gun = card.locator('.attack-row').filter({ hasText: /Thump Gun/i });
    await expect(gun.getByRole('button', { name: /^Range.*18 inches/i })).toBeVisible();
    await expect(gun).toContainText('D 2');
    await expect(gun).not.toContainText('AP 0');
    await expect.poll(() => card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

    const open = card.getByRole('button', { name: /Unit sheet for/ });
    await expect
      .poll(() =>
        card.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const photo = el.querySelector('[data-testid="unit-photo"]')?.getBoundingClientRect();
          const actions = [...el.querySelectorAll('.battle-actions button')];
          return (
            (!photo || photo.width < box.width / 2) &&
            actions.length === 3 &&
            actions.some((button) => button.getAttribute('aria-label')?.startsWith('Walkthrough for ')) &&
            actions.every((button) => {
              const bounds = button.getBoundingClientRect();
              return bounds.left >= box.left && bounds.right <= box.right;
            })
          );
        })
      )
      .toBe(true);
    await open.press('Enter');
    const sheet = page.getByTestId('unit-sheet');
    await expect(sheet).toBeVisible();
    await expect(page).toHaveURL(/\?unit=[a-z0-9-]+$/i);
    const directLink = page.url();
    await expect(sheet.getByTestId('roster-unit-profile')).toBeVisible();
    const selectedWargear = sheet.getByTestId('roster-unit-selected-wargear');
    const table = selectedWargear.getByRole('table');
    await expect(table).toBeVisible();
    const attacks = sheet.getByRole('region', { name: 'Weapons and attacks' });
    const rules = sheet.getByRole('region', { name: 'Unit rules' });
    const viewport = page.viewportSize()!;
    await page.setViewportSize({ width: 1920, height: 900 });
    const wideAttacks = (await attacks.boundingBox())!;
    const wideRules = (await rules.boundingBox())!;
    expect(wideRules.y).toBeCloseTo(wideAttacks.y, 0);
    expect(wideRules.x).toBeGreaterThanOrEqual(wideAttacks.x + wideAttacks.width);
    expect((await table.boundingBox())!.width).toBeLessThan(600);
    for (const width of [1024, 360]) {
      await page.setViewportSize({ width, height: 844 });
      const stackedAttacks = (await attacks.boundingBox())!;
      const stackedRules = (await rules.boundingBox())!;
      expect(stackedRules.x).toBeCloseTo(stackedAttacks.x, 0);
      expect(stackedRules.y).toBeGreaterThanOrEqual(stackedAttacks.y + stackedAttacks.height);
    }
    expect(
      await selectedWargear.evaluate((section) => section.scrollWidth <= section.clientWidth)
    ).toBe(true);
    await page.setViewportSize(viewport);
    await expect(sheet).toContainText('Beast Snagga Boy 4');
    await expect(
      sheet
        .getByTestId('attack-summary')
        .getByRole('group', { name: 'Choppa' })
        .locator('.attack-row .attack-name')
    ).toHaveText(['Standard', 'Hunter']);
    await expect
      .poll(() => sheet.locator('main').evaluate((el) => el.scrollWidth <= el.clientWidth))
      .toBe(true);
    await page.goBack();
    await expect(sheet).toHaveCount(0);
    await expect(open).toBeFocused();
    await page.goForward();
    await expect(sheet).toBeVisible();
    await page.reload();
    await expect(sheet).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(rosterBaseUrl);
    await expect(page.getByRole('button', { name: 'Grid view' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await page.goto(directLink + '&view=game#roster');
    await expect(sheet).toBeVisible();
    await sheet.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL(/\?view=game#roster$/);
    await expect(sheet).toHaveCount(0);
    await expect(open).toBeVisible();
  });

  test('opens contextual references from the roster and nested unit sheet', async ({ page }) => {
    const { rosterBaseUrl } = await addBoyz(page);
    const card = page.getByTestId('roster-unit-card-beast-snagga-boyz');
    const choppa = card
      .getByRole('group', { name: 'Choppa', exact: true })
      .locator('.attack-row')
      .filter({ hasText: 'Standard' });
    const dice = choppa.getByRole('button', { name: /^Attacks/ });
    await dice.press('Enter');
    const attacks = page.getByRole('dialog', { name: 'Attacks', exact: true });
    await expect(attacks).toBeVisible();
    await expect(attacks).toContainText(/9\s*×\s*3\s*=\s*27/);
    await page.keyboard.press('Escape');
    await expect(attacks).toBeHidden();
    await expect(dice).toBeFocused();
    await expect(page).toHaveURL(rosterBaseUrl);

    const bearer = card
      .getByRole('group', { name: 'Choppa', exact: true })
      .getByRole('button', { name: /^Beast Snagga Boy, ×9/ });
    await bearer.click();
    const model = page.getByRole('dialog', { name: 'Beast Snagga Boy', exact: true });
    await expect(model).toContainText('9 surviving models carry 9 copies');
    await page.keyboard.press('Escape');
    await expect(bearer).toBeFocused();

    await card.getByRole('button', { name: /Unit sheet for/ }).click();
    const unit = page.getByTestId('unit-sheet');
    const directLink = page.url();
    const move = unit
      .getByTestId('roster-unit-profile')
      .getByRole('button', { name: /^Move.*Beast Snagga Boy/ });
    await move.click();
    const movement = page.getByRole('dialog', { name: 'Move', exact: true });
    await expect(movement).toContainText(/6["″]/);
    await movement.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(movement).toBeHidden();
    await expect(move).toBeFocused();

    const gun = unit
      .getByTestId('attack-summary')
      .locator('.attack-row')
      .filter({ hasText: 'Thump Gun' });
    await gun.getByRole('button', { name: /^Ballistic Skill/ }).click();
    const hit = page.getByRole('dialog', { name: 'Ballistic Skill', exact: true });
    await expect(hit).toContainText('5+');
    await page.keyboard.press('Escape');
    await expect(hit).toBeHidden();
    await gun.getByRole('button', { name: /^Damage, 2/ }).click();
    const damage = page.getByRole('dialog', { name: 'Damage', exact: true });
    await expect(damage).toContainText('unsaved attack');
    await page.keyboard.press('Escape');
    await expect(unit).toBeVisible();
    await expect(page).toHaveURL(directLink);
  });

  test('explains automatic hits and Blast from a ranged wargear profile', async ({ page }) => {
    await page.goto('/faction/orks/datasheet/boyz');
    const wargear = page.locator('summary').filter({ hasText: 'Wargear & Options' });
    await expect(wargear).toBeVisible();
    if ((await wargear.locator('..').getAttribute('open')) === null) await wargear.click();
    const burna = page.getByRole('row').filter({ hasText: 'Burna' }).first();
    await burna.getByRole('button', { name: /^Automatic hits/i }).click();
    const automatic = page.getByRole('dialog', { name: 'Automatic hits', exact: true });
    await expect(automatic).toContainText(/Torrent/i);
    await expect(automatic).toContainText(/without a hit roll/i);
    await automatic.getByRole('button', { name: 'Close', exact: true }).click();
    await burna.getByRole('button', { name: /^Blast 1$/i }).click();
    await expect(page.getByRole('dialog', { name: /^Blast 1$/i })).toContainText(/five models/i);
  });

  test('toggles a model, persists it, and can reset all casualties', async ({ page }) => {
    const roster = await addBoyz(page);
    const card = page.getByTestId('roster-unit-card-beast-snagga-boyz').first();
    const summary = card.getByTestId('attack-summary');
    await expect(summary).toBeVisible();
    await expect(summary).toContainText('Thump Gun');
    const profiles = summary.getByRole('group', { name: 'Choppa', exact: true });
    const choppa = profiles.locator('.attack-row').filter({ hasText: 'Standard' });
    await expect(choppa.getByRole('button', { name: /^Attacks/ })).toHaveText('27');

    await casualtyButton(page).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const models = dialog.getByTestId('battle-model');
    await expect(models).toHaveCount(10);
    const boy4 = models.filter({ hasText: 'Beast Snagga Boy 4' });
    await expect(boy4).toHaveCount(1);
    await expect(boy4).toContainText('Thump Gun');
    const nob = dialog.getByRole('button', { name: /^Nob 1, alive/ });
    await expect(nob.locator('[data-glyph="ork-nob"]:visible')).toBeVisible();
    await expect(boy4.locator('[data-glyph="ork-snagga"]:visible')).toBeVisible();
    await expect(models.locator('.unit-thumbnail')).toHaveCount(0);
    // Clean checkouts have no photo cache. With photos, every miniature in
    // this ten-model box must have its own view into the source photograph.
    const portraits = models.locator('.battle-photo img');
    if (await portraits.count()) {
      await expect(portraits).toHaveCount(10);
      const windows = await portraits.evaluateAll((images) =>
        images.map((img) => {
          const frame = img.parentElement!.getBoundingClientRect();
          const photo = img.getBoundingClientRect();
          return photo.width > frame.width * 3 ? [img.style.left, img.style.top].join(',') : '';
        })
      );
      expect(windows).not.toContain('');
      expect(new Set(windows).size).toBe(10);
    } else {
      await expect(nob.locator('.battle-photo [data-glyph="ork-nob"]')).toBeVisible();
      await expect(boy4.locator('.battle-photo [data-glyph="ork-snagga"]')).toBeVisible();
    }
    await boy4.click();
    await expect(boy4).toHaveAttribute('aria-pressed', 'true');
    await expect(boy4.locator('.battle-skull')).toBeVisible();
    await expect(boy4.locator('[data-glyph="ork-snagga"]:visible')).toBeVisible();
    await expect(dialog).toContainText('9/10 alive');
    await dialog.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(card.getByTestId('casualties')).toContainText('9/10 alive');
    await expect(choppa.getByRole('button', { name: /^Attacks/ })).toHaveText('24');
    await expect(
      profiles.getByRole('button', { name: /Beast Snagga Boy.*8/ }).locator('[data-glyph="ork-snagga"]')
    ).toHaveCount(3);
    await expect(profiles.locator('.attack-profile-heading [data-weapon-symbol="group"] > span')).toHaveCount(3);
    await expect(card.getByTestId('roster-unit-profile')).toHaveCount(0);
    await expect(summary).not.toContainText('Thump Gun');
    await page.reload();
    await expect(
      page.getByTestId('roster-unit-card-beast-snagga-boyz').getByTestId('casualties')
    ).toContainText('9/10 alive');

    await casualtyButton(page).click();
    const resetDialog = page.getByRole('dialog');
    await boy4.click();
    await expect(boy4).toHaveAttribute('aria-pressed', 'false');
    await expect(summary).toContainText('Thump Gun');
    await resetDialog.getByRole('button', { name: 'All dead', exact: true }).click();
    await expect(resetDialog).toContainText('0/10 alive');
    // The dialog remains open at zero so a player can verify the state before closing it.
    await resetDialog.getByRole('button', { name: 'Done', exact: true }).click();
    const destroyed = page.getByTestId('destroyed-units');
    await expect(destroyed).toContainText('Beast Snagga Boyz');
    const defeatedCard = destroyed.getByTestId('roster-unit-card-beast-snagga-boyz');
    await expect(defeatedCard.getByTestId('attack-summary')).toHaveCount(0);
    await expect(defeatedCard.getByTestId('roster-unit-profile')).toHaveCount(0);

    await defeatedCard.getByTestId('casualties').click();
    const reviveDialog = page.getByRole('dialog');
    await reviveDialog.getByRole('button', { name: 'All alive', exact: true }).click();
    await reviveDialog.getByRole('button', { name: 'Done', exact: true }).click();
    const revivedCard = page.getByTestId('roster-unit-card-beast-snagga-boyz');
    await expect(revivedCard).toBeVisible();
    await expect(revivedCard.getByTestId('casualties')).toContainText('10/10 alive');
    await expect(revivedCard.getByTestId('attack-summary')).toContainText('Thump Gun');
    await expect(destroyed).toHaveCount(0);
    await casualtyButton(page).click();
    await boy4.click();
    await page.keyboard.press('Escape');
    await expect(card.getByTestId('casualties')).toBeFocused();
    page.once('dialog', (prompt) => prompt.accept());
    await page.getByRole('button', { name: 'Reset game' }).click();
    await expect(choppa.getByRole('button', { name: /^Attacks/ })).toHaveText('27');
    await expect(page).toHaveURL(roster.rosterBaseUrl);
  });

  test('edits casualties directly from the unit sheet without losing its deep link', async ({
    page
  }) => {
    const { rosterBaseUrl } = await addBoyz(page);
    const card = page.getByTestId('roster-unit-card-beast-snagga-boyz');
    await card.getByRole('button', { name: /Unit sheet for/ }).click();
    const sheet = page.getByTestId('unit-sheet');
    await expect(sheet).toBeVisible();
    const directLink = page.url();

    const thumpGunGroup = sheet.locator('.unit-sheet-model-group').filter({
      has: page.getByRole('button', { name: 'Beast Snagga Boy 4, alive' })
    });
    const gun = thumpGunGroup.locator('.unit-sheet-equipment li').filter({ hasText: 'Thump Gun' });
    await expect(gun).toBeVisible();
    await expect(gun.locator('[data-weapon-glyph="eavy-weapon"]')).toHaveAttribute(
      'aria-hidden',
      'true'
    );
    const sharedEquipment = sheet.locator('.unit-sheet-model-group').filter({
      has: page.getByRole('button', { name: 'Beast Snagga Boy 2, alive' })
    });
    await expect(sharedEquipment.getByTestId('unit-sheet-model')).toHaveCount(8);
    await expect(sharedEquipment.locator('li').filter({ hasText: 'Slugga' })).toHaveCount(1);

    expect(
      await sheet.locator('.unit-sheet-body').evaluate((body) => body.scrollWidth <= body.clientWidth)
    ).toBe(true);
    expect(
      await sheet.getByTestId('unit-sheet-model').evaluateAll((buttons) =>
        buttons.every((button) => {
          const { width, height } = button.getBoundingClientRect();
          return width >= 44 && height >= 44;
        })
      )
    ).toBe(true);

    const boy4 = sheet.getByTestId('unit-sheet-model').filter({ hasText: 'Beast Snagga Boy 4' });
    await expect(boy4).toHaveCount(1);
    await boy4.click();
    await expect(boy4).toHaveAttribute('aria-pressed', 'true');
    await expect(boy4.locator('[data-glyph="ork-snagga"]')).toBeVisible();
    await expect(
      sheet.getByRole('button', { name: 'Nob 1, alive' }).locator('[data-glyph="ork-nob"]')
    ).toBeVisible();
    await expect(sheet).toContainText('9/10 alive');
    await expect(sheet.getByTestId('attack-summary')).not.toContainText('Thump Gun');
    await expect(page).toHaveURL(directLink);

    await expect(sheet.getByRole('button', { name: 'All dead', exact: true })).toBeVisible();
    await expect(sheet.getByRole('button', { name: 'All alive', exact: true })).toBeVisible();
    await sheet.getByRole('button', { name: 'All dead', exact: true }).click();
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('0/10 alive');
    await expect(page).toHaveURL(directLink);
    await sheet.getByRole('button', { name: 'All alive', exact: true }).click();
    await expect(sheet).toBeVisible();
    await expect(sheet).toContainText('10/10 alive');
    await expect(sheet.getByTestId('attack-summary')).toContainText('Thump Gun');
    await expect(page).toHaveURL(directLink);

    await boy4.click();
    await expect(sheet).toContainText('9/10 alive');
    await sheet.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(page).toHaveURL(rosterBaseUrl);
    await expect(
      page.getByTestId('roster-unit-card-beast-snagga-boyz').getByTestId('casualties')
    ).toContainText('9/10 alive');

    await page
      .getByTestId('roster-unit-card-beast-snagga-boyz')
      .getByRole('button', { name: /Unit sheet for/ })
      .click();
    const restoredSheet = page.getByTestId('unit-sheet');
    await restoredSheet.getByRole('button', { name: 'All alive', exact: true }).click();
    await expect(restoredSheet).toContainText('10/10 alive');
    await restoredSheet.getByRole('button', { name: 'Back', exact: true }).click();
    await expect(
      page.getByTestId('roster-unit-card-beast-snagga-boyz').getByTestId('casualties')
    ).toContainText('10/10 alive');
  });
});
