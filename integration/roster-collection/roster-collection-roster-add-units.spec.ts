import { type depot } from '@depot/core';
import { inventoryOptions } from '@depot/core/utils/collection';
import { test, expect, type Page } from './fixtures';
import { createRoster, resetClientState } from './utils';

const expectNoHorizontalOverflow = async (page: Page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => innerWidth)
  );
};

test('attaches a collection to an existing roster and adds from both sources', async ({
  page,
  request,
  e2eProfileId
}) => {
  await resetClientState(page);

  const boyzResponse = await request.get('/data/factions/orks/datasheets/000000016.json');
  expect(boyzResponse.ok()).toBe(true);
  const boyz: depot.Datasheet = await boyzResponse.json();
  const datasheet = { id: boyz.id, slug: boyz.slug, name: boyz.name, factionSlug: boyz.factionSlug };
  const modelCost = boyz.modelCosts.find(({ description }) => description === '20 models')!;
  const weapon = (label: string) => {
    const { id, name } = boyz.wargear.find((wargear) => wargear.name === label)!;
    return { id, name };
  };
  const inventory = inventoryOptions(boyz);
  const standardKit = (role: string) =>
    inventory.find((option) => option.role === role)!.variants.find(
      (variant) => variant.loadout === 'Standard'
    )!;
  const configuredUnit = {
    id: 'configured-boyz',
    datasheet,
    modelCost,
    selectedWargear: [{ ...weapon('Rokkit Launcha'), bearers: ['Boy 1'] }],
    selectedWargearAbilities: [],
    state: 'built' as const
  };
  const collection: depot.StoredCollection = {
    id: 'e2e-roster-source',
    name: 'Roster source collection',
    factionId: 'ORK',
    factionSlug: 'orks',
    items: [configuredUnit],
    points: { current: 180 },
    inventory: [
      {
        id: 'boy-stock',
        datasheet,
        quantity: 9,
        state: 'built',
        role: 'Boy',
        ...standardKit('Boy')
      },
      {
        id: 'nob-stock',
        datasheet,
        quantity: 1,
        state: 'built',
        role: 'Nob',
        ...standardKit('Nob')
      }
    ]
  };
  const otherFaction = {
    id: 'e2e-other-faction',
    name: 'Other faction collection',
    factionId: 'drukhari',
    items: [],
    points: { current: 0 }
  };
  const headers = { 'x-depot-profile-id': e2eProfileId };
  for (const document of [collection, otherFaction]) {
    expect((await request.put(`/api/collections/${document.id}`, { headers, data: document })).ok())
      .toBe(true);
  }

  const { rosterBaseUrl, rosterEditUrl } = await createRoster(page, { factionLabel: 'Orks' });
  const rosterId = rosterBaseUrl.split('/').pop()!;
  const readRoster = async (): Promise<depot.StoredRoster> => {
    const response = await request.get(`/api/rosters/${rosterId}`, { headers });
    expect(response.ok()).toBe(true);
    return response.json();
  };

  await expect(page.getByTestId('add-units-button')).toBeVisible();
  await page.getByRole('button', { name: 'Edit roster details' }).click();
  const collectionField = page.getByLabel('Collection', { exact: true });
  await expect(collectionField).toBeEnabled();
  await expect(collectionField.getByRole('option', { name: otherFaction.name })).toHaveCount(0);
  await collectionField.selectOption(collection.id);
  await page.getByRole('button', { name: 'Save roster details' }).click();
  await expect(page).toHaveURL(rosterEditUrl);
  expect((await readRoster()).collectionId).toBe(collection.id);

  const fromCollection = page.getByRole('button', { name: 'Add from collection', exact: true });
  const fromRules = page.getByRole('button', { name: 'Add from rules', exact: true });
  await expect(fromCollection).toBeVisible();
  await expect(fromRules).toBeVisible();
  await expectNoHorizontalOverflow(page);
  await fromCollection.click();
  await expect(page).toHaveURL(`${rosterBaseUrl}/add-units?source=collection`);

  const configuredToggle = page.getByTestId(`collection-selection-toggle-${configuredUnit.id}`);
  await configuredToggle.click();
  await expect(configuredToggle).toHaveAttribute('aria-pressed', 'true');
  const assemble = page.getByTestId('inventory-assembly-add');
  await expect(assemble).toBeEnabled();
  await assemble.click();
  await expectNoHorizontalOverflow(page);

  // Reject the first write. The selection stays editable and the server roster
  // remains untouched until the user retries the same confirmation.
  const writeUrl = `**/api/rosters/${rosterId}`;
  await page.route(writeUrl, (route) =>
    route.request().method() === 'PUT'
      ? route.fulfill({ status: 500, json: { error: 'Injected write failure' } })
      : route.continue()
  );
  const confirm = page.getByTestId('inventory-assembly-create');
  await confirm.click();
  await expect(page.getByText('Could not add units', { exact: true })).toBeVisible();
  await expect(configuredToggle).toHaveAttribute('aria-pressed', 'true');
  expect((await readRoster()).units).toHaveLength(0);
  await page.unroute(writeUrl);
  await confirm.click();
  await expect(page).toHaveURL(rosterEditUrl);
  await expect(page.getByTestId('roster-unit-card-boyz')).toHaveCount(2);

  const copied = (await readRoster()).units.find((unit) => unit.modelCost.description === '20 models');
  expect(copied?.id).toBeTruthy();
  expect(copied?.id).not.toBe(configuredUnit.id);
  expect(copied?.selectedWargear).toEqual(configuredUnit.selectedWargear);

  await fromRules.click();
  await expect(page).toHaveURL(`${rosterBaseUrl}/add-units`);
  await page.getByTestId('datasheet-search').fill('Hunta Rig');
  await page.getByTestId('add-datasheet-hunta-rig').click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(rosterEditUrl);
  await page.reload();
  await expect(page.getByTestId('roster-unit-card-hunta-rig')).toBeVisible();

  await page.getByRole('button', { name: 'Edit roster details' }).click();
  await expect(collectionField).toHaveValue(collection.id);
  await collectionField.selectOption({ label: 'No collection' });
  await page.getByRole('button', { name: 'Save roster details' }).click();
  await expect(page).toHaveURL(rosterEditUrl);
  await expect(page.getByTestId('add-units-button')).toBeVisible();
  await expect(fromCollection).toHaveCount(0);
  await expect(page.getByTestId('roster-unit-card-boyz')).toHaveCount(2);
  const stored = await readRoster();
  expect(stored.collectionId).toBeNull();
  expect(stored.units).toHaveLength(3);

  const source = await request.get(`/api/collections/${collection.id}`, { headers });
  expect(source.ok()).toBe(true);
  expect(await source.json()).toMatchObject({ items: [configuredUnit], inventory: collection.inventory });
});
