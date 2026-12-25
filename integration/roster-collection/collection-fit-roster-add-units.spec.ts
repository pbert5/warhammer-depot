import { type depot } from '@depot/core';
import { inventoryOptions } from '@depot/core/utils/collection';
import { test, expect, type Page } from './fixtures';
import { createRoster, resetClientState } from './utils';

const headersFor = (profileId: string) => ({ 'x-depot-profile-id': profileId });

const expectNoHorizontalOverflow = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => innerWidth)
  );
};

test('defines a roster from collection stock and validates loadout availability', async ({
  page,
  request,
  e2eProfileId
}) => {
  await resetClientState(page);

  const response = await request.get('/data/factions/orks/datasheets/000000016.json');
  expect(response.ok()).toBe(true);
  const boyz: depot.Datasheet = await response.json();
  const datasheet = {
    id: boyz.id,
    slug: boyz.slug,
    name: boyz.name,
    factionSlug: boyz.factionSlug
  };
  const tenModels = boyz.modelCosts.find(({ description }) => description === '10 models');
  expect(tenModels).toBeTruthy();

  const options = inventoryOptions(boyz);
  const option = (role: string) => options.find((entry) => entry.role === role)!;
  const variant = (role: string, name: RegExp) =>
    option(role).variants.find(({ loadout }) => name.test(loadout))!;
  const standardBoy = variant('Boy', /^Standard$/i);
  const rokkitBoy = variant('Boy', /Rokkit Launcha/i);
  const standardNob = variant('Nob', /^Standard$/i);
  expect(standardBoy).toBeTruthy();
  expect(rokkitBoy).toBeTruthy();
  expect(standardNob).toBeTruthy();

  const collection: depot.StoredCollection = {
    id: 'e2e-collection-fit',
    name: 'Collection-fit stock',
    factionId: 'ORK',
    factionSlug: 'orks',
    items: [],
    points: { current: 0 },
    inventory: [
      {
        id: 'boy-standard-stock',
        datasheet,
        quantity: 9,
        state: 'built',
        role: 'Boy',
        ...standardBoy
      },
      {
        id: 'boy-rokkit-stock',
        datasheet,
        quantity: 1,
        state: 'built',
        role: 'Boy',
        ...rokkitBoy
      },
      {
        id: 'nob-standard-stock',
        datasheet,
        quantity: 1,
        state: 'built',
        role: 'Nob',
        ...standardNob
      }
    ]
  };
  const headers = headersFor(e2eProfileId);
  expect(
    (await request.put(`/api/collections/${collection.id}`, { headers, data: collection })).ok()
  ).toBe(true);

  const { rosterBaseUrl, rosterEditUrl } = await createRoster(page, { factionLabel: 'Orks' });
  const rosterId = rosterBaseUrl.split('/').pop()!;
  const readRoster = async (): Promise<depot.StoredRoster> => {
    const saved = await request.get(`/api/rosters/${rosterId}`, { headers });
    expect(saved.ok()).toBe(true);
    return saved.json();
  };

  await page.getByRole('button', { name: 'Edit roster details' }).click();
  const collectionField = page.getByLabel('Collection', { exact: true });
  await collectionField.selectOption(collection.id);
  const defineFromCollection = page.getByRole('checkbox', { name: /Define from collection/i });
  await expect(defineFromCollection).toBeVisible();
  await defineFromCollection.check();
  await page.getByRole('button', { name: 'Save roster details' }).click();
  await expect(page).toHaveURL(rosterEditUrl);
  expect((await readRoster()).defineFromCollection).toBe(true);

  await expect(page.getByRole('button', { name: 'Add from collection', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add from rules', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add from collection', exact: true }).click();
  await expect(page).toHaveURL(`${rosterBaseUrl}/add-units?source=collection`);

  await expect(page.getByText(/Standard/i).first()).toBeVisible();
  const includeRokkit = page.getByRole('button', { name: /Include Rokkit Launcha/i });
  await expect(includeRokkit).toBeVisible();
  await page.getByTestId('inventory-assembly-add').click();
  await page.getByTestId('inventory-assembly-create').click();
  await expect(page).toHaveURL(rosterEditUrl);

  const validate = page.getByRole('button', { name: /Validate from collection/i });
  await validate.click();
  await expect(page.getByTestId('collection-validation')).toContainText('All models accounted for');
  expect((await readRoster()).units).toHaveLength(1);
  await page.reload();
  await expect(page.getByTestId('collection-validation')).toContainText('All models accounted for');

  await page.getByTestId('roster-unit-card-boyz').click();
  const loadouts = page.getByTestId('collection-loadouts');
  await expect(loadouts).toBeVisible();
  await expect(loadouts).toContainText(/Standard/);
  await expect(loadouts).toContainText(/Rokkit Launcha/);
  await expect(loadouts).toContainText(/9 available/);
  await expect(loadouts).toContainText(/1 available/);
  await expect(loadouts).toContainText(/0 chosen/);
  await page.getByRole('button', { name: /Include Rokkit Launcha/i }).click();
  const saved = page.waitForResponse(
    (res) => res.url().includes('/api/rosters/') && res.request().method() === 'PUT' && res.ok()
  );
  await page.getByTestId('save-button').click();
  const body = (await saved).request().postDataJSON();
  expect(body.units[0].selectedWargear).toEqual(
    expect.arrayContaining([expect.objectContaining({ name: 'Rokkit Launcha', bearers: ['Boy 1'] })])
  );
  await page.reload();
  await page.getByTestId('roster-unit-card-boyz').click();
  await expect(page.getByTestId('collection-loadouts')).toContainText(/1 chosen/);
  await page.getByRole('button', { name: /Validate from collection/i }).click();
  await expect(page.getByTestId('collection-validation')).toContainText('All models accounted for');

  await page.goto(rosterEditUrl);
  await page.getByRole('button', { name: 'Add from rules', exact: true }).click();
  await page.getByTestId('datasheet-search').fill('Boyz');
  await page.getByTestId('add-datasheet-boyz').click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  const shortage = page.getByTestId('collection-shortage');
  await expect(shortage).toBeVisible();
  await expect(shortage).toContainText(/short|available|remaining/i);
  const confirm = page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' });
  await expect(confirm).toBeDisabled();

  const source = await request.get(`/api/collections/${collection.id}`, { headers });
  expect(source.ok()).toBe(true);
  expect(await source.json()).toMatchObject({ inventory: collection.inventory, items: [] });

  await expectNoHorizontalOverflow(page);
});
