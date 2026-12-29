import { expect, test } from './fixtures';
import type { APIRequestContext, Locator } from '@playwright/test';
import { flightClips } from '../src/configuration/neon/flight-clips';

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

// The fixture reuses a worker profile across files. These tests change persisted
// preferences, so restore its original state before the next scenario runs.
let beforeTest: Personal;
test.beforeEach(async ({ request, e2eProfileId }) => {
  beforeTest = (await readPersonal(request, e2eProfileId)).value;
});
test.afterEach(async ({ request, e2eProfileId }) => {
  if (!beforeTest) return;
  const current = await readPersonal(request, e2eProfileId);
  if (JSON.stringify(current.value) === JSON.stringify(beforeTest)) return;
  const restored = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: beforeTest
  });
  expect(restored.status()).toBe(200);
});

test.describe('Depot configuration', () => {
  test('switches packs and persists profile-local overrides, including reset', async ({
    page,
    request,
    e2eProfileId
  }) => {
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
    const picker = page.getByLabel('Configuration sheet', { exact: true });
    if (await picker.isVisible()) await picker.selectOption('appearance');
    else await page.getByRole('button', { name: 'Appearance' }).click();
    const scale = page.getByLabel('Edit Text scale', { exact: true });
    await expect(scale).toHaveValue('123');
    await page.getByRole('button', { name: 'Reset Text scale' }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Saved to your profile.')).toBeVisible();

    const reset = await readPersonal(request, e2eProfileId);
    expect(reset.value.packId).toBe('tabletop');
    expect(reset.value.values).not.toHaveProperty('textScale');
  });

  test('rejects stale profile writes without changing the last good profile data', async ({
    request,
    e2eProfileId
  }) => {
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
    await expect(stale.json()).resolves.toEqual(
      expect.objectContaining({ error: expect.stringMatching(/stale/i) })
    );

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
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Saved to your profile.')).toBeVisible();
    await page.getByLabel('Import file').setInputFiles(path);
    await page.getByRole('button', { name: 'Apply import' }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Saved to your profile.')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Configuration pack')).not.toHaveValue('compact');
  });

  test('lists Boyz and Breaka Boyz with catalogue counts and roles', async ({ page }) => {
    await page.goto('/settings/configuration?sheet=units');
    await expect(page.getByTestId('configuration-editor')).toBeVisible();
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

test('shared defaults stay unpublished until reviewed and can be restored', async ({
  page,
  request
}) => {
  await page.goto('/settings/configuration?sheet=appearance');
  const read = async () => (await (await request.get('/api/configuration')).json()).base.spacing;
  const original = await read();
  const value = original === '13' ? '14' : '13';
  await page.getByLabel('Configuration scope').selectOption('base');
  await page.getByLabel('Edit Card spacing', { exact: true }).fill(value);
  await page.getByRole('button', { name: 'Save changes' }).click();
  const review = page.getByRole('dialog', { name: 'Review shared changes' });
  await expect(review).toContainText('spacing');
  await expect(review).toContainText(value);
  expect(await read()).toBe(original);
  await review.getByRole('button', { name: 'Publish reviewed changes' }).click();
  await expect(page.getByText('Shared configuration published.')).toBeVisible();
  expect(await read()).toBe(value);
  await page.getByRole('button', { name: 'Packs & history' }).click();
  await page.getByRole('button', { name: 'Restore previous revision' }).click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await review.getByRole('button', { name: 'Publish reviewed changes' }).click();
  await expect(page.getByText('Shared configuration published.')).toBeVisible();
  expect(await read()).toBe(original);
});

test('copies a browser opt-out only when the player chooses to import it', async ({
  page,
  request,
  e2eProfileId
}) => {
  await page.addInitScript(() => localStorage.setItem('depot-machine-god', 'off'));
  await page.goto('/settings');
  const oldTheme = page.getByRole('checkbox', { name: /Visual theme .*Classic Depot/ });
  await expect(oldTheme).toBeChecked();
  expect((await readPersonal(request, e2eProfileId)).value.values.visualTheme).toBeUndefined();
  await page.getByRole('button', { name: 'Copy selected' }).click();
  await expect(page.getByRole('radio', { name: 'Classic Depot' })).toBeChecked();
  expect((await readPersonal(request, e2eProfileId)).value.values.visualTheme).toBe(
    'Classic Depot'
  );
});

test('keeps visual themes with their profiles across switches and reloads', async ({
  page,
  request,
  e2eProfileId
}) => {
  const initial = await readPersonal(request, e2eProfileId);
  const invalid = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': initial.etag }),
    data: { ...initial.value, values: { ...initial.value.values, visualTheme: 'neon' } }
  });
  expect(invalid.status()).toBe(400);

  const displayName = 'Theme profile ' + Date.now();
  const created = await request.post('/api/profiles', { data: { displayName, kind: 'e2e' } });
  await expect(created).toBeOK();
  const secondProfile = (await created.json()).id;
  const second = await readPersonal(request, secondProfile);
  const option = (name: string) => page.getByRole('radio', { name, exact: true });
  const check = async (name: string, token: string) => {
    await expect(option(name)).toBeEnabled();
    await expect(option(name)).toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-depot-theme', token);
  };
  const fits = async () => {
    const main = page.locator('#app-content');
    expect(await main.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  };

  // Use the fixture cookie alone so the profile selector can switch identities in place.
  const adultArtRequests: string[] = [];
  page.on("request", request => {
    if (new URL(request.url()).pathname.startsWith("/slaanesh-art/")) adultArtRequests.push(request.url());
  });
  const adultArt = page.getByRole("checkbox", { name: "Show 18+ Slaanesh artwork" });
  const gallery = page.locator(".slaanesh-art-gallery");
  await page.context().setExtraHTTPHeaders({});
  await page.goto('/settings');
  await check('Material 3', 'material');
  await page.getByRole('button', { name: 'Open theme studio' }).click();
  await expect(page.getByTestId('theme-studio')).toBeVisible();
  await option('Machine God').click();
  await check('Machine God', 'machine-god');
  await expect(page.getByTestId('theme-studio')).not.toBeVisible();
  await option('Material 3').click();
  await check('Material 3', 'material');
  await page.getByRole('button', { name: 'Close theme studio' }).click();
  await option('Slaanesh').click();
  await check('Slaanesh', 'slaanesh');
  await expect(adultArt).not.toBeChecked();
  await expect(gallery).toHaveCount(0);
  expect(adultArtRequests).toEqual([]);
  await adultArt.check();
  await expect(page.locator("html")).toHaveAttribute("data-slaanesh-art");
  await expect(gallery.locator("img")).toHaveCount(3);
  await page.reload();
  await check('Slaanesh', 'slaanesh');
  await expect(adultArt).toBeChecked();
  await page.goto("/faction/orks");
  const roles = page.getByTestId("datasheet-role-character");
  await expect(roles).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("data-slaanesh-art");
  const frieze = () => page.locator("#app-content").evaluate(element =>
    getComputedStyle(element, "::before").backgroundImage
  );
  await expect.poll(frieze).toMatch(/stuck\.webp.*cabanel\.webp.*courbet\.webp/);
  await roles.click();
  await expect(roles).toHaveAttribute("aria-pressed", "true");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const animation = () => page.locator("html").evaluate(element => getComputedStyle(element, "::view-transition-new(root)").animationName);
  await expect.poll(animation).toBe("court-curtain-open");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await animation()).not.toBe("court-curtain-open");
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await fits();
  }
  await page.setViewportSize({ width: 1280, height: 844 });
  await page.goto("/settings");
  await check("Slaanesh", "slaanesh");
  await option('Matrix').click();
  await check('Matrix', 'matrix');
  await expect(page.locator("html")).not.toHaveAttribute("data-slaanesh-art");
  const signal = page.locator('.matrix-signal');
  await expect(signal).toHaveAttribute('aria-hidden', 'true');
  await expect(signal.locator('canvas')).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(signal.locator('.matrix-signal__sync')).toHaveCSS('animation-name', 'none');
  await page.reload();
  await check('Matrix', 'matrix');
  await option('WAAAGH!').click();
  await check('WAAAGH!', 'ork');
  expect((await readPersonal(request, e2eProfileId)).value.values.visualTheme).toBe('WAAAGH!');
  await page.reload();
  await check('WAAAGH!', 'ork');

  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await fits();
    await page.getByRole('tab', { name: /E2E/ }).click();
    // Repeated runs can create worker profiles with identical display names.
    const profiles = page.locator('[aria-label="e2e profiles"] button');
    const originalIndex = await profiles.evaluateAll((buttons) =>
      buttons.findIndex((button) => button.getAttribute('aria-pressed') === 'true')
    );
    expect(originalIndex).toBeGreaterThanOrEqual(0);
    await page.getByRole('button', { name: displayName }).click();
    await check('Material 3', 'material');
    await option("Slaanesh").click();
    await check("Slaanesh", "slaanesh");
    await expect(adultArt).not.toBeChecked();
    await expect(gallery).toHaveCount(0);
    await option('Classic Depot').click();
    await check('Classic Depot', 'classic');
    await option('WAAAGH!').click();
    await check('WAAAGH!', 'ork');
    await option('WAAAGH!').press('ArrowRight');
    await check('Transfem Puppygirl', 'puppygirl');
    await expect(option('Transfem Puppygirl')).toBeFocused();
    expect((await readPersonal(request, secondProfile)).value.values.visualTheme).toBe(
      'Transfem Puppygirl'
    );

    await page.getByRole('switch', { name: 'Extreme Puppygirl' }).click();
    await expect(page.locator('.puppynet-bar')).toBeVisible();
    await page.setViewportSize({ width: 360, height: 844 });
    await fits();
    await profiles.nth(originalIndex).click();
    await expect(page.locator('.puppynet-bar')).toHaveCount(0);
    await expect(page.locator('html')).not.toHaveAttribute('data-puppy-extreme');
    await check('WAAAGH!', 'ork');
    await fits();
  } finally {
    const current = await readPersonal(request, secondProfile);
    const restored = await request.put('/api/profile-configuration', {
      headers: profileHeaders(secondProfile, { 'if-match': current.etag }),
      data: second.value
    });
    await expect(restored).toBeOK();
  }
});

test('Extreme Puppygirl layers stay opt-in, pausable, responsive, and profile-scoped', async ({
  page,
  request,
  e2eProfileId
}) => {
  const sounds: Array<{ src: string; volume: number }> = [];
  await page.exposeFunction('recordPuppySound', (src: string, volume: number) => {
    sounds.push({ src, volume });
  });
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      void (
        window as unknown as {
          recordPuppySound?: (src: string, volume: number) => void;
        }
      ).recordPuppySound?.(this.currentSrc || this.src, this.volume);
      return Promise.resolve();
    };
  });
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Transfem Puppygirl', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-depot-theme', 'puppygirl');

  const extreme = page.getByRole('switch', { name: 'Extreme Puppygirl', exact: true });
  await expect(extreme).toBeVisible();
  await expect(extreme).not.toBeChecked();
  await expect(page.locator('html')).not.toHaveAttribute('data-puppy-extreme');

  await extreme.click();
  await expect(extreme).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-puppy-extreme', 'true');
  await page.waitForTimeout(450);
  expect(sounds.length).toBeGreaterThan(0);
  expect(sounds.at(-1)?.src).toMatch(/click/i);
  expect(sounds.at(-1)?.volume).toBeLessThanOrEqual(0.2);
  await expect
    .poll(async () => (await readPersonal(request, e2eProfileId)).value.values.puppyExtreme)
    .toBe('true');

  const probeText = 'Hello friend, welcome to the library!';
  await page.evaluate((text) => {
    const paragraph = document.createElement('p');
    paragraph.dataset.testid = 'puppy-copy-probe';
    paragraph.textContent = text;
    document.body.append(paragraph);
  }, probeText);
  const probeLocator = page.locator('[data-testid="puppy-copy-probe"]');
  await expect.poll(async () => await probeLocator.textContent()).not.toBe(probeText);

  await extreme.click();
  await expect(page.locator('html')).not.toHaveAttribute('data-puppy-extreme');
  await expect.poll(async () => await probeLocator.textContent()).toBe(probeText);
  await extreme.click();
  await expect(page.locator('html')).toHaveAttribute('data-puppy-extreme', 'true');

  const pause = page.getByRole('button', { name: 'Pause puppy animations', exact: true });
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(
    page.getByRole('button', { name: 'Resume puppy animations', exact: true })
  ).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-puppy-paused', '');

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('.puppy-parade')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);

  const pet = page.getByRole('button', { name: /^Pet the puppy\./ });
  await expect(pet).toBeVisible();
  await page.waitForTimeout(450);
  const beforePet = sounds.length;
  await pet.click();
  await page.waitForTimeout(100);
  expect(sounds.length).toBeGreaterThan(beforePet);
  expect(sounds.at(-1)?.src).toMatch(/woof/i);
  expect(sounds.at(-1)?.volume).toBeLessThanOrEqual(0.2);

  const intensity = page.getByRole('slider', { name: 'Sound intensity', exact: true });
  await expect(intensity).toBeVisible();
  await expect(intensity).toHaveValue('5');
  await intensity.fill('0');
  await expect(intensity).toHaveValue('0');
  const silentCount = sounds.length;
  await pet.click();
  await page.waitForTimeout(100);
  expect(sounds.length).toBe(silentCount);
  await intensity.fill('10');
  await expect(intensity).toHaveValue('10');
  await pet.click();
  await page.waitForTimeout(100);
  expect(sounds.length).toBeGreaterThan(silentCount);

  await page.reload();
  await expect(page.getByRole('radio', { name: 'Transfem Puppygirl', exact: true })).toBeChecked();
  await expect(page.getByRole('switch', { name: 'Extreme Puppygirl', exact: true })).toBeChecked();
  await expect(page.locator('html')).toHaveAttribute('data-puppy-extreme', 'true');
  await expect(page.getByRole('slider', { name: 'Sound intensity', exact: true })).toHaveValue(
    '10'
  );
  await page.getByRole('radio', { name: 'Machine God', exact: true }).click();
  await expect(page.locator('.puppynet-bar')).toHaveCount(0);
  await expect(extreme).toHaveCount(0);
  await page.getByRole('radio', { name: 'Transfem Puppygirl', exact: true }).click();
  await expect(extreme).toBeChecked();
  await expect(page.locator('.puppynet-bar')).toBeVisible();
});

test('PuppyNet keeps the buddy bubble on screen and reserves corner replies for the heart', async ({
  page
}) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Transfem Puppygirl', exact: true }).click();
  await page.getByRole('switch', { name: 'Extreme Puppygirl', exact: true }).click();
  const buddy = page.getByRole('button', { name: 'Pet Puppygirl goblin' });
  const heart = page.locator('.puppynet-counter');
  const speech = page.locator('.puppy-companion__speech');
  const corner = page.locator('.puppynet-pet');
  await expect(buddy.locator('.pixel-buddy')).toBeVisible();
  await page.getByRole('button', { name: 'Pause puppy animations' }).click();

  async function expectLocalReply() {
    await expect(speech).toBeVisible();
    await expect(corner).toHaveCount(0);
    const box = (await speech.boundingBox())!;
    const pet = (await buddy.boundingBox())!;
    expect(box.y).toBeGreaterThan(42);
    expect(box.y + box.height).toBeLessThanOrEqual(pet.y);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    expect(box.x).toBeLessThan(pet.x + pet.width / 2);
    expect(box.x + box.width).toBeGreaterThan(pet.x + pet.width / 2);
  }

  await buddy.click();
  await expectLocalReply();
  await heart.click();
  await expect(corner).toBeVisible();
  await expect(speech).toBeHidden();

  const start = (await buddy.boundingBox())!;
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
  await page.mouse.down();
  await page.mouse.move(1, 50, { steps: 5 });
  await page.mouse.up();
  await expect(heart).toHaveText('0002');
  expect((await buddy.boundingBox())!.x).toBeLessThan(20);
  await buddy.press('Enter');
  await expectLocalReply();
  await buddy.press('ArrowRight');
  expect((await buddy.boundingBox())!.x).toBeGreaterThan(20);
  await buddy.press('Space');
  await expectLocalReply();
  await expect(heart).toHaveText('0004');
});

test('PuppyNet confirms the exact collection name, action and permanent consequence', async ({
  page
}) => {
  const name = 'My New Roster ' + Date.now();
  await page.goto('/collections');
  await page.getByTestId('create-collection-button').click();
  await page.getByTestId('collection-name-input').fill(name);
  await page.getByTestId('collection-faction-field-select').selectOption({ index: 1 });
  await page.getByTestId('create-collection-submit').click();
  await expect(page).toHaveURL(/\/collections\/[0-9a-f-]{36}$/i);
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Transfem Puppygirl', exact: true }).click();
  const extreme = page.getByRole('switch', { name: 'Extreme Puppygirl' });
  await extreme.click();
  await expect(extreme).toBeChecked();
  await page.goto('/collections');
  await expect(page.locator('.puppynet-bar')).toBeVisible();
  const card = page.getByTestId(/^collection-card-/).filter({ hasText: name });
  const remove = card.getByTestId('delete-collection-button');
  let message = '';
  page.once('dialog', async (dialog) => {
    message = dialog.message();
    await dialog.dismiss();
  });
  await remove.click();
  expect(message).toContain('Are you sure, puppy girl?');
  expect(message).toContain(`delete "${name}"? This action cannot be undone.`);
  await expect(card).toBeVisible();
  page.once('dialog', (dialog) => dialog.accept());
  await remove.click();
  await expect(card).toHaveCount(0);
});

test('PuppyNet effects remember pet art, message pace, and original wording', async ({ page }) => {
  const sounds: string[] = [];
  await page.exposeFunction('recordPuppySound', (src: string) => sounds.push(src));
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      void (window as unknown as { recordPuppySound?: (src: string) => void }).recordPuppySound?.(
        this.currentSrc || this.src
      );
      return Promise.resolve();
    };
  });

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Transfem Puppygirl', exact: true }).click();
  await page.getByRole('switch', { name: 'Extreme Puppygirl', exact: true }).click();
  await expect(page.locator('.puppynet-bar')).toBeVisible();

  await page.getByRole('button', { name: 'PuppyNet effects', exact: true }).click();
  const effects = page.getByRole('dialog', { name: 'PuppyNet effects', exact: true });
  await expect(effects).toBeVisible();
  await effects.getByRole('button', { name: '8-bit', exact: true }).click();
  await expect(effects.getByLabel('Nyan Cat variant')).toHaveValue('nyan-cat');
  await expect(effects.getByLabel('Nyan Cat music')).toHaveValue('off');
  await effects.getByLabel('Nyan Cat variant').selectOption('lime');
  await effects.getByLabel('Nyan Cat music').selectOption('with-cat');
  await effects.getByRole('button', { name: 'Puppy snotling', exact: true }).click();
  await effects.getByLabel('Cat messages').selectOption('8');
  await effects.getByRole('button', { name: 'Save effects', exact: true }).click();
  await expect(effects).toBeHidden();
  await expect(page.locator('.puppy-parade[data-puppy-parade-style="pixel"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pet Puppy snotling' })).toBeVisible();

  const cat = page.locator('.puppy-runner').first();
  await expect(cat).toBeVisible();
  const before = await cat.getAttribute('aria-label');
  expect(before).toMatch(/^Pet Neon Cat/);
  await expect(cat.locator('img')).toHaveAttribute('src', /\/assets\/lime-.*\.gif$/);
  await cat.evaluate((element) => (element as HTMLButtonElement).click());
  await expect.poll(async () => cat.getAttribute('aria-label')).not.toBe(before);
  const after = await cat.getAttribute('aria-label');
  expect(after).not.toBe(before);
  await expect.poll(() => sounds.some((src) => /neon-.*wav/i.test(src))).toBe(true);

  await page.goto('/faction/orks/datasheet/boyz');
  await expect(page.locator('body')).toContainText('Girls');
  const body = await page.locator('body').innerText();
  expect(body).toContain('Girls');
  expect(body).not.toContain('Boyz');
  expect(body).toMatch(/packs?/i);
  expect(body).toMatch(/6[”"]|5\+|7\+/);

  await page.goto('/settings');
  await page.getByRole('button', { name: 'PuppyNet effects', exact: true }).click();
  const originalEffects = page.getByRole('dialog', { name: 'PuppyNet effects', exact: true });
  await expect(originalEffects.getByLabel('Nyan Cat variant')).toHaveValue('lime');
  await expect(originalEffects.getByLabel('Nyan Cat music')).toHaveValue('with-cat');
  await originalEffects.getByRole('checkbox', { name: 'Original wording', exact: true }).check();
  await originalEffects.getByRole('button', { name: 'Save effects', exact: true }).click();
  await expect(originalEffects).toBeHidden();
  await page.goto('/faction/orks/datasheet/boyz');
  await expect(page.locator('main')).toContainText('Every Boy is equipped with');
  await expect(page.locator('main')).toContainText('Boyz');
  await page.reload();
  await expect(page.locator('.puppy-parade[data-puppy-parade-style="pixel"]')).toBeVisible();
});

async function openNyanChooser(effects: Locator, layer: string) {
  await effects.getByRole('button', { name: layer, exact: true }).click();
  const title = layer === '3D model' ? layer : layer.toLowerCase();
  const chooser = effects.page().getByRole('dialog', { name: `Choose ${title}`, exact: true });
  await expect(chooser).toBeVisible();
  return chooser;
}

async function findNyanCard(chooser: Locator, query: string, id: string) {
  await chooser.getByRole('searchbox').fill(query);
  return chooser.locator(`[data-neon-asset-id="${id}"]`);
}

async function useOnlyNyanAsset(chooser: Locator, card?: Locator) {
  const clear = chooser.getByRole('button', { name: 'Clear selection', exact: true });
  if (await clear.isEnabled()) await clear.click();
  if (card) await card.click();
  await chooser.getByRole('button', { name: 'Done', exact: true }).click();
  await expect(chooser).toBeHidden();
}

test('quiet Nyan saves a background without loading pets, the news bar or sounds', async ({
  page, request, e2eProfileId
}) => {
  const current = await readPersonal(request, e2eProfileId);
  const saved = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: { ...current.value, values: {
      ...current.value.values, visualTheme: 'Nyan', neonExtreme: 'false',
      neonMusic: 'always', neonModel: 'glb-og', puppyNews: 'true', puppyCompanion: 'goblin'
    } }
  });
  expect(saved.ok()).toBe(true);
  const media: string[] = [];
  page.on('request', (req) => {
    if (/\/neon-models\/|\.(?:mp3|wav|ogg)$/.test(req.url())) media.push(req.url());
  });
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto('/settings');
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-neon-moving', 'true');
  await expect(page.locator('.puppynet, .neon-scene, .puppy-runner, model-viewer')).toHaveCount(0);
  await expect(page.getByRole('switch', { name: 'Extreme Nyan' })).not.toBeChecked();
  const opener = page.getByRole('button', { name: 'Nyan backgrounds' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Nyan backgrounds' });
  await expect(dialog.getByRole('button', { name: 'Flying cat' })).toHaveCount(0);
  await expect(dialog.getByRole('button', { name: 'Soundtrack' })).toHaveCount(0);
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  const choices = await openNyanChooser(dialog, 'Background');
  await useOnlyNyanAsset(choices, await findNyanCard(choices, 'Sunset Grid', 'backgrounds--x7'));
  await dialog.getByRole('checkbox', { name: 'Animate background' }).uncheck();
  await dialog.getByRole('button', { name: 'Save backgrounds' }).click();
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
  await page.reload();
  await expect(root).toHaveCSS('--neon-background-art', /backgrounds--x7/);
  await expect(root).toHaveAttribute('data-neon-moving', 'false');
  await expect(page.locator('.puppynet, .neon-scene')).toHaveCount(0);
  expect(media).toEqual([]);
  const updated = await readPersonal(request, e2eProfileId);
  expect(updated.value.values).toMatchObject({ neonExtreme: 'false', neonMusic: 'always', neonModel: 'glb-og' });
});

test('Nyan keeps mobile roamers mounted when scheduled launch times overlap', async ({
  page, request, e2eProfileId
}) => {
  const current = await readPersonal(request, e2eProfileId);
  const saved = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: { ...current.value, values: {
      ...current.value.values, visualTheme: 'Nyan', neonExtreme: 'true',
      neonLaunchLimit: '3', neonRoamerCount: '3', neonPropLimit: '0',
      neonLaunchBatch: '1', neonLaunchInterval: '1', neonLaunchJitter: '0',
      neonLaunchChance: '100', neonBannerChance: '100', neonCatPool: '["lime--gif"]',
      neonCatSize: '120', neonCatSizeSD: '0'
    } }
  });
  expect(saved.ok()).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await page.goto('/settings');
  const banners = page.locator('.puppy-runner');
  await expect(banners).toHaveCount(1);
  const second = page.locator('.neon-scene__wanderer').nth(1);
  await second.dispatchEvent('keydown', { key: 'ArrowLeft' });
  const original = await second.elementHandle();
  // A banner takes several seconds to cross. The next launch must wait
  // instead of removing a second roamer to make space.
  await page.clock.runFor(1100);
  await expect(banners).toHaveCount(1);
  expect(await original!.evaluate((node) => node.isConnected)).toBe(true);
  expect(await page.locator('.puppy-runner, .neon-scene__actor').count()).toBeLessThanOrEqual(3);
});

test('Nyan shares one cap across scheduled cats, roamers and floating props', async ({
  page, request, e2eProfileId
}) => {
  const current = await readPersonal(request, e2eProfileId);
  const saved = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: { ...current.value, values: {
      ...current.value.values, visualTheme: 'Nyan', neonRoamerCount: '1', neonLaunchLimit: '2',
      neonLaunchBatch: '2', neonLaunchChance: '100', neonLaunchInterval: '53', neonPropLimit: '4',
      neonCatPool: '["aqua--gif","lime--gif"]', neonBalloonPool: '["super-nyan-balloon--gif","heart-nyan-balloon--gif"]',
      neonMisc: 'misc--x81', neonModel: 'glb-og'
    } }
  });
  expect(saved.ok()).toBe(true);
  await page.goto('/settings');
  const all = page.locator('.puppy-runner, .neon-scene__actor');
  await expect(page.locator('.puppy-runner')).toHaveCount(2);
  await expect(all).toHaveCount(2);
  await page.getByRole('button', { name: 'Pause puppy animations' }).click();
  await expect(page.locator('.puppy-runner')).toHaveCount(0);
  await expect(page.locator('.neon-scene__wanderer')).toHaveCount(1);
  await expect(all).toHaveCount(2);
  await page.getByRole('switch', { name: 'Extreme Nyan' }).click();
  await expect(page.locator('.puppynet, .neon-scene')).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Extreme Nyan' })).not.toBeChecked();
  await expect(page.locator('.puppynet, .neon-scene')).toHaveCount(0);
});

test('Nyan mixes independent artwork layers and plays the selected soundtrack', async ({ page }) => {
  const artworkRequests: string[] = [];
  const playback: Array<{ src: string; action: string; loop: boolean }> = [];
  page.on('request', (request) => {
    if (/\/neon-(art|models)\//.test(request.url())) artworkRequests.push(request.url());
  });
  await page.exposeFunction('recordNeonPlayback', (event: (typeof playback)[number]) => {
    playback.push(event);
  });
  await page.addInitScript(() => {
    const record = (window as unknown as {
      recordNeonPlayback: (event: { src: string; action: string; loop: boolean }) => void;
    }).recordNeonPlayback;
    HTMLMediaElement.prototype.play = function () {
      void record({ src: this.currentSrc || this.src, action: 'play', loop: this.loop });
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function () {
      void record({ src: this.currentSrc || this.src, action: 'pause', loop: this.loop });
    };
  });

  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto('/settings');
  expect(artworkRequests).toEqual([]);
  await page.getByRole('radio', { name: 'Nyan', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-depot-theme', 'neon');
  const extreme = page.getByRole('switch', { name: 'Extreme Nyan' });
  await expect(extreme).not.toBeChecked();
  await extreme.click();
  await expect(extreme).toBeChecked();
  await page.getByRole('button', { name: 'Nyan effects', exact: true }).click();
  const effects = page.getByRole('dialog', { name: 'Nyan effects' });
  const cats = await openNyanChooser(effects, 'Flying cat');
  const neon = await findNyanCard(cats, 'Neon Cat', 'lime--gif');
  await expect(neon).toHaveAttribute('aria-pressed', 'true');
  await expect(neon.locator('img')).toHaveAttribute('src', /\/previews\/art\/lime\/lime--gif\.gif\.webp$/);
  await expect.poll(() => neon.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  expect(await cats.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');
  await expect(cats).toBeHidden();
  await expect(effects.getByRole('button', { name: 'Flying cat', exact: true })).toBeFocused();
  expect(await effects.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

  const balloons = await openNyanChooser(effects, 'Balloon');
  const backgrounds = balloons.getByRole('checkbox', { name: 'Show backgrounds' });
  await expect(backgrounds).not.toBeChecked();
  const balloonCards = balloons.locator('[data-neon-asset-id]');
  await balloons.getByRole('searchbox').fill('Cherry Blossom');
  await expect(balloonCards).toHaveCount(2);
  await backgrounds.check();
  await expect(balloonCards).toHaveCount(5);
  await expect(balloons.getByRole('button', { name: /sheet/i })).toHaveCount(0);
  expect(await balloons.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.keyboard.press('Escape');

  await effects.getByRole('slider', { name: 'Max on screen' }).press('End');
  await effects.getByRole('slider', { name: 'Max floating props' }).press('End');
  const background = await openNyanChooser(effects, 'Background');
  await expect(background.getByRole('checkbox', { name: 'Show backgrounds' })).toHaveCount(0);
  await useOnlyNyanAsset(background, await findNyanCard(background, 'Sunset Grid', 'backgrounds--x7'));
  const extraArt = await openNyanChooser(effects, 'Extra art');
  await useOnlyNyanAsset(extraArt, await findNyanCard(extraArt, 'Nyan Head', 'misc--x81'));
  const model = await openNyanChooser(effects, '3D model');
  const modelCard = await findNyanCard(model, 'glb-og', 'glb-og');
  await expect(modelCard.locator('img')).toHaveAttribute('src', /\/previews\/models\/glb\/og\.glb\.webp$/);
  await expect.poll(() => modelCard.locator('img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await useOnlyNyanAsset(model, modelCard);
  const music = await openNyanChooser(effects, 'Soundtrack');
  await (await findNyanCard(music, 'Nyan Cat Momo', 'momocat')).click();
  await effects.getByRole('group', { name: 'Music playback' }).getByRole('button', { name: 'Always', exact: true }).click();
  await effects.getByRole('button', { name: 'Save effects', exact: true }).click();
  await expect(effects).toBeHidden();

  await expect(page.locator('html')).toHaveCSS('--neon-background-art', /backgrounds--x7/);
  await expect(page.locator('.neon-scene__misc img')).toHaveAttribute('src', /misc--x81\.png$/);
  await expect(page.locator('model-viewer')).toHaveAttribute('src', '/neon-models/glb/og.glb');
  await expect(page.locator('model-viewer')).toHaveAttribute('auto-rotate', '');
  await expect.poll(() => playback.some(({ src, action, loop }) =>
    /momocat-.*\.mp3$/.test(src) && action === 'play' && loop
  )).toBe(true);
  await page.getByRole('button', { name: 'Pause puppy animations', exact: true }).click();
  await expect.poll(() => playback.some(({ src, action }) => /momocat-.*\.mp3$/.test(src) && action === 'pause')).toBe(true);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  await page.getByRole('button', { name: 'Nyan effects', exact: true }).click();
  const savedMusic = await openNyanChooser(effects, 'Soundtrack');
  await expect(await findNyanCard(savedMusic, 'Nyan Cat Momo', 'momocat')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await expect(effects.getByRole('group', { name: 'Music playback' }).getByRole('button', { name: 'Always' })).toHaveAttribute('aria-pressed', 'true');
  const savedBackground = await openNyanChooser(effects, 'Background');
  await expect(await findNyanCard(savedBackground, 'Sunset Grid', 'backgrounds--x7')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  const savedExtra = await openNyanChooser(effects, 'Extra art');
  await expect(await findNyanCard(savedExtra, 'Nyan Head', 'misc--x81')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(effects).toBeHidden();

  await page.goto('/faction/orks/datasheet/boyz');
  await expect(page.locator('main')).toContainText('Girls');
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Classic Depot', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-depot-theme', 'classic');
  await expect(page.locator('.neon-scene')).toHaveCount(0);
  expect(artworkRequests.filter((url) => url.includes('/neon-models/') && !url.endsWith('/og.glb'))).toEqual([]);
});

test('Nyan artwork travels through the scene and honors motion controls', async ({
  page,
  request,
  e2eProfileId
}) => {
  const current = await readPersonal(request, e2eProfileId);
  const saved = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: {
      ...current.value,
      values: {
        ...current.value.values,
        visualTheme: 'Nyan',
        neonLaunchLimit: '8',
        neonPropLimit: '4',
        neonCat: 'lime--gif',
        neonBalloon: 'super-nyan-balloon--gif',
        neonWinky: 'winky--x2',
        neonMisc: 'misc--x81',
        neonModel: 'glb-og',
        neonMusic: 'off'
      }
    }
  });
  expect(saved.status()).toBe(200);

  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/settings');
  const scene = page.locator('.neon-scene');
  const wanderers = scene.locator('.neon-scene__wanderer');
  await expect(scene).toHaveAttribute('data-moving', 'true');
  await expect(wanderers).toHaveCount(3);
  await expect(wanderers.first()).toHaveAccessibleName(/Roamer 1/);
  await expect(page.locator('#app-content')).toHaveCSS('animation-play-state', 'running');
  await expect(page.locator('.puppy-runner')).toHaveCSS('pointer-events', 'auto');

  const actors = scene.locator('.neon-scene__actor');
  const positions = () => actors.evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).style.translate));
  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(actors).toHaveCount(7);
    expect(await actors.evaluateAll((nodes) => nodes.every((actor) =>
      actor.tagName === 'BUTTON' && getComputedStyle(actor).pointerEvents === 'auto'
        && getComputedStyle(actor).touchAction === 'none' && actor.getBoundingClientRect().width > 0
        && actor.getBoundingClientRect().height > 0
    ))).toBe(true);
    const initial = await positions();
    await expect.poll(async () => (await positions()).every((point, i) => point !== initial[i])).toBe(true);
  }

  await page.getByRole('button', { name: 'Pause puppy animations', exact: true }).click();
  await expect(scene).toHaveAttribute('data-moving', 'false');
  await expect(page.locator('#app-content')).toHaveCSS('animation-play-state', 'paused');
  const paused = await positions();
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  expect(await positions()).toEqual(paused);
  await page.getByRole('button', { name: 'Resume puppy animations', exact: true }).click();
  await expect.poll(positions).not.toEqual(paused);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(scene).toHaveAttribute('data-moving', 'false');
  await expect(page.locator('.puppy-runner')).toBeHidden();
  await expect(wanderers.first().locator('img')).not.toHaveAttribute('src', /\.gif$/);

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(scene).toHaveAttribute('data-moving', 'true');
  await page.getByRole('button', { name: 'Nyan effects', exact: true }).click();
  const effects = page.getByRole('dialog', { name: 'Nyan effects' });
  const cats = await openNyanChooser(effects, 'Flying cat');
  await useOnlyNyanAsset(cats);
  await effects.getByRole('button', { name: 'Save effects', exact: true }).click();
  await expect(effects).toBeHidden();
  await expect(wanderers).toHaveCount(0);
  await expect(page.locator('.puppy-runner')).toHaveCount(0);
  await expect(scene.locator('.neon-scene__winky')).toBeAttached();
  await page.getByRole('radio', { name: 'Classic Depot', exact: true }).click();
  await expect(scene).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-neon-moving');
});

test('Nyan launches a pool of cats and shuffles backgrounds and fonts on reload', async ({
  page,
  request,
  e2eProfileId
}) => {
  const current = await readPersonal(request, e2eProfileId);
  const catPool = ['lime--gif', 'angel--gif', 'aqua--gif'];
  const saved = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: {
      ...current.value,
      values: {
        ...current.value.values,
        visualTheme: 'Nyan',
        neonCatPool: JSON.stringify(catPool),
        neonBalloonPool: JSON.stringify(['super-nyan-balloon--gif', 'heart-nyan-balloon--gif']),
        neonBackgroundPool: JSON.stringify(['backgrounds--x7', 'backgrounds--x19']),
        neonFontPool: JSON.stringify(['pixelify-sans', 'silkscreen']),
        neonBackgroundShuffle: 'true',
        neonFontShuffle: 'true',
        neonLaunchInterval: '4',
        neonLaunchChance: '100',
        neonLaunchJitter: '25',
        neonLaunchBatch: '2',
        neonLaunchLimit: '7',
        neonWinkyPool: '[]',
        neonPropLimit: '2'
      }
    }
  });
  expect(saved.status()).toBe(200);

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/settings');
  const flyers = page.locator('.puppy-runner[data-nyan-variant]:visible');
  const root = page.locator('html');
  await expect(flyers).toHaveCount(2);
  const variants = await flyers.evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).dataset.nyanVariant));
  expect(new Set(variants).size).toBe(2);
  expect(variants.every((id) => id && catPool.includes(id))).toBe(true);
  await expect(page.locator('.neon-scene__balloon')).toHaveCount(2);
  const background = await root.evaluate((element) => getComputedStyle(element).getPropertyValue('--neon-background-art'));
  const font = await root.getAttribute('data-nyan-font');
  expect(background).toMatch(/backgrounds--x(7|19)/);
  expect(font).toMatch(/^(pixelify-sans|silkscreen)$/);

  await page.reload();
  await expect(root).toHaveAttribute('data-nyan-font', font === 'pixelify-sans' ? 'silkscreen' : 'pixelify-sans');
  await expect.poll(() => root.evaluate((element) =>
    getComputedStyle(element).getPropertyValue('--neon-background-art')
  )).toMatch(background.includes('backgrounds--x7') ? /backgrounds--x19/ : /backgrounds--x7/);
  await expect(flyers).toHaveCount(2);

  await page.getByRole('button', { name: 'Pause puppy animations' }).click();
  await expect(flyers).toHaveCount(0);
  await page.getByRole('button', { name: 'Resume puppy animations' }).click();
  await expect(flyers).toHaveCount(2);

  await page.getByRole('button', { name: 'Nyan effects', exact: true }).click();
  const effects = page.getByRole('dialog', { name: 'Nyan effects' });
  const chance = effects.getByRole('slider', { name: 'Cat launch chance', exact: true });
  await chance.press('Home');
  await expect(chance).toHaveValue('0');
  await effects.getByRole('button', { name: 'Save effects', exact: true }).click();
  await expect(effects).toBeHidden();
  await expect(flyers).toHaveCount(0);
  // Each slot can be between trips after a collision. Check all three
  // independently, without requiring a simultaneous return from the edge.
  await Promise.all([1, 2, 3].map((slot) =>
    expect(page.locator(`.neon-scene__wanderer[aria-label$="Roamer ${slot}"]`)).toHaveCount(1)
  ));
});

test('Nyan catches the whole sprite, follows the content scroll only and flies after release', async ({
  page, request, e2eProfileId
}) => {
  const current = await readPersonal(request, e2eProfileId);
  const saved = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: { ...current.value, values: {
      ...current.value.values, visualTheme: 'Nyan', neonRoamerCount: '1',
      neonCatSize: '128', neonCatSizeSD: '0', neonLaunchInterval: '0',
      neonWinkyPool: '[]', neonBalloonPool: '[]', puppyCompanion: 'none'
    } }
  });
  expect(saved.ok()).toBe(true);
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto('/settings');
  const cat = page.locator('.neon-scene__wanderer');
  await expect(cat).toHaveCSS('width', '128px');
  const counter = page.locator('.puppynet-counter');
  const grab = async () => {
    await expect(cat).toBeInViewport({ ratio: 0.9 });
    const rect = (await cat.boundingBox())!;
    const x = Math.round(rect.x + rect.width / 2);
    const y = Math.round(rect.y + rect.height / 2);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await expect(cat).toHaveAttribute('data-dragging', 'true');
    // The sprite can travel between reading its box and pressing the button.
    // A grab preserves the actual contact point, including off-center grabs.
    const caught = (await cat.boundingBox())!;
    return { x: caught.x + caught.width / 2 - x, y: caught.y + caught.height / 2 - y };
  };
  await grab();
  await page.mouse.move(100, 300);
  // Wait past the flick sampling window to exercise a gentle drop.
  await page.waitForTimeout(130);
  await page.mouse.up();
  await expect(cat).toHaveAttribute('data-dragging', 'false');
  const drift = () => page.evaluate(async () => {
    const main = document.querySelector('#app-content')!;
    const sprite = document.querySelector('.neon-scene__wanderer')!;
    const centerY = () => {
      const { y, height } = sprite.getBoundingClientRect();
      return y + height / 2;
    };
    const y = centerY();
    main.scrollTop += 125;
    const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
    const start = await frame();
    const early = centerY() - y;
    while ((await frame()) - start < 170) { /* coast without another scroll */ }
    return { early, late: centerY() - y };
  });
  const navDrift = await drift();
  expect(Math.abs(navDrift.late)).toBeLessThan(32);
  const contact = await grab();
  await page.mouse.move(660 - contact.x, 280 - contact.y);
  await page.evaluate(() => { document.querySelector('#app-content')!.scrollTop = 0; });
  await page.waitForTimeout(130);
  const held = (await cat.boundingBox())!;
  expect(held.x + held.width / 2).toBeCloseTo(660, -1);
  expect(held.y + held.height / 2).toBeCloseTo(280, -1);
  expect(await cat.evaluate((button) => {
    const image = button.querySelector('img')!;
    const rect = image.getBoundingClientRect();
    const radians = parseFloat(getComputedStyle(button).rotate) * Math.PI / 180;
    return [-0.45, 0, 0.45].every((offset) =>
      document.elementFromPoint(
        rect.x + rect.width / 2 + image.offsetWidth * offset * Math.cos(radians),
        rect.y + rect.height / 2 + image.offsetWidth * offset * Math.sin(radians)
      ) === button
    );
  })).toBe(true);
  await page.mouse.up();
  const motion = await drift();
  expect(motion.late).toBeLessThan(motion.early - 12);
  expect(motion.late).toBeGreaterThan(-65);
  await expect(counter).toHaveText('0000');
  await grab();
  await page.mouse.move(500, 350);
  await page.waitForTimeout(130);
  await page.mouse.move(605, 305, { steps: 4 });
  const released = (await cat.boundingBox())!;
  await page.mouse.up();
  await expect.poll(async () => (await cat.boundingBox())!.x).toBeGreaterThan(released.x + 12);
  await expect(cat).toHaveAttribute('data-facing', 'right');
  await expect(cat.locator('img')).toHaveCSS('scale', 'none');
  await expect(cat).not.toBeFocused();
  // A page-sized scroll should no longer fling the cat offscreen.
  await page.evaluate(() => { document.querySelector('#app-content')!.scrollTop += 1200; });
  await page.waitForTimeout(200);
  await expect(cat).toBeInViewport();
  await expect(counter).toHaveText('0000');

  await page.getByRole('button', { name: 'Nyan effects', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Nyan effects' });
  await dialog.getByRole('slider', { name: 'Roamers on screen' }).press('Home');
  await dialog.getByRole('slider', { name: 'Banner chance' }).press('End');
  const soup = dialog.getByRole('slider', { name: 'Soup' });
  await expect(soup).toHaveValue('0');
  await soup.press('End');
  await expect(soup).toHaveAttribute('aria-valuetext', '100 percent');
  await dialog.getByRole('checkbox', { name: 'Limit boosts from bigger cats' }).check();
  const damping = dialog.getByRole('slider', { name: 'Yeet damping' });
  await expect(damping).toHaveAttribute('aria-valuetext', '100 percent');
  await damping.press('Home');
  await expect(damping).toHaveAttribute('aria-valuetext', '0 percent');
  await damping.press('ArrowRight');
  await expect(damping).toHaveAttribute('aria-valuetext', '0.001 percent');
  await dialog.getByRole('button', { name: 'Hard borders' }).click();
  await dialog.getByRole('slider', { name: 'Release borders after' }).press('End');
  await dialog.getByRole('button', { name: 'Hot potato' }).click();
  await dialog.getByRole('checkbox', { name: 'Collision immunity during throws' }).check();
  const follow = dialog.getByRole('slider', { name: 'Follow page scroll' });
  await expect(follow).toHaveValue('50');
  await follow.press('End');
  await dialog.getByRole('slider', { name: 'Cat launch interval' }).press('End');
  await dialog.getByRole('button', { name: 'Save effects' }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  const savedEffects = (await readPersonal(request, e2eProfileId)).value.values;
  expect(savedEffects.neonScrollPercent).toBe('200');
  expect(savedEffects.neonSoup).toBe('100');
  expect(savedEffects.neonLimitBoost).toBe('true');
  expect(savedEffects.neonYeetDamping).toBe('0.001');
  expect(savedEffects.neonBorders).toBe('hot');
  expect(savedEffects.neonBorderSeconds).toBe('120');
  expect(savedEffects.neonHitImmunity).toBe('true');
  const banner = page.locator('.puppy-runner[data-flight="banner"]');
  await expect(banner).toBeInViewport({ ratio: 0.95 });
  await expect(cat).toHaveCount(0);
  const caption = (await banner.locator('span').boundingBox())!;
  await page.mouse.move(caption.x + caption.width / 2, caption.y + caption.height / 2);
  await page.mouse.down();
  await expect(banner).toHaveAttribute('data-dragging', 'true');
  await page.mouse.move(760, 200);
  await page.waitForTimeout(130);
  await page.mouse.move(600, 200, { steps: 4 });
  await page.mouse.up();
  await expect(banner).toHaveAttribute('data-dragging', 'false');
  await expect(banner).toHaveAttribute('data-facing', 'left');
  await expect(banner.locator('img')).toHaveCSS('scale', '-1 1');
  await expect(banner.locator('span')).toHaveCSS('scale', 'none');
  await expect(banner).not.toBeFocused();
  await expect(counter).toHaveText('0000');
});

// The cat is 12 source pixels ahead of the center of these 52px sprites.
const flyingCatCenter = (cat: Locator) => cat.evaluate((button) => {
  const box = button.getBoundingClientRect();
  const radians = parseFloat(getComputedStyle(button).rotate) * Math.PI / 180 || 0;
  const scale = parseFloat(getComputedStyle(button).scale) || 1;
  const offset = 12 * (button as HTMLElement).offsetWidth * scale / 52 *
    ((button as HTMLElement).dataset.facing === 'left' ? -1 : 1);
  return {
    x: box.x + box.width / 2 + offset * Math.cos(radians),
    y: box.y + box.height / 2 + offset * Math.sin(radians)
  };
});

for (const { borders, width, muted, drag } of [
  { borders: 'none', width: 1440, muted: false },
  { borders: 'hot', width: 1440, muted: false },
  { borders: 'hot', width: 390, muted: true },
  { borders: 'hot', width: 360, muted: false },
  { borders: 'hot', width: 1440, muted: false, drag: 'catch' },
  { borders: 'hot', width: 390, muted: false, drag: 'swipe' }
]) {
  const outcome = drag ? `merge during a ${drag}` :
    borders === 'none' ? 'get dizzy when cold' : muted ? 'merge silently' : 'merge with one pop';
  test(`Nyan matching cats ${outcome} at ${width}px`, async ({
    page, request, e2eProfileId
  }) => {
    const current = await readPersonal(request, e2eProfileId);
    const saved = await request.put('/api/profile-configuration', {
      headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
      data: { ...current.value, values: {
        ...current.value.values, visualTheme: 'Nyan', neonExtreme: 'true', neonBorders: borders,
        neonYeetDamping: '0', neonRoamerCount: '3', neonLaunchLimit: '3', neonLaunchInterval: '0',
        neonCatSize: '128', neonCatSizeSD: '0', neonCatPool: '["aqua--gif","lime--gif"]',
        neonPropLimit: '0', neonMusic: 'off', puppyCompanion: 'none'
      } }
    });
    expect(saved.ok()).toBe(true);
    await page.setViewportSize({ width, height: 844 });
    await page.clock.install();
    await page.goto('/settings');
    const cats = page.locator('.neon-scene__wanderer');
    await expect(cats).toHaveCount(3);
    if (muted) await page.getByRole('slider', { name: 'Sound intensity' }).press('Home');
    await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 500));
    const played: string[] = [];
    await page.exposeFunction('recordSound', (kind: string) => played.push(kind));
    await page.evaluate(clips => {
      Math.random = () => 0.75;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
        start.call(this, when, offset, duration);
        if (!this.buffer || !duration) return;
        const length = Math.round(this.buffer.duration * 1000);
        const ms = Math.round((offset ?? 0) * 1000);
        const bank = Object.entries(clips).find(([, times]) =>
          times.at(-1) === length && times.slice(0, -1).includes(ms));
        if (bank) void (window as unknown as { recordSound: (kind: string) => Promise<void> })
          .recordSound(bank[0]);
      };
    }, flightClips);
    // The cast cycles, so the first and third slots have the same artwork.
    for (const cat of await cats.all()) await cat.dispatchEvent('keydown', { key: 'Home' });
    const start = await flyingCatCenter(cats.last());
    const target = await flyingCatCenter(cats.first());
    await page.mouse.move(start.x, start.y);
    await page.mouse.down();
    await expect(cats.last()).toHaveAttribute('data-dragging', 'true');
    // Approach from above the unrelated middle cat, even on narrow screens.
    await page.mouse.move(target.x, target.y + 110);
    await page.mouse.move(target.x + 210, target.y);
    await page.clock.runFor(112);
    await cats.first().dispatchEvent('keydown', { key: 'Home' });
    await page.mouse.move(target.x + 175, target.y);
    await page.mouse.move(target.x + 110, target.y);
    await page.mouse.up();
    if (drag) {
      // Grab the cold cat before the shot reaches it. Test both the animation
      // loop and a single pointer event that sweeps across the incoming cat.
      const touch = drag === 'swipe' ? await page.context().newCDPSession(page) : null;
      if (touch) {
        await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [target] });
      } else {
        await page.mouse.move(target.x, target.y);
        await page.mouse.down();
      }
      await expect(cats.first()).toHaveAttribute('data-dragging', 'true');
      const before = (await cats.first().boundingBox())!;
      const dx = touch ? 130 : 0;
      if (touch) {
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchMove', touchPoints: [{ x: target.x + dx, y: target.y }]
        });
      } else await page.clock.runFor(112);
      await expect(cats).toHaveCount(2);
      await expect(cats.first()).toHaveAttribute('data-dragging', 'true');
      await expect(cats.first()).toHaveAttribute('data-heat', '50');
      const merged = (await cats.first().boundingBox())!;
      expect(merged.x + merged.width / 2).toBeCloseTo(before.x + before.width / 2 + dx, 0);
      if (touch) {
        await touch.send('Input.dispatchTouchEvent', {
          type: 'touchMove', touchPoints: [{ x: target.x + dx, y: target.y + 44 }]
        });
        const moved = (await cats.first().boundingBox())!;
        expect(moved.y - merged.y).toBeCloseTo(44, 0);
        await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        await touch.detach();
      } else await page.mouse.up();
      await page.clock.runFor(16);
      await expect(cats.first()).toHaveAttribute('data-dragging', 'false');
    } else {
      await page.clock.runFor(144);
    }
    if (borders === 'hot') {
      await expect(cats).toHaveCount(2);
      await expect(cats.first()).toHaveAttribute('data-heat', '50');
      expect(await cats.first().evaluate(cat => Number(getComputedStyle(cat).scale) ** 2)).toBeCloseTo(2, 4);
      await expect(page.locator('[data-dizzy]')).toHaveCount(0);
    } else {
      await expect(cats).toHaveCount(3);
      await expect(page.locator('[data-dizzy]')).toHaveCount(2);
    }
    // The merge cue is rendered through the shared Web Audio graph. Other
    // actions such as grab remain observable, so classify each source by its
    // bank duration and offset before asserting the merge count.
    await expect.poll(() => played.filter(kind => kind === 'merge').length)
      .toBe(borders === 'hot' && !muted ? 1 : 0);
    if (!muted) await expect.poll(() => played).toContain('grab');
    await expect(page.locator('.puppynet-counter')).toHaveText('0000');
  });
}

test('Nyan splits a hot cat into two half-mass carriers at a mobile wall', async ({
  page, request, e2eProfileId
}) => {
  const current = await readPersonal(request, e2eProfileId);
  const saved = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: { ...current.value, values: {
      ...current.value.values, visualTheme: 'Nyan', neonExtreme: 'true', neonBorders: 'hot',
      neonYeetDamping: '0', neonBorderSeconds: '1', neonRoamerCount: '1', neonLaunchInterval: '0',
      neonCatSize: '128', neonCatSizeSD: '0', neonCatPool: '["aqua--gif"]', neonPropLimit: '0',
      puppyCompanion: 'none'
    } }
  });
  expect(saved.ok()).toBe(true);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await page.goto('/settings');
  const cats = page.locator('.neon-scene__wanderer');
  await expect(cats).toHaveCount(1);
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 700));
  const start = await flyingCatCenter(cats.first());
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await expect(cats.first()).toHaveAttribute('data-dragging', 'true');
  await page.mouse.move(100, 350);
  await page.clock.runFor(112);
  await page.mouse.move(145, 350);
  await page.mouse.move(200, 350);
  await page.mouse.up();
  await page.clock.runFor(176);
  await expect(cats).toHaveCount(1);
  await expect(cats.first()).toHaveAttribute('data-facing', 'left');
  await expect(cats.first()).toHaveAttribute('data-heat', '100');
  // Measuring only after the fan has opened misses a one-frame sideways jump.
  for (let i = 0; i < 16 && await cats.count() === 1; i++) await page.clock.runFor(16);
  await expect(cats).toHaveCount(2);
  const first = await flyingCatCenter(cats.first());
  const second = await flyingCatCenter(cats.last());
  expect(Math.hypot(first.x - second.x, first.y - second.y)).toBeLessThan(14);
  await expect(page.locator('[data-hot]')).toHaveCount(2);
  const halves = await cats.evaluateAll((buttons) => buttons.map((button) => ({
    scale: Number(getComputedStyle(button).scale), left: button.getBoundingClientRect().left,
    top: button.getBoundingClientRect().top, heat: button.getAttribute('data-heat'),
    facing: button.getAttribute('data-facing')
  })));
  for (const half of halves) {
    expect(half.scale ** 2).toBeCloseTo(0.5, 4);
    expect(half.facing).toBe('right');
    expect(half.heat).toBe('100');
  }
  await page.clock.runFor(48);
  const moved = await cats.evaluateAll((buttons) => buttons.map((button) => button.getBoundingClientRect().toJSON()));
  for (const [i, half] of halves.entries()) {
    expect(Math.hypot(half.left - moved[i].left, half.top - moved[i].top)).toBeCloseTo(72, 0);
  }
  expect(moved[1].top - moved[0].top).toBeGreaterThan(halves[1].top - halves[0].top + 30);
  await expect(page.locator('[data-hot]')).toHaveCount(2);
  await page.clock.runFor(1250);
  await expect(page.locator('[data-hot]')).toHaveCount(0);
  // The timer opens the walls. Angled shots can still be crossing the long
  // side of the viewport, especially after exchanging speed with a sibling.
  for (let i = 0; i < 20 && await cats.count(); i++) await page.clock.runFor(500);
  await expect(cats).toHaveCount(0);
});

test('Nyan lets a Roamer cross the balloon, then hit only the cat below it', async ({
  page, request, e2eProfileId
}) => {
  const current = await readPersonal(request, e2eProfileId);
  const saved = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: { ...current.value, values: {
      ...current.value.values, visualTheme: 'Nyan', neonExtreme: 'true', neonIntensity: 'max',
      neonRoamerCount: '1', neonLaunchLimit: '2', neonPropLimit: '1', neonLaunchInterval: '0',
      neonCatSize: '96', neonCatSizeSD: '0', neonCatPool: '["aqua--gif","lime--gif"]',
      neonBalloonPool: '["blue-nyan-balloon--gif"]', neonWinkyPool: '[]', neonMiscPool: '[]',
      neonModelPool: '[]', puppyCompanion: 'none'
    } }
  });
  expect(saved.ok()).toBe(true);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install();
  await page.goto('/settings');
  const cat = page.locator('.neon-scene__wanderer');
  const balloon = page.locator('.neon-scene__balloon');
  await expect(balloon).toBeVisible();
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
  // Keep the balloon facing right during the sweep. A random reversal mirrors
  // the offset artwork and moves its bounding box even without a collision.
  await page.evaluate(() => { Math.random = () => 0.75; });
  for (const actor of [cat, balloon]) await actor.dispatchEvent('keydown', { key: 'Home' });
  const start = await flyingCatCenter(cat);
  const rect = (await balloon.boundingBox())!;
  const pixel = Math.min(rect.width / 26, rect.height / 51);
  const x = rect.x + rect.width / 2;
  const y = rect.y + rect.height / 2;
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await expect(cat).toHaveAttribute('data-dragging', 'true');
  await page.mouse.move(x - 165, y - 17 * pixel);
  await page.mouse.move(x + 70, y - 17 * pixel);
  await page.clock.runFor(96);
  await expect(balloon).not.toHaveAttribute('data-dizzy', 'true');
  expect(Math.abs((await balloon.boundingBox())!.x - rect.x)).toBeLessThan(20);
  await page.mouse.move(x - 165, y - 17 * pixel);
  await page.mouse.move(x - 165, y + 11 * pixel);
  await page.mouse.move(x, y + 11 * pixel);
  await page.clock.runFor(96);
  await expect(balloon).toHaveAttribute('data-dizzy', 'true');
  await page.mouse.up();
});

test('Nyan cats can bat, throw and catch each other mid-rebound', async ({ page, request, e2eProfileId }) => {
  const current = await readPersonal(request, e2eProfileId);
  const saved = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: { ...current.value, values: {
      ...current.value.values, visualTheme: 'Nyan', neonExtreme: 'true',
      neonRoamerCount: '2', neonLaunchLimit: '2', neonPropLimit: '0', neonLaunchInterval: '0',
      neonCatSize: '128', neonCatSizeSD: '0', neonCatPool: '["aqua--gif","lime--gif"]',
      puppyCompanion: 'none'
    } }
  });
  expect(saved.ok()).toBe(true);
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.clock.install();
  await page.goto('/settings');
  const cats = page.locator('.neon-scene__wanderer');
  await expect(cats).toHaveCount(2);
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 1000));
  const grab = async (cat: Locator) => {
    const { x, y } = await flyingCatCenter(cat);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await expect(cat).toHaveAttribute('data-dragging', 'true');
  };
  const lineUp = async () => {
    for (const cat of [cats.first(), cats.last()]) await cat.dispatchEvent('keydown', { key: 'Home' });
    const target = await flyingCatCenter(cats.last());
    await grab(cats.first());
    await page.mouse.move(target.x - 330, target.y);
    return target;
  };

  // Sweep across a whole cat in one pointer event and stay grabbed.
  const target = await lineUp();
  await page.mouse.move(target.x + 50, target.y);
  await page.clock.runFor(16);
  expect(await cats.last().evaluate((el) => (el as HTMLElement).style.transform)).toContain('scale');
  await page.clock.runFor(112);
  await expect(cats.last()).toHaveAttribute('data-dizzy', 'true');
  expect((await flyingCatCenter(cats.last())).x).toBeGreaterThan(target.x + 110);
  expect((await flyingCatCenter(cats.first())).x).toBeCloseTo(target.x + 50, 0);
  await expect(cats.first()).not.toHaveAttribute('data-dizzy', 'true');
  await page.mouse.up();

  const throwAtTarget = async () => {
    await lineUp();
    // Age the diagonal setup drag out of the flick sample, then restore
    // the target to its starting point for a horizontal shot.
    await page.clock.runFor(112);
    await cats.last().dispatchEvent('keydown', { key: 'Home' });
    const aim = await flyingCatCenter(cats.last());
    await page.mouse.move(aim.x - 230, aim.y);
    await page.mouse.move(aim.x - 135, aim.y);
    await page.mouse.up();
    await expect(page.locator('[data-dizzy]')).toHaveCount(0);
    return aim;
  };

  // Grab the target before impact. It stays put and reflects the throw.
  const block = await throwAtTarget();
  await grab(cats.last());
  await page.clock.runFor(128);
  await expect(cats.first()).toHaveAttribute('data-dizzy', 'true');
  await expect(cats.first()).toHaveAttribute('data-facing', 'left');
  await expect(cats.last()).not.toHaveAttribute('data-dizzy', 'true');
  const rebound = await flyingCatCenter(cats.first());
  await page.clock.runFor(96);
  expect((await flyingCatCenter(cats.first())).x).toBeLessThan(rebound.x - 25);
  expect((await flyingCatCenter(cats.last())).x).toBeCloseTo(block.x, 0);
  // Drag away before release so the stationary block is not also a tap.
  await page.mouse.move(block.x + 60, block.y);
  await page.mouse.up();

  // Release short of a free target. Both should be dizzy on impact.
  await throwAtTarget();
  await page.clock.runFor(128);
  await expect(page.locator('[data-dizzy]')).toHaveCount(2);
  await expect(cats.last().locator('img')).toHaveCSS('animation-name', 'cat-wobble');
  await grab(cats.last());
  await page.mouse.move(1190, 300);
  await page.clock.runFor(1500);
  await expect(page.locator('[data-dizzy]')).toHaveCount(0);
  expect((await flyingCatCenter(cats.last())).x).toBeCloseTo(1190, 0);
  await page.mouse.up();
  const before = await flyingCatCenter(cats.first());
  await page.clock.runFor(96);
  expect(await flyingCatCenter(cats.first())).not.toEqual(before);
  await expect(page.locator('.puppynet-counter')).toHaveText('0000');
});

test.describe('Nyan touch targets', () => {
  test.use({ hasTouch: true });

  test('a tap on a cat over a theme button pets only the cat', async ({ page, request, e2eProfileId }) => {
    const current = await readPersonal(request, e2eProfileId);
    const saved = await request.put('/api/profile-configuration', {
      headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
      data: { ...current.value, values: {
        ...current.value.values, visualTheme: 'Nyan', neonRoamerCount: '1',
        neonCatSize: '132', neonCatSizeSD: '0', neonBalloonPool: '[]', neonWinkyPool: '[]',
        puppyCompanion: 'none'
      } }
    });
    expect(saved.ok()).toBe(true);
    await page.setViewportSize({ width: 360, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/settings');
    const cat = page.locator('.neon-scene__wanderer');
    await expect(cat).toBeVisible();
    const option = page.getByRole('radio', { name: 'Classic Depot', exact: true });
    await option.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    const target = (await option.boundingBox())!;
    const x = target.x + target.width / 2;
    const y = target.y + target.height / 2;
    const start = (await cat.boundingBox())!;
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 4 });
    await page.mouse.up();
    await page.touchscreen.tap(x, y);
    await expect(cat).toHaveCSS('outline-style', 'none');
    await expect(cat).not.toBeFocused();
    await expect(page.locator('.puppynet-counter')).toHaveText('0001');
    await expect(option).not.toBeChecked();
    await expect(page.locator('html')).toHaveAttribute('data-depot-theme', 'neon');
  });
});

test('Nyan props can be dragged, nudged, and reset', async ({ page, request, e2eProfileId }) => {
  const current = await readPersonal(request, e2eProfileId);
  const saved = await request.put('/api/profile-configuration', {
    headers: profileHeaders(e2eProfileId, { 'if-match': current.etag }),
    data: {
      ...current.value,
      values: { ...current.value.values, visualTheme: 'Nyan', neonWinky: 'winky--x2', neonBalloonPool: '[]', neonRoamerCount: '0' }
    }
  });
  expect(saved.status()).toBe(200);

  await page.setViewportSize({ width: 360, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/settings');
  const winky = page.getByRole('button', { name: /^Move Winky/ });
  await expect(winky).toBeVisible();
  const original = (await winky.boundingBox())!;
  const center = { x: original.x + original.width / 2, y: original.y + original.height / 2 };
  await page.mouse.move(center.x, center.y);
  await page.mouse.down();
  await page.mouse.move(center.x + 105, center.y - 80, { steps: 6 });
  await page.mouse.up();
  await expect(winky).toHaveAttribute('data-placed', 'true');
  const moved = (await winky.boundingBox())!;
  expect(moved.x).toBeGreaterThan(original.x + 80);
  expect(moved.y).toBeLessThan(original.y - 60);

  await page.reload();
  await expect(winky).toHaveAttribute('data-placed', 'true');
  const reloaded = (await winky.boundingBox())!;
  expect(reloaded.x).toBeCloseTo(moved.x, 0);
  expect(reloaded.y).toBeCloseTo(moved.y, 0);
  await winky.focus();
  await page.keyboard.press('ArrowLeft');
  await expect(winky).toHaveCSS('outline-style', 'solid');
  expect((await winky.boundingBox())!.x).toBeLessThan(reloaded.x - 15);
  await page.keyboard.press('Home');
  await expect(winky).toHaveAttribute('data-placed', 'false');
  expect((await winky.boundingBox())!.x).toBeCloseTo(original.x, 0);
  await winky.click();
  await expect(winky).not.toBeFocused();
  await expect(winky).toHaveCSS('outline-style', 'none');
});

test('Extreme WAAAGH layers stay profile-scoped, loud, responsive, and reversible', async ({
  page,
  request,
  e2eProfileId
}) => {
  const sounds: string[] = [];
  await page.exposeFunction('recordOrkSound', (src: string) => sounds.push(src));
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      void (window as unknown as { recordOrkSound?: (src: string) => void }).recordOrkSound?.(
        this.currentSrc || this.src
      );
      return Promise.resolve();
    };
  });
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'WAAAGH!', exact: true }).click();
  const extreme = page.getByRole('switch', { name: 'Extreme WAAAGH!', exact: true });
  await expect(extreme).toBeVisible();
  await extreme.click();
  await expect(page.locator('html')).toHaveAttribute('data-ork-extreme', 'true');
  await expect(page.locator('.ork-bar')).toBeVisible();
  await expect
    .poll(async () => (await readPersonal(request, e2eProfileId)).value.values.orkExtreme)
    .toBe('true');

  const probeText = 'Hello friend, welcome to the library!';
  await page.evaluate((text) => {
    const paragraph = document.createElement('p');
    paragraph.dataset.orkProbe = 'true';
    paragraph.textContent = text;
    document.body.append(paragraph);
  }, probeText);
  const probe = page.locator('[data-ork-probe]');
  await expect.poll(async () => probe.textContent()).not.toBe(probeText);
  await extreme.click();
  await expect(page.locator('html')).not.toHaveAttribute('data-ork-extreme');
  await expect.poll(async () => probe.textContent()).toBe(probeText);
  await extreme.click();

  const effects = page.getByRole('button', { name: 'WAAAGH! effects', exact: true });
  await effects.click();
  const dialog = page.getByRole('dialog', { name: 'WAAAGH! effects', exact: true });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(effects).toBeFocused();
  await effects.click();
  await dialog.getByRole('button', { name: '8-bit', exact: true }).click();
  await dialog.getByRole('button', { name: 'Squig', exact: true }).click();
  await dialog.getByLabel('Buggy messages').selectOption('8');
  await dialog.getByRole('button', { name: 'Save effects', exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator('.ork-parade[data-ork-parade-style="pixel"]')).toBeVisible();
  await expect(page.locator('.ork-companion__hit')).toBeVisible();

  const intensity = page.getByRole('slider', { name: 'Sound intensity', exact: true });
  await intensity.fill('0');
  const silentCount = sounds.length;
  await page.getByRole('button', { name: /^Krump da button/ }).click();
  await expect.poll(() => sounds.length).toBe(silentCount);
  await intensity.fill('10');
  await page.getByRole('button', { name: /^Krump da button/ }).click();
  await expect.poll(() => sounds.some((src) => /ork-(?:boost|clank|dakka)/i.test(src))).toBe(true);

  const racer = page.locator('.ork-racer');
  await expect(racer).toBeVisible();
  await expect
    .poll(async () => (await racer.locator('svg').boundingBox())?.x ?? -1)
    .toBeGreaterThan(12);
  const bounds = (await racer.locator('svg').boundingBox())!;
  await page.mouse.click(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await expect.poll(() => sounds.some((src) => src.includes('ork-boost'))).toBe(true);
  await expect(racer).toHaveAttribute('data-speed', '1.8');
  const pause = page.getByRole('button', { name: 'Pause Ork animations', exact: true });
  await pause.click();
  await expect(
    page.getByRole('button', { name: 'Resume Ork animations', exact: true })
  ).toBeVisible();
  await expect(page.locator('.ork-parade')).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.reload();
  await expect(page.getByRole('switch', { name: 'Extreme WAAAGH!', exact: true })).toBeChecked();
  await expect(page.getByRole('slider', { name: 'Sound intensity', exact: true })).toHaveValue(
    '10'
  );
  await page.goto('/faction/orks/datasheet/boyz');
  await expect(page.locator('main')).toContainText('Every Boy iz kitted wiv');
  await expect(page.locator('main')).toContainText('Boyz');
  await expect(page.locator('main')).not.toContainText('Da Ladz');
  await effects.click();
  await dialog.getByLabel('Original wording').check();
  await dialog.getByRole('button', { name: 'Save effects' }).click();
  await expect(page.locator('main')).toContainText('Every Boy is equipped with');
  await expect(page.locator('main')).toContainText('Boyz');
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Machine God', exact: true }).click();
  await expect(page.locator('.ork-hud')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveAttribute('data-ork-extreme');
});

test('WAAAGH krump combos work by keyboard and honour the effects controls', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'WAAAGH!', exact: true }).click();
  await page.getByRole('switch', { name: 'Extreme WAAAGH!' }).click();
  const krump = page.getByRole('button', { name: /^Krump da button/ });
  await krump.press('Enter');
  await krump.press('Space');
  await expect(krump).toBeFocused();
  await expect(krump).toHaveAccessibleName('Krump da button. 2 teef, 2 hit combo');
  await expect(krump.locator('.ork-combo')).toContainText('×2');
  await expect(krump.locator('.ork-impact').last()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await krump.click();
  await expect(krump.locator('.ork-impact').last()).toBeHidden();
  await expect(krump.locator('.ork-combo')).toHaveCSS('animation-name', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.getByRole('button', { name: 'Pause Ork animations' }).click();
  await krump.click();
  await expect(krump.locator('.ork-impact')).toHaveCount(0);
  await expect(krump).toHaveAccessibleName(/^Krump da button\. 4 teef/);
  await page.getByRole('button', { name: 'Resume Ork animations' }).click();
  await page.getByRole('button', { name: 'WAAAGH! effects' }).click();
  const effects = page.getByRole('dialog', { name: 'WAAAGH! effects' });
  await effects.getByLabel('Click explosions').uncheck();
  await effects.getByRole('button', { name: 'Save effects' }).click();
  await krump.click();
  await expect(krump.locator('.ork-impact')).toHaveCount(0);
  await expect(krump).toHaveAccessibleName('Krump da button. 5 teef');
});

test('WAAAGH sound updates immediately while other effect changes wait for Save', async ({ page }) => {
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'WAAAGH!', exact: true }).click();
  await page.getByRole('switch', { name: 'Extreme WAAAGH!' }).click();
  const trigger = page.getByRole('button', { name: 'WAAAGH! effects' });
  const hud = page.locator('.ork-bar').getByRole('slider', { name: 'Sound intensity' });
  const effects = page.getByRole('dialog', { name: 'WAAAGH! effects' });
  const intensity = effects.getByRole('slider', { name: 'Sound intensity' });
  const needle = effects.locator('.ork-needle');

  for (const [finish, width] of [['Comic mayhem', 390], ['Rust & ruin', 360]] as const) {
    await page.setViewportSize({ width, height: 844 });
    const choice = page.getByRole('button', { name: finish, exact: true });
    if ((await choice.getAttribute('aria-pressed')) !== 'true') await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
    await hud.fill('0');
    await trigger.click();
    await expect(effects.locator('.ork-dial[aria-hidden="true"]')).toBeVisible();
    expect(await effects.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await expect(intensity).toHaveAttribute('aria-valuetext', 'Silent');
    const muted = await needle.getAttribute('transform');
    await intensity.press('End');
    await expect(intensity).toHaveAttribute('aria-valuetext', '10 · Max dakka');
    await expect(needle).not.toHaveAttribute('transform', muted!);

    const news = effects.getByRole('checkbox', { name: 'News crawl' });
    await news.press('Space');
    await expect(news).toBeFocused();
    await expect(news).not.toBeChecked();
    await expect(news).toHaveCSS('outline-style', 'solid');
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(hud).toHaveValue('10');
    await trigger.click();
    await expect(news).toBeChecked();
    await page.keyboard.press('Escape');
  }
});

test('WAAAGH finish variants persist and keep the rust layout compact', async ({
  page,
  request,
  e2eProfileId
}) => {
  await page.setViewportSize({ width: 360, height: 844 });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'WAAAGH!', exact: true }).click();
  await page.getByRole('switch', { name: 'Extreme WAAAGH!', exact: true }).click();
  await page.getByRole('button', { name: 'Rust & ruin', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-ork-finish', 'rust');
  await expect(page.locator('.ork-parade')).toHaveCount(0);
  await expect(page.locator('.ork-bar')).toBeVisible();
  await expect(page.locator('.ork-mode')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  const credits = page.locator('summary', { hasText: 'Credits' });
  await expect(credits).toBeVisible();
  await credits.click();
  await expect(page.locator('a[href="https://polyhaven.com/a/rust_coarse_01"]')).toBeVisible();
  await expect
    .poll(async () => (await readPersonal(request, e2eProfileId)).value.values.orkFinish)
    .toBe('rust');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-ork-finish', 'rust');
  await page.getByRole('button', { name: 'WAAAGH! effects', exact: true }).click();
  const effects = page.getByRole('dialog', { name: 'WAAAGH! effects', exact: true });
  await expect(effects.locator('.ork-pets')).toHaveCount(0);
  await effects.getByLabel('Original wording').check();
  await effects.getByRole('button', { name: 'Save effects', exact: true }).click();
  await page.getByRole('button', { name: 'Comic mayhem', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('data-ork-finish', 'comic');
  await expect(page.locator('.ork-parade')).toBeVisible();
});

for (const width of [390, 360]) {
  test('edits a symbol pair on a narrow screen at ' + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/settings/symbols');
    await page.getByLabel('Search configuration').fill('model:boy');
    const reset = page.getByRole('button', { name: 'Reset', exact: true });
    if (await reset.isVisible()) await reset.click();
    await page.getByLabel('Search symbols').fill('dkka');
    const picker = page.locator('.configuration-symbol-picker');
    await picker.getByRole('button', { name: /Dakka · 2/ }).click();
    await page.getByRole('button', { name: '+ Pair' }).click();
    await picker.getByRole('button', { name: width === 390 ? /Dakka · 3/ : /Dakka · 1/ }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.getByText('Saved to your profile.')).toBeVisible();
    await page.goto('/faction/orks/datasheet/boyz');
    await expect(
      page.getByTestId('rules-model').locator('[data-symbol-pair]').first()
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    );
  });
}

test('Breaka Boyz portraits and a profile-only heading change survive navigation and stay isolated', async ({
  page,
  request,
  context,
  e2eProfileId,
  baseURL
}) => {
  const sheet = '/faction/orks/datasheet/breaka-boyz';
  await page.goto(sheet);
  const titles = page.getByTestId('rules-model');
  await expect(titles).toHaveCount(2);
  await expect(titles.filter({ hasText: 'Breaka Boy' }).locator('img')).toHaveCount(5);
  await expect(titles.filter({ hasText: 'Nob' }).locator('img')).toHaveCount(1);
  await expect
    .poll(() =>
      titles
        .locator('img')
        .evaluateAll((images) =>
          images.every((image) => (image as HTMLImageElement).naturalWidth > 0)
        )
    )
    .toBe(true);
  await page.goto('/settings/configuration?sheet=units');
  await page.getByLabel('Search units').fill('Breaka Boyz');
  await page.getByLabel('Breaka Boyz headings', { exact: true }).selectOption('hide');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('Saved to your profile.')).toBeVisible();
  const stored = await readPersonal(request, e2eProfileId);
  expect(stored.value.values['headings:orks/breaka-boyz']).toBe('hide');
  await page.goto(sheet);
  await expect(titles).toHaveCount(2);
  await expect(titles.locator('img')).toHaveCount(0);
  await expect(titles.filter({ hasText: 'Breaka Boy' })).toBeVisible();
  const second = await request.post('/api/profiles', {
    data: { displayName: 'E2E configuration comparison', kind: 'e2e' }
  });
  expect(second.ok()).toBeTruthy();
  const { id } = await second.json();
  await context.setExtraHTTPHeaders(profileHeaders(id));
  await context.addCookies([{ name: 'depot_profile_id', value: id, url: baseURL! }]);
  await page.goto('/settings/configuration?sheet=units');
  await page.getByLabel('Search units').fill('Breaka Boyz');
  await expect(page.getByLabel('Breaka Boyz headings', { exact: true })).toHaveValue('auto');
  await page.goto(sheet);
  await expect(titles.filter({ hasText: 'Breaka Boy' }).locator('img')).toHaveCount(5);
  await expect(titles.filter({ hasText: 'Nob' }).locator('img')).toHaveCount(1);
});
