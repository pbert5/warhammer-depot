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
  const assign = page.getByLabel('Assign to');
  await assign.selectOption({ label: 'Beast Snagga Boy 4' });
  await page.getByRole('button', { name: 'Increase Thump Gun' }).click();
  await page.getByTestId('save-button').click();
  await expect(page).toHaveURL(/\/rosters\/[a-z0-9-]+\/edit#unit-[a-z0-9-]+$/i);
  await page.getByTestId('view-roster-button').click();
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

  test('shows surviving sources, the weapon key and a deep-linked unit sheet in grid view', async ({
    page
  }) => {
    const { rosterBaseUrl } = await addBoyz(page);
    const key = page.getByTestId('weapon-key');
    await key.locator('summary').click();
    await expect(key.getByRole('img', { name: /Rapid Fire 2/ })).toBeVisible();
    await expect(key.getByRole('img', { name: /Blast/ })).toBeVisible();
    await expect(key.getByRole('img', { name: /Torrent/ })).toBeVisible();
    await key.locator('summary').click();
    await page.getByRole('button', { name: 'Grid view' }).click();
    const card = page.getByTestId('roster-unit-card-beast-snagga-boyz');
    const choppa = card.locator('.attack-row').filter({ hasText: /Choppa - Standard/i });
    await expect(choppa.getByRole('img', { name: 'Beast Snagga Boy ×9' })).toBeVisible();
    await expect(choppa).toContainText('AP −1');
    await expect(choppa).toContainText('OR');
    await expect(choppa).not.toContainText('D 1');
    const gun = card.locator('.attack-row').filter({ hasText: /Thump Gun/i });
    await expect(gun.getByRole('img', { name: '18 inches' })).toBeVisible();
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
    await expect(sheet.getByTestId('roster-unit-selected-wargear')).toBeVisible();
    await expect(sheet).toContainText('Beast Snagga Boy 4');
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

  test('toggles a model, persists it, and can reset all casualties', async ({ page }) => {
    const roster = await addBoyz(page);
    const card = page.getByTestId('roster-unit-card-beast-snagga-boyz').first();
    const summary = card.getByTestId('attack-summary');
    await expect(summary).toBeVisible();
    await expect(summary).toContainText('Thump Gun');
    const choppa = summary.locator('.attack-row').filter({ hasText: /Choppa - Standard/i });
    await expect(choppa.locator('strong')).toHaveText('27');

    await casualtyButton(page).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const models = dialog.getByTestId('battle-model');
    await expect(models).toHaveCount(10);
    const boy4 = models.filter({ hasText: 'Beast Snagga Boy 4' });
    await expect(boy4).toHaveCount(1);
    await expect(boy4).toContainText('Thump Gun');
    await boy4.click();
    await expect(boy4).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog).toContainText('9/10 alive');
    await dialog.getByRole('button', { name: 'Done', exact: true }).click();

    await expect(card.getByTestId('casualties')).toContainText('9/10 alive');
    await expect(choppa.locator('strong')).toHaveText('24');
    await expect(choppa.getByRole('img', { name: 'Beast Snagga Boy ×8' })).toBeVisible();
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
    await expect(choppa.locator('strong')).toHaveText('27');
    await expect(page).toHaveURL(roster.rosterBaseUrl);
  });
});
