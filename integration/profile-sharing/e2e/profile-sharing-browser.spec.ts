import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';

for (const viewport of [{ width: 1280, height: 900 }, { width: 390, height: 844 }, { width: 360, height: 800 }]) {
  test(`manage and open profile shares at ${viewport.width}px`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.setViewportSize(viewport);
    const addProfile = async (displayName: string) => {
      const created = await page.request.post('/api/profiles', { data: { displayName } });
      await expect(created).toBeOK();
      return (await created.json() as { id: string }).id;
    };
    const ownerName = `Sharing owner ${randomUUID().slice(0, 8)}`;
    const recipientName = `Sharing recipient ${randomUUID().slice(0, 8)}`;
    const owner = await addProfile(ownerName);
    const recipient = await addProfile(recipientName);
    const select = async (profileId: string) => {
      await expect(await page.request.post(`/api/profiles/${profileId}/select`)).toBeOK();
    };
    const headers = { 'x-depot-profile-id': owner };

    for (const kind of ['rosters', 'collections'] as const) {
      const id = randomUUID();
      let name = `Shared ${kind} ${id.slice(0, 8)}`;
      const owningRoute = `/${kind}/${id}`;
      const incomingRoute = `/${kind}/shared~${owner}~${id}`;
      const document = {
        id, name, factionId: 'space-marines', factionSlug: 'space-marines',
        ...(kind === 'rosters'
          ? { units: [], detachments: [], enhancements: [], points: { current: 0, max: 2000 } }
          : { items: [], points: { current: 0 } })
      };
      await expect(await page.request.put(`/api${owningRoute}`, { headers, data: document })).toBeOK();
      try {
        await select(owner);
        await page.goto(owningRoute);
        await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
        await page.getByRole('button', { name: 'Manage access', exact: true }).click();
        const dialog = page.getByRole('dialog', { name: 'Manage access' });
        await expect(dialog).toBeVisible();

        await dialog.getByLabel('Who can access this?').selectOption('all');
        await expect(dialog.getByLabel('Default access')).toHaveValue('edit');
        await dialog.getByRole('button', { name: 'Save access' }).click();
        await expect(dialog).toBeHidden();

        await select(recipient);
        await page.goto(`/${kind}`);
        await expect(page.getByText(`Shared by ${ownerName}`, { exact: false })).toBeVisible();
        await page.goto(incomingRoute);
        await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
        const edit = kind === 'rosters'
          ? page.getByRole('button', { name: 'Edit roster units' })
          : page.getByTestId('add-collection-units-button');
        await expect(edit).toBeVisible();
        await expect(page.getByRole('button', { name: 'Manage access', exact: true })).toHaveCount(0);

        if (kind === 'rosters') {
          await page.goto(`${incomingRoute}/details`);
          await page.getByRole('switch', { name: 'Select Gladius Task Force', exact: true }).check();
          name += ' edited';
          await page.getByLabel('Roster Name').fill(name);
          await page.getByRole('button', { name: 'Save roster details' }).click();
          await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
        } else {
          await page.getByRole('button', { name: 'Edit collection' }).click();
          const editSheet = page.getByTestId('edit-collection-sheet');
          await expect(editSheet.getByLabel('Name')).toHaveValue(name);
          name += ' edited';
          await editSheet.getByLabel('Name').fill(name);
          await editSheet.getByRole('button', { name: 'Save' }).click();
          await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
        }

        await select(owner);
        await page.goto(owningRoute);
        await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
        await page.getByRole('button', { name: 'Manage access', exact: true }).click();
        await dialog.getByLabel('Who can access this?').selectOption('selected');
        await dialog.getByRole('checkbox', { name: recipientName, exact: true }).check();
        const recipientAccess = dialog.getByLabel(`Access for ${recipientName}`, { exact: true });
        await expect(recipientAccess).toHaveValue('edit');
        await recipientAccess.selectOption('view');
        await dialog.getByRole('button', { name: 'Save access' }).click();
        await expect(dialog).toBeHidden();

        await select(recipient);
        await page.goto(incomingRoute);
        await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
        await expect(page.getByText('View only', { exact: false })).toBeVisible();
        await expect(edit).toHaveCount(0);
        if (kind === 'collections') {
          await expect(page.getByRole('button', { name: 'Edit collection' })).toHaveCount(0);
        }
        expect(await page.evaluate(() => window.document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);

        await page.goto(`${incomingRoute}/${kind === 'rosters' ? 'details' : 'add-units'}`);
        await expect(page.getByText(/is view only/i)).toBeVisible();
      } finally {
        await page.request.delete(`/api${owningRoute}`, { headers });
      }
    }
  });
}
