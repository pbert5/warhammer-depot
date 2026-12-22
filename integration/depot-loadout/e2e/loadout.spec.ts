import { test, expect } from './fixtures';
import { resetClientState, createRoster } from './utils';

const addBeastSnaggaBoyz = async (page: Parameters<typeof test>[0]['page']) => {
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
  return roster;
};

const expectNoHorizontalOverflow = async (page: Parameters<typeof test>[0]['page']) => {
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      )
    )
    .toBeLessThanOrEqual(1);
};

test.describe('Roster loadout editor', () => {
  test.beforeEach(async ({ page }) => {
    await resetClientState(page);
  });

  test('edits Beast Snagga Boyz Thump Gun quantities and persists the capped loadout', async ({
    page
  }) => {
    const roster = await addBeastSnaggaBoyz(page);

    const modelCost = page.getByTestId('model-cost-select');
    const modelCostSelect = modelCost.locator('select');
    await expect(modelCostSelect).toBeVisible();
    await expect(modelCostSelect.locator('option:checked')).toContainText(/10 models/i);

    const twentyModels = modelCost
      .locator('option')
      .filter({ hasText: /20 models/i })
      .first();
    await expect(twentyModels).toBeAttached();
    const twentyModelsValue = await twentyModels.getAttribute('value');
    expect(twentyModelsValue).toBeTruthy();
    await modelCostSelect.selectOption(twentyModelsValue!);
    await expect(modelCostSelect.locator('option:checked')).toContainText(/20 models/i);

    const increaseThumpGun = page.getByRole('button', { name: 'Increase Thump Gun' });
    const decreaseThumpGun = page.getByRole('button', { name: 'Decrease Thump Gun' });
    await expect(increaseThumpGun).toBeVisible();
    await expect(decreaseThumpGun).toBeVisible();
    await expect(decreaseThumpGun).toBeDisabled();

    await increaseThumpGun.click();
    await increaseThumpGun.click();
    await expect(page.getByTestId('option-count-0')).toHaveText('2 / 2');
    await expect(increaseThumpGun).toBeDisabled();

    await page.getByTestId('save-button').click();
    await expect(page).toHaveURL(/\/rosters\/[a-z0-9-]+\/edit#unit-[a-z0-9-]+$/i);
    await page.reload();
    await page.getByTestId('roster-unit-card-beast-snagga-boyz').click();
    await expect(page.getByTestId('option-count-0')).toHaveText('2 / 2');

    await page.getByRole('button', { name: 'Decrease Thump Gun' }).click();
    await expect(page.getByTestId('option-count-0')).toHaveText('1 / 2');

    await page.setViewportSize({ width: 320, height: 800 });
    await expectNoHorizontalOverflow(page);
    await page.setViewportSize({ width: 390, height: 800 });
    await expectNoHorizontalOverflow(page);

    // Keep the navigation target in the test so a failure reports the created roster.
    expect(roster.rosterBaseUrl).toMatch(/\/rosters\/[a-z0-9-]+$/i);
  });
});
