import { type depot } from '@depot/core';
import { inventoryOptions } from '@depot/core/utils/collection';
import { getDefaultWargearSelection } from '@depot/core/utils/wargear';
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
  const rokkitBoy = variant('Boy', /^Rokkit Launcha$/i);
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
        quantity: 7,
        state: 'built',
        role: 'Boy',
        ...standardBoy
      },
      {
        id: 'painted-standard-stock',
        datasheet,
        quantity: 2,
        state: 'battle-ready',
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

  await expect(
    page.getByRole('button', { name: 'Add from collection', exact: true })
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add from rules', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add from collection', exact: true }).click();
  await expect(page).toHaveURL(`${rosterBaseUrl}/add-units?source=collection`);

  await expect(page.getByText(/Standard/i).first()).toBeVisible();
  await expect(page.getByTestId('inventory-assembly-editor')).toContainText(
    '9 available · 9 chosen'
  );
  const includeRokkit = page.getByRole('button', { name: /Include Rokkit Launcha/i });
  await expect(includeRokkit).toBeVisible();
  const add = page.getByTestId('inventory-assembly-add');
  await add.click();
  await expect(add).toBeDisabled();
  await page
    .getByTestId('inventory-assembly-draft')
    .getByRole('button', { name: 'Remove' })
    .click();
  await expect(add).toBeEnabled();
  await add.click();
  await page.getByTestId('inventory-assembly-create').click();
  await expect(page).toHaveURL(rosterEditUrl);

  const validate = page.getByRole('button', { name: /Validate from collection/i });
  await validate.click();
  await expect(page.getByTestId('collection-validation')).toContainText('All models accounted for');
  expect((await readRoster()).units).toHaveLength(1);
  await page.reload();
  await expect(page.getByTestId('collection-validation')).toContainText('All models accounted for');

  await page.goto(rosterBaseUrl);
  await expect(page.getByTestId('collection-validation')).toContainText('All models accounted for');
  await page.getByRole('button', { name: 'Duplicate Boyz', exact: true }).click();
  await expect(page.getByText('Cannot duplicate unit', { exact: true })).toBeVisible();
  await expect(page.getByTestId('roster-unit-card-boyz')).toHaveCount(1);
  await expect(page.getByTestId('unit-sheet')).toHaveCount(0);
  await page.goto(rosterEditUrl);
  await page.getByRole('button', { name: 'Duplicate unit' }).click();
  await expect(page.getByText('Cannot duplicate unit', { exact: true })).toBeVisible();
  await expect(page.getByTestId('roster-unit-card-boyz')).toHaveCount(1);
  await page.getByRole('button', { name: 'Add from collection', exact: true }).click();
  await expect(add).toBeDisabled();
  await expect(page.getByTestId('inventory-assembly-editor')).toContainText(
    '1 available for this roster'
  );
  await page.goto(rosterEditUrl);
  await page.getByTestId('roster-unit-card-boyz').click();
  const loadouts = page.getByTestId('collection-loadouts');
  await expect(loadouts).toBeVisible();
  await expect(loadouts).toContainText(/Standard/);
  await expect(loadouts).toContainText(/Rokkit Launcha/);
  await expect(loadouts).toContainText(/9 available/);
  await expect(loadouts).toContainText(/1 available/);
  await expect(loadouts).toContainText(/0 chosen/);
  await expectNoHorizontalOverflow(page);
  await includeRokkit.click();
  await expect(loadouts).toContainText('9 available · 8 chosen');
  await expect(includeRokkit).toBeDisabled();
  const count = loadouts.getByRole('button', { name: '9 available · 8 chosen' });
  await count.focus();
  await page.keyboard.press('Enter');
  const equipment = page.getByRole('dialog', { name: 'Boy · Standard' });
  await expect(equipment).toContainText('Choppa');
  await expect(equipment).toContainText('Shoota');
  await page.keyboard.press('Escape');
  await expect(count).toBeFocused();
  await expect(includeRokkit).toBeDisabled();
  const saved = page.waitForResponse(
    (res) => res.url().includes('/api/rosters/') && res.request().method() === 'PUT' && res.ok()
  );
  await page.getByTestId('save-button').click();
  const body = (await saved).request().postDataJSON();
  expect(body.units[0].selectedWargear).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ name: 'Rokkit Launcha', bearers: ['Boy 1'] })
    ])
  );
  await expect(page.getByTestId('roster-unit-card-boyz')).toBeVisible();
  await page.reload();
  await page.getByTestId('roster-unit-card-boyz').click();
  await expect(loadouts).toContainText('9 available · 8 chosen');
  const size = page.getByTestId('model-cost-select').locator('select');
  const twenty = await size
    .locator('option')
    .filter({ hasText: /20 models/ })
    .first()
    .getAttribute('value');
  await size.selectOption(twenty!);
  await expect(loadouts).toContainText('Missing');
  await expect(page.getByTestId('save-button')).toBeDisabled();
  await page.getByTestId('cancel-button').click();
  await validate.click();
  await expect(page.getByTestId('collection-validation')).toContainText('All models accounted for');

  await page.goto(rosterEditUrl);
  await page.getByRole('button', { name: 'Add from rules', exact: true }).click();
  await page.getByTestId('datasheet-search').fill('Boyz');
  await page.getByTestId('add-datasheet-boyz').click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  const shortage = page.getByTestId('collection-shortage');
  await expect(shortage).toBeVisible();
  await expect(shortage).toContainText(/short|available|remaining/i);
  const confirm = page
    .getByTestId('unit-selection-summary')
    .getByRole('button', { name: 'Confirm' });
  await expect(confirm).toBeDisabled();
  await expectNoHorizontalOverflow(page);
  expect((await readRoster()).units).toHaveLength(1);

  const source = await request.get(`/api/collections/${collection.id}`, { headers });
  expect(source.ok()).toBe(true);
  expect(await source.json()).toMatchObject({ inventory: collection.inventory, items: [] });

  await page.goto(rosterEditUrl);
  await expect(validate).toBeEnabled();
  // A subsequent inventory edit can invalidate an existing roster. Keep
  // the unit, identify the exact shortage and let its owner fix it.
  const reduced = {
    ...collection,
    inventory: collection.inventory!.filter((lot) => lot.id !== 'boy-rokkit-stock')
  };
  expect(
    (await request.put(`/api/collections/${collection.id}`, { headers, data: reduced })).ok()
  ).toBe(true);
  await validate.click();
  const validation = page.getByTestId('collection-validation');
  await expect(validation).toContainText('Rokkit Launcha');
  await validation.getByRole('link', { name: 'Edit' }).click();
  await expect(page.getByTestId('save-button')).toBeDisabled();
  await loadouts.getByRole('button', { name: 'Exclude Rokkit Launcha' }).click();
  await expect(loadouts).toContainText('9 available · 9 chosen');
  await page.getByTestId('save-button').click();
  await expect(validation).toContainText('All models accounted for');
  const removal = page.waitForResponse(
    (res) =>
      res.url().endsWith('/api/rosters/' + rosterId) && res.request().method() === 'PUT' && res.ok()
  );
  await page.getByRole('button', { name: 'Remove unit from roster' }).click();
  await removal;
  await expect(validation).toContainText('No units to check yet');
  await page.getByRole('button', { name: 'Add from rules', exact: true }).click();
  await page.getByTestId('datasheet-search').fill('Boyz');
  await page.getByTestId('add-datasheet-boyz').click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await confirm.click();
  await expect(validation).toContainText('All models accounted for');
  await page.getByRole('button', { name: 'Edit roster details' }).click();
  await expect(defineFromCollection).toBeChecked();
  await defineFromCollection.uncheck();
  await page.getByRole('button', { name: 'Save roster details' }).click();
  await expect(validate).toBeEnabled();
  await expect(validation).toHaveCount(0);
  await validate.click();
  await expect(validation).toContainText('All models accounted for');
  await page.getByRole('button', { name: 'Edit roster details' }).click();
  await collectionField.selectOption('');
  await page.getByRole('button', { name: 'Save roster details' }).click();
  await expect(page.getByTestId('add-units-button')).toBeVisible();
  expect((await readRoster()).defineFromCollection).toBe(false);
});

test('builds a smaller roster unit from models in a configured unit alone', async ({
  page,
  request,
  e2eProfileId
}) => {
  await resetClientState(page);
  const response = await request.get('/data/factions/orks/datasheets/000000016.json');
  expect(response.ok()).toBe(true);
  const boyz: depot.Datasheet = await response.json();
  const { id, slug, name, factionSlug } = boyz;
  const modelCost = boyz.modelCosts.find((cost) => cost.description === '20 models')!;
  const collection: depot.StoredCollection = {
    id: 'e2e-configured-models',
    name: 'Configured models',
    factionId: 'ORK',
    factionSlug,
    items: [
      {
        id: 'large-mob',
        datasheet: { id, slug, name, factionSlug },
        state: 'built',
        modelCost,
        selectedWargear: getDefaultWargearSelection(boyz, modelCost).map(
          ({ id, name, bearers }) => ({ id, name, bearers })
        )
      }
    ],
    points: { current: Number(modelCost.cost) }
  };
  const headers = headersFor(e2eProfileId);
  const url = '/api/collections/' + collection.id;
  expect((await request.put(url, { headers, data: collection })).ok()).toBe(true);
  await page.goto('/collections/' + collection.id + '/new-roster');
  const whole = page.getByTestId('collection-selection-toggle-large-mob');
  await expect(whole).toBeVisible();
  const assembly = page.getByTestId('inventory-assembly-editor');
  await expect(assembly).toContainText('18 available · 9 chosen');
  await expect(assembly).toContainText('2 available · 1 chosen');
  await whole.click();
  await expect(assembly).toContainText('0 available for this roster');
  await whole.click();
  await page.getByTestId('inventory-assembly-add').click();
  await expect(whole).toHaveCount(0);
  await expect(assembly).toContainText('10 available for this roster');
  await page.getByTestId('inventory-assembly-add').click();
  await expect(assembly).toContainText('0 available for this roster');
  await expect(page.getByTestId('inventory-assembly-add')).toBeDisabled();
  await page
    .getByTestId('inventory-assembly-draft')
    .getByRole('button', { name: 'Remove' })
    .last()
    .click();
  await page.getByTestId('inventory-assembly-create').click();
  await page.getByRole('checkbox', { name: /Define from collection/ }).check();
  await page.getByTestId('detachment-field').getByRole('switch').first().check();
  await page.getByTestId('submit-button').click();
  await expect(page).toHaveURL(/\/rosters\/[0-9a-f-]+\/edit$/i);
  await page.reload();
  await expect(page.getByTestId('collection-validation')).toContainText('All models accounted for');
  await page.getByRole('button', { name: 'Add from collection' }).click();
  await expect(assembly).toContainText('10 available for this roster');
  await expect(whole).toHaveCount(0);
  const stored = await request.get(url, { headers });
  expect(stored.ok()).toBe(true);
  expect((await stored.json()).items).toEqual(collection.items);
});
