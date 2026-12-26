import { randomUUID } from 'node:crypto';
import { test, expect } from './fixtures';

test('estimates complete Age of Sigmar units across lots and identifies unpriced models', async ({
  page,
  request,
  e2eProfileId
}) => {
  const id = randomUUID();
  const apiPath = `/api/aos-collections/${id}`;
  const headers = { 'x-depot-profile-id': e2eProfileId };
  const created = await request.post('/api/aos-collections', {
    headers,
    data: {
      id,
      gameSystem: 'age-of-sigmar',
      kind: 'collection',
      version: 1,
      revision: 0,
      name: 'Stormcast points estimate',
      faction: 'Stormcast Eternals',
      notes: '',
      items: [
        {
          id: 'liberators-built',
          name: 'Liberators',
          quantity: 7,
          state: 'built',
          loadout: 'Warhammers',
          notes: ''
        },
        {
          id: 'liberators-sprue',
          name: 'Liberators',
          quantity: 3,
          state: 'sprue',
          loadout: '',
          notes: ''
        },
        {
          id: 'conversion',
          name: 'Converted Stormcast',
          quantity: 1,
          state: 'battle-ready',
          loadout: '',
          notes: ''
        }
      ]
    }
  });
  await expect(created).toBeOK();
  const original = await created.json();

  const writes: string[] = [];
  page.on('request', (sent) => {
    if (sent.method() !== 'GET' && new URL(sent.url()).pathname === apiPath)
      writes.push(sent.method());
  });

  const collectionPath = `/age-of-sigmar/collections/${id}`;
  await page.goto(collectionPath);
  const trigger = page.getByRole('button', { name: 'Estimate points', exact: true });
  await trigger.press('Enter');

  const sheet = page.getByRole('dialog', { name: 'Collection points estimate', exact: true });
  const filter = sheet.getByLabel('Build state', { exact: true });
  const total = sheet.getByTestId('collection-point-total');
  await expect(filter).toHaveValue('all');
  await expect(total).toHaveText('180 pts');
  await expect(sheet).toContainText('10 models owned');
  await expect(sheet).toContainText('2 × 5 models · 90 pts each');
  await expect(sheet).toContainText('Converted Stormcast');

  await filter.selectOption('built');
  await expect(total).toHaveText('90 pts');
  await expect(sheet).toContainText('7 models owned');
  await expect(sheet).toContainText('2 models excluded');
  await expect(sheet).not.toContainText('Converted Stormcast');

  const [reference] = await Promise.all([
    page.context().waitForEvent('page'),
    sheet.getByRole('link', { name: /^Liberators/ }).click()
  ]);
  await expect(reference).toHaveURL(/\/age-of-sigmar\/reference\?.*unit=Liberators/);
  await expect(reference.getByRole('heading', { name: 'Liberators', exact: true })).toBeVisible();
  await reference.close();
  await expect(filter).toHaveValue('built');

  await filter.selectOption('battle-ready');
  await expect(sheet).toContainText('No points available');
  await expect(sheet).toContainText('Converted Stormcast');
  await expect(sheet).toContainText('1 model excluded');
  expect(
    await sheet.evaluate((dialog) =>
      [document.documentElement, dialog, ...dialog.children].every(
        (element) => element.scrollWidth <= element.clientWidth + 1
      )
    )
  ).toBe(true);

  await page.keyboard.press('Escape');
  await expect(sheet).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page).toHaveURL(collectionPath);

  expect(writes).toEqual([]);
  const after = await request.get(apiPath, { headers });
  await expect(after).toBeOK();
  expect(await after.json()).toEqual(original);
});
