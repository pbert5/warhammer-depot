import { expect, test } from './fixtures';
import type { APIRequestContext } from '@playwright/test';

type Personal = {
  version: 1;
  packId: string;
  values: Record<string, string>;
  favourites: string[];
};

const profileHeaders = (profileId: string, extra: Record<string, string> = {}) => ({
  'x-depot-profile-id': profileId,
  ...extra
});

async function readPersonal(request: APIRequestContext, profileId: string) {
  const response = await request.get('/api/profile-configuration', {
    headers: profileHeaders(profileId)
  });
  expect(response.ok()).toBe(true);
  return {
    value: (await response.json()) as Personal,
    etag: response.headers()['etag']
  };
}

test.describe('Depot configuration', () => {
  test('switches packs and persists profile-local overrides, including reset', async ({ page, request, e2eProfileId }) => {
    const initial = await readPersonal(request, e2eProfileId);
    expect(initial.value.packId).toBe('base');

    await page.goto('/settings/configuration');
    await expect(page.getByTestId('configuration-editor')).toBeVisible();
    const pack = page.getByLabel('Configuration pack');
    await pack.selectOption('tabletop');
    await expect(pack).toHaveValue('tabletop');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Saved to your profile.')).toBeVisible();

    const switched = await readPersonal(request, e2eProfileId);
    expect(switched.value.packId).toBe('tabletop');
    expect(switched.value.values).not.toHaveProperty('catalogueSize');

    // Seed a personal value through the same ETag-guarded endpoint used by the
    // provider, then prove the editor displays and can remove only that value.
    const override: Personal = {
      ...switched.value,
      values: { ...switched.value.values, textScale: '123' }
    };
    const saved = await request.put('/api/profile-configuration', {
      headers: profileHeaders(e2eProfileId, {
        'content-type': 'application/json',
        'if-match': switched.etag
      }),
      data: override
    });
    expect(saved.status()).toBe(200);

    await page.reload();
    await expect(page.getByTestId('configuration-editor')).toBeVisible();
    await page.getByRole('button', { name: 'Appearance' }).click();
    const scale = page.getByLabel('Edit Text scale',{exact:true});
    await expect(scale).toHaveValue('123');
    await page.getByRole('button', { name: 'Reset Text scale' }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Saved to your profile.')).toBeVisible();

    const reset = await readPersonal(request, e2eProfileId);
    expect(reset.value.packId).toBe('tabletop');
    expect(reset.value.values).not.toHaveProperty('textScale');
  });

  test('rejects stale profile writes without changing the last good profile data', async ({ request, e2eProfileId }) => {
    const current = await readPersonal(request, e2eProfileId);
    const first = await request.put('/api/profile-configuration', {
      headers: profileHeaders(e2eProfileId, {
        'content-type': 'application/json',
        'if-match': current.etag
      }),
      data: { ...current.value, values: { ...current.value.values, modelSize: '31' } }
    });
    expect(first.status()).toBe(200);

    const stale = await request.put('/api/profile-configuration', {
      headers: profileHeaders(e2eProfileId, {
        'content-type': 'application/json',
        'if-match': current.etag
      }),
      data: { ...current.value, values: { ...current.value.values, modelSize: '99' } }
    });
    expect(stale.status()).toBe(412);
    await expect(stale.json()).resolves.toEqual(expect.objectContaining({ error: expect.stringMatching(/stale/i) }));

    const after = await readPersonal(request, e2eProfileId);
    expect(after.value.values.modelSize).toBe('31');
  });

  test('exports shared configuration and the profile separately', async ({ page }) => {
    await page.goto('/settings/configuration?sheet=transfer');
    await expect(page.getByTestId('configuration-editor')).toBeVisible();

    const shared = page.waitForEvent('download');
    await page.getByLabel('Contents').selectOption('all');
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const sharedDownload = await shared;
    expect(sharedDownload.suggestedFilename()).toBe('depot-all.zip');
    expect((await sharedDownload.createReadStream())?.readable).toBe(true);

    const personal = page.waitForEvent('download');
    await page.getByLabel('Contents').selectOption('personal');
    await page.getByRole('button', { name: 'Export', exact: true }).click();
    const personalDownload = await personal;
    expect(personalDownload.suggestedFilename()).toBe('depot-personal.zip');
    const path = (await personalDownload.path())!;
    await page.getByLabel('Configuration pack').selectOption('compact');
    await page.getByRole('button',{name:'Save changes'}).click();
    await expect(page.getByText('Saved to your profile.')).toBeVisible();
    await page.getByLabel('Import file').setInputFiles(path);
    await page.getByRole('button',{name:'Apply import'}).click();
    await page.getByRole('button',{name:'Save changes'}).click();
    await expect(page.getByText('Saved to your profile.')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Configuration pack')).not.toHaveValue('compact');
  });

  test('lists Boyz and Breaka Boyz with catalogue counts and roles', async ({ page }) => {
    await page.goto('/settings/configuration?sheet=units');
    await expect(page.getByTestId('configuration-editor')).toBeVisible();
    await page.getByRole('button', { name: 'Units' }).click();
    const units = page.getByTestId('configuration-units');
    await expect(units).toBeVisible();

    await units.getByLabel('Search units').fill('boyz');
    const boyz = units.getByTestId('unit-row-boyz');
    await expect(boyz).toContainText('Boyz');
    await expect(boyz).toContainText('Nob');
    await expect(boyz).toContainText('Boy');
    const breaka = units.getByTestId('unit-row-breaka-boyz');
    await expect(breaka).toContainText('Breaka Boyz');
    await expect(breaka).toContainText('Breaka Boy');
    await expect(breaka).toContainText('Nob');
    await expect(breaka.locator('td').nth(0)).toHaveText('6');
  });
});
