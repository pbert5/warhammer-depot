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

    const summary = page.getByTestId('equipped-models');
    await expect(summary).toContainText('Power Snappa + Slugga');
    await expect(summary).toContainText('Choppa + Slugga');
    const choose = page.getByLabel('Assign to');
    await choose.selectOption({ label: 'Beast Snagga Boy 4' });
    await page.getByRole('button', { name: 'Increase Thump Gun' }).click();
    await expect(page.getByTestId('option-count-0')).toHaveText('1 / 1');
    await expect(summary).toContainText('Choppa + Slugga + Thump Gun');
    await expect(page.getByRole('button', { name: 'Increase Thump Gun' })).toBeDisabled();

    const ten = await modelCostSelect.inputValue();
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
    await expect(decreaseThumpGun).toBeEnabled();

    await increaseThumpGun.click();
    await expect(page.getByTestId('option-count-0')).toHaveText('2 / 2');
    await expect(increaseThumpGun).toBeDisabled();

    await modelCostSelect.selectOption(ten);
    await expect(page.getByTestId('option-count-0')).toHaveText('1 / 1');
    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByTestId('option-count-0')).toHaveText('2 / 2');
    const saved = page.waitForResponse(
      (r) => r.url().includes('/api/rosters/') && r.request().method() === 'PUT' && r.ok()
    );
    await page.getByTestId('save-button').click();
    const body = (await saved).request().postDataJSON();
    expect(body.units[0].selectedWargear).toContainEqual(
      expect.objectContaining({
        name: 'Thump Gun',
        bearers: ['Beast Snagga Boy 1', 'Beast Snagga Boy 4']
      })
    );
    await expect(page).toHaveURL(/\/rosters\/[a-z0-9-]+\/edit#unit-[a-z0-9-]+$/i);
    await page.reload();
    await page.getByTestId('roster-unit-card-beast-snagga-boyz').click();
    await expect(page.getByTestId('option-count-0')).toHaveText('2 / 2');

    await choose.selectOption({ label: 'Beast Snagga Boy 4' });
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

test('keeps manual counts editable when Apply fails and saves the retry', async ({ page }) => {
  await resetClientState(page);
  await addBeastSnaggaBoyz(page);
  await page.getByRole('button', { name: 'Manual counts' }).click();
  const increase = page.getByRole('button', { name: 'Increase Thump Gun' });
  await increase.click();
  await increase.click();
  await page.route('**/api/rosters/*', async (route) => {
    if (route.request().method() === 'PUT') await route.fulfill({ status: 503 });
    else await route.continue();
  });
  const apply = page.getByTestId('save-button');
  await apply.click();
  await expect(page.getByText(/Could not sync the loadout/)).toBeVisible();
  await expect(increase).toBeEnabled();
  await page.unroute('**/api/rosters/*');
  const saved = page.waitForResponse(
    (r) => r.url().includes('/api/rosters/') && r.request().method() === 'PUT' && r.ok()
  );
  await apply.click();
  expect((await saved).request().postDataJSON().units[0].selectedWargear).toContainEqual(
    expect.objectContaining({ name: 'Thump Gun', bearers: ['Unit', 'Unit'] })
  );
  await page.getByTestId('roster-unit-card-beast-snagga-boyz').click();
  await expect(page.getByText(/Manual counts · Check limits/)).toBeVisible();
  await expectNoHorizontalOverflow(page);
});
