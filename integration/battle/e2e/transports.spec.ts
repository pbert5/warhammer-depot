import { test, expect, type Page } from './fixtures';
import type { Locator } from '@playwright/test';
import { createRoster, resetClientState } from './utils';

const addUnit = async (page: Page, datasheet: string, label: string) => {
  await page.getByTestId('add-units-button').click();
  await expect(page.getByTestId('datasheet-search')).toBeVisible({ timeout: 60000 });
  await page.getByTestId('datasheet-search').fill(label);
  await page.getByTestId(`add-datasheet-${datasheet}`).click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(/\/rosters\/[a-z0-9-]+\/edit(?:#.*)?$/i);
};

const addOrkTransportRoster = async (page: Page) => {
  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await addUnit(page, 'boyz', 'Boyz');
  await addUnit(page, 'trukk', 'Trukk');
  await addUnit(page, 'stompa', 'Stompa');
  await page.goto(roster.rosterBaseUrl);
  await expect(page).toHaveURL(roster.rosterBaseUrl);
  await expect(page.getByTestId('roster-unit-card-boyz')).toBeVisible();
  await expect(page.getByTestId('roster-unit-card-trukk')).toBeVisible();
  await expect(page.getByTestId('roster-unit-card-stompa')).toBeVisible();
  return roster;
};

const savePassengers = async (page: Page, carrier: string, passenger?: string) => {
  const card = page.getByTestId(`roster-unit-card-${carrier}`);
  await card.getByTestId('transport-passengers').click();
  const dialog = page.getByRole('dialog', {
    name: `Passengers · ${carrier === 'trukk' ? 'Trukk' : 'Stompa'}`
  });
  await expect(dialog).toBeVisible();
  if (passenger) await dialog.getByRole('checkbox', { name: passenger, exact: true }).check();
  await dialog.getByRole('button', { name: 'Save passengers' }).click();
  await expect(dialog).toBeHidden();
};

const holdDrag = async (page: Page, source: Locator, target: Locator) => {
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();
  expect(sourceBox).toBeTruthy();
  expect(targetBox).toBeTruthy();
  const from = { x: sourceBox!.x + sourceBox!.width / 2, y: sourceBox!.y + sourceBox!.height / 2 };
  const to = { x: targetBox!.x + targetBox!.width / 2, y: targetBox!.y + targetBox!.height / 2 };
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  await expect(page.locator('.quick-ghost')).toBeVisible();
  for (let index = 1; index <= 8; index += 1) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: from.x + (to.x - from.x) * index / 8, y: from.y + (to.y - from.y) * index / 8 }]
    });
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await client.detach();
};

test.describe('Roster transports', () => {
  test.beforeEach(async ({ page }) => {
    await resetClientState(page);
  });

  test('assigns a Boyz unit to a Trukk and persists the passenger state', async ({ page }) => {
    const roster = await addOrkTransportRoster(page);
    const trukk = page.getByTestId('roster-unit-card-trukk');

    const saved = page.waitForResponse(
      (response) =>
        response.url().includes('/api/rosters/') &&
        response.request().method() === 'PUT' &&
        response.ok()
    );
    await trukk.getByTestId('transport-passengers').click();
    const dialog = page.getByRole('dialog', { name: 'Passengers · Trukk' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('checkbox', { name: 'Boyz', exact: true })).toBeVisible();
    await dialog.getByRole('checkbox', { name: 'Boyz', exact: true }).check();
    await dialog.getByRole('button', { name: 'Save passengers' }).click();
    const body = (await saved).request().postDataJSON();
    const idOf = (slug: string) =>
      body.units.find((unit: { datasheet: { slug: string } }) => unit.datasheet.slug === slug).id;
    expect(body.transports).toEqual([{ unitId: idOf('boyz'), transportId: idOf('trukk') }]);
    await expect(dialog).toBeHidden();

    await expect(
      page.getByTestId('roster-unit-card-boyz').getByTestId('transport-ride')
    ).toHaveText('Riding in Trukk');
    await expect(trukk.getByTestId('transport-passengers')).toContainText('Boyz');

    await page.reload();
    await expect(
      page.getByTestId('roster-unit-card-boyz').getByTestId('transport-ride')
    ).toHaveText('Riding in Trukk');
    await expect(
      page.getByTestId('roster-unit-card-trukk').getByTestId('transport-passengers')
    ).toContainText('Boyz');

    // The transport sheet remains usable at the narrow player-view width.
    await page.setViewportSize({ width: 390, height: 844 });
    await page
      .getByTestId('roster-unit-card-boyz')
      .getByRole('button', { name: /Unit sheet for/ })
      .click();
    const sheet = page.getByTestId('unit-sheet');
    await expect(sheet).toBeVisible();
    await expect(sheet.getByTestId('transport-ride')).toHaveText('Riding in Trukk');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390
    );
    const ride = sheet.getByTestId('transport-ride');
    await ride.focus();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(ride).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(roster.rosterBaseUrl);
  });

  test('cancels passenger changes and moves one Boy from a Trukk to a Stompa', async ({ page }) => {
    await addOrkTransportRoster(page);
    await page.setViewportSize({ width: 360, height: 844 });
    await savePassengers(page, 'trukk', 'Boyz');

    const trukk = page.getByTestId('roster-unit-card-trukk');
    await trukk.getByTestId('transport-passengers').click();
    const trukkDialog = page.getByRole('dialog', { name: 'Passengers · Trukk' });
    await expect(trukkDialog.getByRole('checkbox', { name: 'Boyz', exact: true })).toBeChecked();
    await trukkDialog.getByRole('checkbox', { name: 'Boyz', exact: true }).uncheck();
    await trukkDialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(trukkDialog).toBeHidden();
    await expect(
      page.getByTestId('roster-unit-card-boyz').getByTestId('transport-ride')
    ).toHaveText('Riding in Trukk');

    // Clear the whole-unit assignment before exercising model-level movement.
    await trukk.getByTestId('transport-passengers').click();
    await expect(trukkDialog).toBeVisible();
    await trukkDialog.getByRole('checkbox', { name: 'Boyz', exact: true }).uncheck();
    await trukkDialog.getByRole('button', { name: 'Save passengers' }).click();
    await expect(trukkDialog).toBeHidden();
    await page.reload();
    await expect(trukk.getByTestId('transport-passengers')).toBeVisible();
    await expect(
      page.getByTestId('roster-unit-card-boyz').getByTestId('transport-ride')
    ).toHaveCount(0);
    await savePassengers(page, 'trukk', 'Boyz');

    const stompa = page.getByTestId('roster-unit-card-stompa');
    await stompa.getByTestId('transport-passengers').click();
    const stompaDialog = page.getByRole('dialog', { name: 'Passengers · Stompa' });
    await expect(stompaDialog).toBeVisible();
    await stompaDialog.getByRole('button', { name: 'Choose models for Boyz' }).click();
    await stompaDialog.getByRole('checkbox', { name: 'Boy 1', exact: true }).check();
    expect(await stompaDialog.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    await page.route('**/api/rosters/*', (route) => route.fulfill({ status: 503 }), { times: 1 });
    await stompaDialog.getByRole('button', { name: 'Save passengers' }).click();
    await expect(stompaDialog.getByRole('alert')).toContainText('Couldn’t save');
    await expect(stompaDialog.getByRole('checkbox', { name: 'Boy 1', exact: true })).toBeChecked();
    await stompaDialog.getByRole('button', { name: 'Save passengers' }).click();
    await expect(stompaDialog).toBeHidden();

    await page.reload();
    const rides = page.getByTestId('roster-unit-card-boyz').getByTestId('transport-ride');
    await expect(rides).toHaveCount(2);
    await expect(rides.filter({ hasText: 'Riding in Trukk · 9/10' })).toHaveCount(1);
    await expect(rides.filter({ hasText: 'Riding in Stompa · 1/10' })).toHaveCount(1);
    await expect(trukk.getByTestId('transport-passengers')).toContainText('Boyz');
    await expect(stompa.getByTestId('transport-passengers')).toContainText('Boyz');
  });
});

test('distinguishes duplicate Trukks and allows view-only inspection', async ({ page }) => {
  await resetClientState(page);
  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await addUnit(page, 'boyz', 'Boyz');
  await addUnit(page, 'trukk', 'Trukk');
  await addUnit(page, 'trukk', 'Trukk');
  await page.goto(roster.rosterBaseUrl);
  const second = page.getByTestId('transport-passengers').filter({ hasText: 'Trukk #2' });
  await second.click();
  const dialog = page.getByRole('dialog', { name: 'Passengers · Trukk #2' });
  await dialog.getByRole('checkbox', { name: 'Boyz', exact: true }).check();
  await dialog.getByRole('button', { name: 'Save passengers' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByTestId('transport-ride')).toHaveText('Riding in Trukk #2');
  await expect(
    page.getByTestId('transport-passengers').filter({ hasText: 'Trukk #1' })
  ).toContainText('Add passengers');

  await page.route('**/api/rosters/*', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    await route.fulfill({
      response,
      json: {
        ...data,
        _sharing: { ...data._sharing, ownerName: 'Roster owner', access: 'view' }
      }
    });
  });
  await page.reload();
  await expect(second).toBeVisible();
  await expect(page.getByRole('button', { name: /^Duplicate Trukk/ })).toHaveCount(0);
  await second.click();
  await expect(dialog).toContainText('Boyz');
  await expect(dialog.getByRole('checkbox')).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Save passengers' })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(second).toBeFocused();
});

test('organizes a squad into a transport and drags one model back on foot from Quick view', async ({ page }) => {
  const roster = await addOrkTransportRoster(page);
  await page.goto(`${roster.rosterBaseUrl}?view=quick`);
  const quick = page.getByRole('group', { name: 'Quick nav units' });
  await expect(quick).toBeVisible();
  const columns = await quick.evaluate(el => getComputedStyle(el).gridTemplateColumns);
  await page.getByRole('button', { name: 'Organize' }).click();
  await expect(quick.locator('.quick-nav')).toHaveCSS('grid-template-columns', columns);
  await expect(quick.locator('.quick-nav')).toHaveCSS('display', 'grid');
  await expect(quick.locator('.quick-unit')).toHaveCount(3);
  const boyz = page.getByRole('button', { name: 'Boyz, 10/10 alive' });
  const trukk = page.getByRole('button', { name: 'Trukk, 1/1 alive' });
  await expect(trukk).toHaveAttribute('data-capacity', '0/12 used · 12 left');
  const stompa = page.getByRole('button', { name: 'Stompa, 1/1 alive' });
  await stompa.click();
  await expect(trukk).toHaveAttribute('data-nest', "Won’t fit");
  await boyz.click();
  const saved = page.waitForResponse(
    (response) => response.url().includes('/api/rosters/') && response.request().method() === 'PUT' && response.ok()
  );
  // Bring both endpoints into view before mouse-down. Scrolling between
  // mouse-down and the first movement cancels native drag in Chromium.
  await trukk.scrollIntoViewIfNeeded();
  if ((await page.evaluate(() => innerWidth)) <= 600) await holdDrag(page, boyz, trukk);
  else await boyz.dragTo(trukk);
  await saved;
  await expect(quick.locator('.quick-child')).toContainText('Boyz');
  await expect(trukk).toHaveAttribute('data-capacity', '10/12 used · 2 left');

  await page.getByRole('button', { name: 'Finish organizing' }).click();
  await page.reload();
  await expect(quick.locator('.quick-child')).toContainText('Boyz');
  await page.getByRole('button', { name: 'Organize' }).click();
  await expect(quick.locator('.quick-nav')).toHaveCSS('display', 'grid');
  await boyz.click();
  await quick.getByRole('button', { name: /Models in Boyz/ }).click();
  const model = page.getByTestId('quick-model').first();
  await model.scrollIntoViewIfNeeded();
  const onFoot = page.getByRole('button', { name: 'On foot' });
  const moved = page.waitForResponse(
    (response) => response.url().includes('/api/rosters/') && response.request().method() === 'PUT' && response.ok()
  );
  if ((await page.evaluate(() => innerWidth)) <= 600) await holdDrag(page, model, onFoot);
  else await model.dragTo(onFoot);
  await moved;
  await expect(model).toContainText('On foot');
  const occupiedTrukk = quick.locator('button.quick-child');
  const returned = page.waitForResponse(
    (response) => response.url().includes('/api/rosters/') && response.request().method() === 'PUT' && response.ok()
  );
  await occupiedTrukk.scrollIntoViewIfNeeded();
  if ((await page.evaluate(() => innerWidth)) <= 600) await holdDrag(page, model, occupiedTrukk);
  else await model.dragTo(occupiedTrukk);
  await returned;
  await expect(model).toContainText('In Trukk');
  await expect(quick.locator('.quick-child')).toContainText('Boyz');
  await page.getByRole('button', { name: 'Finish organizing' }).click();
});

for (const mode of ['Grid', 'Quick']) {
  test(`packs ${mode} tiles dynamically and restores regular rows when packing is disabled`, async ({ page }) => {
    await resetClientState(page);
    const roster = await addOrkTransportRoster(page);
    await page.goto(`${roster.rosterBaseUrl}?view=quick`);
    if (mode === 'Grid') await page.getByRole('button', { name: 'Grid view' }).click();
    const name = mode === 'Grid' ? 'Grid settings' : 'Quick view settings';
    const settingsButton = page.getByRole('button', { name });
    await settingsButton.click();
    const settings = page.getByRole('dialog', { name });
    await settings.getByRole('button', { name: '2 per row' }).click();
    await expect(settings.getByRole('checkbox', { name: 'Dynamic fill' })).toBeChecked();
    await settings.getByRole('button', { name: 'Done' }).click();

    const tiles = page.locator(mode === 'Grid' ? '.unit-group > .battle-card' : '.quick-nav > .quick-group');
    await expect(tiles).toHaveCount(3);
    await tiles.evaluateAll(nodes => {
      const first = nodes[0] as HTMLElement;
      const zoom = parseFloat(getComputedStyle(first).zoom) || 1;
      first.style.minHeight = (nodes[1].getBoundingClientRect().height * 2 + 40) / zoom + 'px';
    });
    const second = tiles.nth(1);
    const third = tiles.nth(2);
    await expect.poll(async () => {
      const [a, b, c] = await Promise.all([tiles.first().boundingBox(), second.boundingBox(), third.boundingBox()]);
      return !!a && !!b && !!c && c.y >= b.y + b.height && c.y < a.y + a.height && Math.abs(c.x - b.x) < 1;
    }).toBe(true);

    await settingsButton.click();
    await settings.getByRole('checkbox', { name: 'Dynamic fill' }).uncheck();
    await settings.getByRole('button', { name: 'Done' }).click();
    await expect.poll(async () => {
      const boxes = await Promise.all([tiles.first().boundingBox(), second.boundingBox(), third.boundingBox()]);
      return boxes.every(Boolean) && Math.abs(boxes[0]!.y - boxes[1]!.y) < 1 && boxes[2]!.y >= boxes[0]!.y + boxes[0]!.height;
    }).toBe(true);
  });
}

test('offers legal destinations from the passenger and blocks vehicle passengers', async ({ page }) => {
  await resetClientState(page);
  await addOrkTransportRoster(page);
  await page.setViewportSize({ width: 360, height: 844 });
  const boyz = page.getByTestId('roster-unit-card-boyz');
  const trukk = page.getByTestId('roster-unit-card-trukk');
  await expect(trukk.getByTestId('transport-move')).toHaveCount(0);
  await trukk.getByTestId('transport-passengers').click();
  const manifest = page.getByRole('dialog', { name: 'Passengers · Trukk' });
  await expect(manifest.getByRole('checkbox', { name: 'Stompa', exact: true })).toBeDisabled();
  await manifest.getByRole('button', { name: 'Cancel' }).click();
  await boyz.getByTestId('transport-move').click();
  const choices = page.getByRole('dialog', { name: 'Place Boyz' });
  await expect(choices.getByRole('button', { name: 'Place in Trukk' })).toBeEnabled();
  await choices.getByRole('button', { name: 'Place in Stompa' }).press('Enter');
  await expect(boyz.getByTestId('transport-ride')).toHaveText('Riding in Stompa');
  await page.reload();
  await boyz.getByTestId('transport-move').click();
  await expect(choices.getByRole('button', { name: 'Place in Stompa' })).toHaveCount(0);
  await choices.getByRole('button', { name: 'On foot' }).click();
  await expect(choices).toBeHidden();
  await expect(boyz.getByTestId('transport-ride')).toHaveCount(0);
});

test('reorders the same Quick View tiles when a drag lands beside a sibling', async ({ page }) => {
  const roster = await addOrkTransportRoster(page);
  await page.goto(`${roster.rosterBaseUrl}?view=quick`);
  const quick = page.getByRole('group', { name: 'Quick nav units' });
  await page.getByRole('button', { name: 'Organize' }).click();
  await expect(quick.locator('.quick-nav')).toHaveCSS('display', 'grid');
  const trukk = quick.getByRole('button', { name: 'Trukk, 1/1 alive' });
  const boyz = quick.getByRole('button', { name: 'Boyz, 10/10 alive' });
  await trukk.scrollIntoViewIfNeeded();
  await boyz.scrollIntoViewIfNeeded();
  if ((await page.evaluate(() => innerWidth)) <= 600) await holdDrag(page, trukk, boyz);
  else await trukk.dragTo(boyz);
  await page.getByRole('button', { name: 'Finish organizing' }).click();
  await page.reload();
  const tiles = page.getByRole('group', { name: 'Quick nav units' }).locator('.quick-unit');
  await expect(tiles).toHaveCount(3);
  await expect(tiles.nth(0)).toHaveAccessibleName('Trukk, 1/1 alive');
});

test('swiping before the hold scrolls without picking up a tile', async ({ page }) => {
  const roster = await addOrkTransportRoster(page);
  await page.goto(roster.rosterBaseUrl + '?view=quick');
  await page.getByRole('button', { name: 'Organize' }).click();
  await page.setViewportSize({ width: 360, height: 440 });
  const tile = page.getByRole('button', { name: 'Boyz, 10/10 alive' });
  await tile.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const box = (await tile.boundingBox())!;
  const from = { x: box.x + box.width / 2, y: box.y + 24 };
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [from] });
  for (let i = 1; i <= 5; i++) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [{ x: from.x, y: from.y + i * 12 }]
    });
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await client.detach();
  await expect.poll(async () => (await tile.boundingBox())!.y).toBeGreaterThan(box.y + 8);
  await expect(tile).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.quick-ghost')).toHaveCount(0);
});
