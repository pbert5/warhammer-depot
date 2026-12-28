import { expect, test } from './fixtures';

test('Test theme separates sheets from definitions and preserves datasheet state', async ({
  page,
  request,
  baseURL
}) => {
  const profile = await request.post('/api/profiles', {
    data: { displayName: 'E2E soft theme', kind: 'e2e' }
  });
  await expect(profile).toBeOK();
  const { id } = await profile.json();
  await page.context().setExtraHTTPHeaders({ 'x-depot-profile-id': id });
  await page.context().addCookies([{ name: 'depot_profile_id', value: id, url: baseURL! }]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const root = page.locator('html');
  const settings = page.getByTestId('test-settings');
  const radio = (name: string) => page.getByRole('radio', { name, exact: true });
  const fits = async () => {
    const overflow = await page
      .locator('#app-content')
      .evaluate((node) => node.scrollWidth - node.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
  };
  let lan = false;
  await page.route('**/api/depot-lan-access', async route => {
    if (route.request().method() === 'PUT') lan = route.request().postDataJSON().enabled;
    await route.fulfill({ json: { enabled: lan } });
  });
  await page.goto('/settings');
  await radio('Test').click();
  await expect(root).toHaveAttribute('data-test-finish', 'soft');
  const sky = page.getByTestId('theme');
  const positions = new Set<string>();
  for (const mode of ['light', 'system', 'dark']) {
    await page.getByTestId('theme-' + mode).click();
    await expect(page.getByTestId('theme-' + mode)).toHaveAttribute('aria-checked', 'true');
    positions.add(await sky.evaluate(el => getComputedStyle(el, '::after').left));
  }
  expect(positions.size).toBe(3);
  await radio('violet').click();
  await expect(root).toHaveAttribute('data-test-tint', 'violet');
  await settings.getByRole('slider').press('End');
  await expect(root).toHaveAttribute('data-test-depth', '5');
  await expect(settings.locator('.test-control-choice')).toHaveCount(18);
  await expect(settings.locator('.test-loader')).toHaveCount(10);
  await settings.locator('label:has([name=testSwitch][value=sky])').click();
  await expect(root).toHaveAttribute('data-test-switch', 'sky');
  const rocker = page.getByTestId('lan-access-toggle');
  await expect(rocker.locator('..')).toHaveCSS('height', '76px');
  await rocker.click();
  await expect(rocker).toBeChecked();
  await rocker.press('Space');
  await expect(rocker).not.toBeChecked();
  await settings.locator('label:has([name=testButton][value=aurora])').click();
  await expect(root).toHaveAttribute('data-test-button', 'aurora');
  await settings.locator('label:has([name=testLoader][value=kiwi])').click();
  await expect(settings.locator('[name=testLoader][value=kiwi]')).toBeChecked();
  await expect(settings.locator('.test-loader--kiwi')).toBeVisible();
  await expect(settings.locator('.test-loader__kiwi-feet').first()).toHaveCSS(
    'animation-name',
    'none'
  );
  await settings.getByRole('switch', { name: 'Raised sheets' }).click();
  await expect(root).not.toHaveAttribute('data-test-effects', /panels/);
  await expect(root).toHaveAttribute('data-test-effects', /keywords/);
  await page.reload();
  await expect(root).toHaveAttribute('data-test-switch', 'sky');
  await expect(root).toHaveAttribute('data-test-depth', '5');
  await expect(root).not.toHaveAttribute('data-test-effects', /panels/);
  await settings.getByRole('switch', { name: 'Raised sheets' }).click();
  await expect(root).toHaveAttribute('data-test-effects', /panels/);

  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await page.getByTestId(width === 390 ? 'theme-dark' : 'theme-light').click();
    await expect(root).toHaveAttribute('data-depot-theme', 'test');
    await fits();
    const compare = settings.getByRole('button', { name: 'Compare rules' });
    await compare.click();
    const sheet = page.getByTestId('test-rule-sheet');
    await expect(sheet).toBeVisible();
    const trigger = sheet.getByRole('button', { name: 'Sustained Hits 1' });
    await trigger.press('Enter');
    const popup = page.locator('dialog.keyword-popup');
    await expect(popup).toContainText('additional hit');
    await expect(popup).toHaveCSS('border-left-width', '4px');
    const box = await popup.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(width);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(sheet).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(sheet).not.toBeVisible();
    await expect(compare).toBeFocused();
  }

  await page.goto('/faction/orks?q=Breaka+Boyz');
  await expect(page.getByTestId('datasheet-search')).toHaveValue('Breaka Boyz');
  await expect(page.locator('.depot-search-label').first()).toBeVisible();
  await page.getByTestId('datasheet-results').getByText('Breaka Boyz', { exact: true }).click();
  await expect(page).toHaveURL(/\/faction\/orks\/datasheet\/breaka-boyz$/);
  const sections = page.getByRole('group', { name: 'Datasheet sections' });
  const gear = page.locator('summary').filter({ hasText: 'Wargear & Options' }).first();
  await expect(gear).toBeVisible();
  if (!(await gear.evaluate((node) => node.parentElement!.hasAttribute('open'))))
    await gear.click();
  await sections.getByRole('button', { name: 'Unit rules' }).click();
  await expect(gear).toBeHidden();
  await expect(page.getByTestId('datasheet-abilities')).toBeVisible();
  await sections.getByRole('button', { name: 'Wargear' }).click();
  await expect(gear).toBeVisible();
  await expect(gear.locator('..')).toHaveAttribute('open', '');
  await expect(page.getByTestId('datasheet-abilities')).toBeHidden();
  await fits();
  await page.goto('/settings');
  await radio('Flat').click();
  await expect(root).toHaveAttribute('data-test-finish', 'flat');
  await radio('Classic Depot').click();
  await expect(root).not.toHaveAttribute('data-test-effects');
  await expect(settings).toHaveCount(0);
  await radio('Test').click();
  await expect(radio('Flat')).toBeChecked();
  await settings.getByRole('button', { name: 'Reset effects' }).click();
  await expect(root).toHaveAttribute('data-test-finish', 'soft');
  await expect(root).toHaveAttribute('data-test-tint', 'teal');
});
