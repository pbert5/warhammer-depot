import { test, expect, type Page } from './fixtures';
import { resetClientState, createRoster } from './utils';

const addBoyz = async (page: Page) => {
  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await page.getByTestId('add-units-button').click();
  await expect(page.getByTestId('datasheet-search')).toBeVisible({ timeout: 60000 });
  await page.getByTestId('datasheet-search').fill('Beast Snagga Boyz');
  await page.getByTestId('add-datasheet-beast-snagga-boyz').click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(roster.rosterEditUrl);

  await page.getByTestId('roster-unit-card-beast-snagga-boyz').click();
  await expect(page.getByTestId('edit-unit-form')).toBeVisible();
  const equipped = page.getByTestId('equipped-models');
  await expect(equipped.locator('[data-glyph="ork-nob"]')).toBeVisible();
  await expect(equipped.locator('[data-glyph="ork-snagga"]')).toBeVisible();
  const assign = page.getByLabel('Assign to');
  await assign.selectOption({ label: 'Beast Snagga Boy 4' });
  await page.getByRole('button', { name: 'Increase Thump Gun' }).click();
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

const casualtyButton = (page: Page) =>
  page
    .getByTestId('casualties')
    .filter({ hasText: /\d+\/\d+ alive/i })
    .first();

test.describe('Roster casualties and attack summary', () => {
  test.beforeEach(async ({ page }) => {
    await resetClientState(page);
  });

  test('remembers one range format across roster cards, the key and the unit sheet', async ({
    page
  }) => {
    const { rosterBaseUrl } = await addBoyz(page);
    const card = page.getByTestId('roster-unit-card-beast-snagga-boyz');
    const gunRow = card.locator('.attack-row').filter({ hasText: /Thump Gun/i });
    const choppaProfiles = card.getByRole('group', { name: 'Choppa', exact: true });
    await expect(gunRow.locator(':scope > :last-child')).toHaveText('6');
    await expect(choppaProfiles.locator('.attack-row > :last-child')).toHaveText(['5', '6']);
    const range = card.getByRole('button', { name: /^Range.*18 inches/i });
    const barPaths = range.locator('.range-bars path');
    await expect(barPaths).toHaveCount(2);
    await expect(barPaths.nth(0)).toHaveAttribute('d', /^M7 \d+h10$/);
    await expect(barPaths.nth(1)).toHaveAttribute('d', /^M12 \d+h5$/);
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
    const rapid = key.getByRole('img', { name: /Rapid Fire 2/ });
    await expect(rapid).toHaveText('18″+2');
    await expect(rapid.locator('.range-effects path')).toHaveCount(1);
    await expect(key.locator('.range-bars')).toHaveCount(0);
    await card.getByRole('button', { name: /Unit sheet for/ }).click();
    const sheet = page.getByTestId('unit-sheet').getByTestId('attack-summary');
    await expect(sheet.getByRole('button', { name: /^Range.*18 inches/i })).toHaveText('18″');
    await expect(sheet.locator('.range-bars')).toHaveCount(0);
    await expect(
      sheet.getByRole('group', { name: 'Choppa', exact: true }).locator('.attack-row > :last-child')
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
      await expect(example.locator('.range-bars path[d^="M7 "][d$="h10"]')).toHaveCount(full);
      await expect(example.locator('.range-bars path[d^="M12 "][d$="h5"]')).toHaveCount(half);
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
          const bars = svg.querySelector('.range-bars')!.getBoundingClientRect();
          const marks = svg.querySelector('.range-effects')!.getBoundingClientRect();
          return (
            bars.width > 0 && marks.height > 0 && bars.bottom < midpoint && marks.top > midpoint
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
    const glyph = profiles.locator('[data-weapon-glyph]');
    await expect(glyph).toHaveCount(1);
    await expect(profiles.locator('.attack-profile-heading [data-weapon-glyph]')).toBeVisible();
    await expect(glyph).toHaveAttribute('aria-hidden', 'true');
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
            actions.length === 2 &&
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
    const viewport = page.viewportSize()!;
    expect((await table.boundingBox())!.width).toBeLessThan(600);
    await page.setViewportSize({ width: 360, height: 844 });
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
    ).toBeVisible();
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
