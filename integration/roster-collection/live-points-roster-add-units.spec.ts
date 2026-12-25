import { test, expect } from './fixtures';
import { createRoster, resetClientState } from './utils';

test('keeps the projected roster points in the Add units header', async ({ page }) => {
  await resetClientState(page);
  const { rosterBaseUrl, rosterEditUrl } = await createRoster(page, { factionLabel: 'Drukhari' });
  const pickerUrl = `${rosterBaseUrl}/add-units`;
  await page.getByTestId('add-units-button').click();
  await expect(page).toHaveURL(pickerUrl);

  const points = page.getByTestId('add-units-points');
  const heading = page.getByRole('heading', { name: 'Add units', exact: true });
  const total = page.getByTestId('points-display');
  const expectPoints = async (current: number) => {
    await expect(points).toHaveText(`${current}/2000 pts`);
    await expect(total).toHaveText(`${current}/2000`);
  };
  await expectPoints(0);

  const search = page.getByTestId('datasheet-search');
  await expect(search).toBeVisible({ timeout: 60_000 });
  const content = page.locator('#app-content');
  await content.evaluate((element) => {
    element.scrollTop = element.scrollHeight;
  });
  await expect.poll(() => content.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await expect(total).not.toBeInViewport();
  await expect(points).toBeInViewport();
  const pointsBox = (await points.boundingBox())!;
  const headingBox = (await heading.boundingBox())!;
  expect(pointsBox.x).toBeGreaterThanOrEqual(headingBox.x + headingBox.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => innerWidth)
  );

  await search.fill('Archon');
  const archon = page.getByTestId('datasheet-card-archon');
  const add = archon.getByTestId('add-datasheet-archon');
  const cost = Number.parseInt(await archon.getByText(/^\d+ pts$/).innerText(), 10);
  await add.click();
  await expectPoints(cost);
  await add.click();
  await expectPoints(cost * 2);

  await points.focus();
  await page.keyboard.press('Enter');
  const details = page.getByRole('dialog', { name: 'Roster points' });
  await expect(details.getByText(`${cost * 2} pts from pending selections`)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(points).toBeFocused();

  const review = page.getByRole('button', { name: /Review Selection/i });
  const summary = page.getByTestId('unit-selection-summary');
  await review.click();
  await summary.getByRole('button', { name: 'Decrease Archon' }).click();
  await summary.getByRole('button', { name: 'Close' }).click();
  await expectPoints(cost);

  await review.click();
  await summary.getByRole('button', { name: 'Clear' }).click();
  await expectPoints(0);

  await add.click();
  await review.click();
  const rosterWrite = `**/api${new URL(rosterBaseUrl).pathname}`;
  await page.route(rosterWrite, (route) =>
    route.request().method() === 'PUT'
      ? route.fulfill({ status: 500, json: { error: 'Injected write failure' } })
      : route.continue()
  );
  const confirm = summary.getByRole('button', { name: 'Confirm' });
  await confirm.click();
  await expect(page.getByText('Could not add units', { exact: true })).toBeVisible();
  await expectPoints(cost);
  await page.unroute(rosterWrite);
  await confirm.click();
  await expect(page).toHaveURL(rosterEditUrl);
  await page.goto(pickerUrl);
  await expectPoints(cost);
});
