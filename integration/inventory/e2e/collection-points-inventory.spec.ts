import { randomUUID } from 'node:crypto';
import type { depot } from '@depot/core';
import { test, expect } from './fixtures';

test('estimates complete 40K units, configured costs, and copy brackets without changing stock', async ({
  page,
  request,
  e2eProfileId
}) => {
  const catalogue = await request.get('/data/factions/orks/datasheets/000000016.json');
  await expect(catalogue).toBeOK();
  const { id, slug, name, factionSlug, modelCosts } = (await catalogue.json()) as depot.Datasheet;
  const reference = { id, slug, name, factionSlug };
  const modelCost = modelCosts.find(
    ({ description, cost }) => description === '10 models' && cost === '90'
  );
  expect(modelCost).toBeDefined();

  const collection: depot.StoredCollection = {
    id: randomUUID(),
    name: 'Boyz points estimate',
    factionId: 'ORK',
    factionSlug,
    points: { current: 90 },
    items: [
      {
        id: randomUUID(),
        datasheet: reference,
        modelCost: modelCost!,
        selectedWargear: [],
        state: 'built'
      }
    ],
    inventory: [
      {
        id: 'built-stock',
        datasheet: reference,
        quantity: 53,
        state: 'built',
        role: '',
        loadout: null,
        equipment: []
      },
      {
        id: 'sprue-stock',
        datasheet: reference,
        quantity: 10,
        state: 'sprue',
        role: '',
        loadout: null,
        equipment: []
      },
      {
        id: 'unpriced-stock',
        datasheet: { id: 'unlisted', slug: 'unlisted', name: 'Unlisted model', factionSlug },
        quantity: 1,
        state: 'battle-ready',
        role: '',
        loadout: null,
        equipment: []
      }
    ]
  };
  const apiPath = `/api/collections/${collection.id}`;
  const headers = { 'x-depot-profile-id': e2eProfileId };
  await expect(await request.put(apiPath, { headers, data: collection })).toBeOK();
  const before = await request.get(apiPath, { headers });
  await expect(before).toBeOK();
  const original = await before.json();

  const writes: string[] = [];
  page.on('request', (sent) => {
    if (sent.method() !== 'GET' && new URL(sent.url()).pathname === apiPath)
      writes.push(sent.method());
  });

  const collectionPath = `/collections/${collection.id}`;
  await page.goto(collectionPath);
  const trigger = page.getByRole('button', { name: 'Estimate points', exact: true });
  await trigger.press('Enter');

  const sheet = page.getByRole('dialog', { name: 'Collection points estimate', exact: true });
  const filter = sheet.getByLabel('Build state', { exact: true });
  const total = sheet.getByTestId('collection-point-total');
  await expect(filter).toHaveValue('all');
  await expect(total).toHaveText('640 pts');
  await expect(sheet).toContainText('63 models owned');
  await expect(sheet).toContainText('3 models excluded');
  await expect(sheet).toContainText('2 × 20 models · 180 pts each');
  await expect(sheet).toContainText('1 × 20 models · 190 pts each');

  await filter.selectOption('built');
  await expect(total).toHaveText('550 pts');
  await expect(sheet).toContainText('53 models owned');
  await expect(sheet).toContainText('1 × 10 models · 100 pts each');
  await expect(sheet).not.toContainText('Unlisted model');

  const [datasheet] = await Promise.all([
    page.context().waitForEvent('page'),
    sheet.getByRole('link', { name: /^Boyz/ }).click()
  ]);
  await expect(datasheet).toHaveURL(`/faction/${factionSlug}/datasheet/${slug}`);
  await expect(datasheet.getByRole('heading', { name: 'Boyz', exact: true }).first()).toBeVisible();
  await datasheet.close();
  await expect(filter).toHaveValue('built');

  expect(
    await sheet.evaluate((dialog) =>
      [document.documentElement, dialog, ...dialog.children].every(
        (element) => element.scrollWidth <= element.clientWidth + 1
      )
    )
  ).toBe(true);

  await filter.selectOption('battle-ready');
  await expect(sheet).toContainText('No points available');
  await expect(sheet).toContainText('Unlisted model');

  await filter.selectOption('parade-ready');
  await expect(sheet).toContainText('No models in this build state.');
  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page).toHaveURL(collectionPath);

  expect(writes).toEqual([]);
  const after = await request.get(apiPath, { headers });
  await expect(after).toBeOK();
  expect(await after.json()).toEqual(original);
});
