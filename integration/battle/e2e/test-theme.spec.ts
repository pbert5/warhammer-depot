import { expect, test } from './fixtures';

test('the Test theme gallery previews live controls, status and sheets', async ({
  page, request, baseURL
}) => {
  const profile = await request.post('/api/profiles', {
    data: { displayName: 'E2E component preview', kind: 'e2e' }
  });
  await expect(profile).toBeOK();
  const { id } = await profile.json();
  await page.context().setExtraHTTPHeaders({ 'x-depot-profile-id': id });
  await page.context().addCookies([{ name: 'depot_profile_id', value: id, url: baseURL! }]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Test', exact: true }).click();

  const settings = page.getByTestId('test-settings');
  const preview = settings.getByTestId('test-component-preview');
  await expect(preview.getByRole('heading', { name: 'Sample units' })).toHaveCount(0);
  await preview.getByText('Browse UI components').press('Enter');
  await expect(preview.getByRole('heading', { name: 'Sample units' })).toBeVisible();

  const cards = preview.locator('.test-example');
  await expect(cards).toHaveCount(2);
  await preview.getByRole('button', { name: 'Ready 1' }).click();
  await expect(cards).toHaveCount(1);
  await preview.getByRole('button', { name: 'Clear', exact: true }).click();
  await preview.getByRole('textbox', { name: 'Search sample units' }).fill('Breaka');
  await expect(cards).toHaveCount(1);
  await expect(cards.first()).toContainText('Breaka Boyz');

  await preview.getByRole('button', { name: 'Controls', exact: true }).click();
  const primary = preview.getByRole('button', { name: 'Primary', exact: true });
  const light = page.getByTestId('theme-light');
  await light.click();
  await expect(light).toHaveAttribute('aria-checked', 'true');
  const lightColor = await primary.evaluate((button) => getComputedStyle(button).backgroundColor);
  await page.getByTestId('theme-dark').click();
  await expect(primary).not.toHaveCSS('background-color', lightColor);
  await preview.getByRole('button', { name: 'Increase quantity' }).click();
  await expect(preview.getByRole('group', { name: 'Sample quantity' })).toContainText('2');
  const toggle = preview.getByRole('switch', { name: 'Sample switch' });
  await toggle.press('Space');
  await expect(toggle).not.toBeChecked();

  await preview.getByRole('button', { name: 'Status', exact: true }).click();
  await settings.getByRole('radio', { name: 'Walking kiwi loader' }).click();
  await expect(preview.getByTestId('loader').locator('.test-loader--kiwi')).toBeVisible();
  await preview.getByRole('button', { name: 'Show toast' }).click();
  await expect(page.getByText('Sample saved', { exact: true })).toBeVisible();

  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    for (const tab of ['Cards', 'Controls', 'Status', 'Sheets']) {
      await preview.getByRole('button', { name: tab, exact: true }).click();
      expect(await preview.evaluate((element) => element.scrollWidth - element.clientWidth))
        .toBeLessThanOrEqual(1);
    }
    const openDrawer = preview.getByRole('button', { name: 'Open drawer' });
    await openDrawer.press('Enter');
    const drawer = page.getByRole('dialog', { name: 'Sample drawer' });
    await expect(drawer).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(drawer).not.toBeVisible();
    await expect(openDrawer).toBeFocused();
  }
});

test('Lifted miniatures follows hover and keyboard focus on faction covers', async ({
  page, request, baseURL
}) => {
  const profile = await request.post('/api/profiles', {
    data: { displayName: 'E2E lifted miniatures', kind: 'e2e' }
  });
  await expect(profile).toBeOK();
  const { id } = await profile.json();
  await page.context().setExtraHTTPHeaders({ 'x-depot-profile-id': id });
  await page.context().addCookies([{ name: 'depot_profile_id', value: id, url: baseURL! }]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Test', exact: true }).click();
  const root = page.locator('html');
  await expect(root).toHaveAttribute('data-test-effects', /portraits/);

  await page.goto('/factions');
  const faction = page.locator('.faction-tiles a[href="/faction/orks"]');
  const photo = faction.locator('.unit-thumbnail .unit-photo-frame');
  await expect(photo).toBeVisible();
  await expect(photo).toHaveCSS('transform', 'none');
  await faction.getByRole('heading', { name: 'Orks' }).hover();
  await expect(photo).toHaveCSS('transform', /^matrix\(/);
  await page.mouse.move(0, 0);
  await expect(photo).toHaveCSS('transform', 'none');

  await page.getByRole('button', { name: 'Grid view' }).click();
  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await page.keyboard.press('Tab');
    await faction.focus();
    await expect(photo).toHaveCSS('transform', /^matrix\(/);
    await expect(photo).toHaveCSS('transition-duration', '0s');
  }
  await faction.press('Enter');
  await expect(page).toHaveURL(/\/faction\/orks$/);

  await page.goto('/settings');
  await page.getByRole('switch', { name: 'Lifted miniatures' }).click();
  await expect(root).not.toHaveAttribute('data-test-effects', /portraits/);
  await page.goto('/factions');
  await faction.getByRole('heading', { name: 'Orks' }).hover();
  await expect(photo).toHaveCSS('transform', 'none');
});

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
  const lanUrl = 'http://192.168.1.50:19096';
  await page.route('**/api/depot-lan-access', async route => {
    if (route.request().method() === 'PUT') lan = route.request().postDataJSON().enabled;
    await route.fulfill({ json: { enabled: lan, url: lan ? lanUrl : null } });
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
  await expect(settings.locator('.test-control-choice')).toHaveCount(21);
  await expect(settings.locator('.test-loader')).toHaveCount(10);
  await settings.locator('label:has([name=testSwitch][value=sky])').click();
  await expect(root).toHaveAttribute('data-test-switch', 'sky');
  const rocker = page.getByTestId('lan-access-toggle');
  await expect(rocker.locator('..')).toHaveCSS('height', '76px');
  const card = page.getByTestId('lan-access-section').locator('.surface-card');
  await expect(card).toHaveCSS('box-shadow', /inset/);
  const checkHinge = async () => {
    const offset = await rocker.evaluate(input => {
      const housing = input.parentElement!.getBoundingClientRect();
      const face = input.nextElementSibling!.getBoundingClientRect();
      return Math.abs(face.left + face.width / 2 - housing.left - housing.width / 2);
    });
    expect(offset).toBeLessThan(1);
  };
  await checkHinge();
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(sky).toHaveCSS('transition-property', /--test-night/);
  expect(await sky.evaluate(el => parseFloat(getComputedStyle(el, '::after').transitionDuration)))
    .toBeGreaterThanOrEqual(1);
  await rocker.click();
  await expect(rocker).toBeChecked();
  await expect(card.getByRole('link', { name: lanUrl })).toHaveAttribute('href', lanUrl);
  await expect(rocker.locator('+ span')).toHaveCSS('translate', 'none');
  await checkHinge();
  await rocker.press('Space');
  await expect(rocker).not.toBeChecked();
  await expect(card.getByRole('link', { name: lanUrl })).toHaveCount(0);
  await checkHinge();
  await page.emulateMedia({ reducedMotion: 'reduce' });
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

test('Soft form controls keep compact labels readable when adding and editing models', async ({
  page, request, baseURL
}) => {
  const response = await request.post('/api/profiles', {
    data: { displayName: 'E2E compact forms', kind: 'e2e' }
  });
  await expect(response).toBeOK();
  const { id } = await response.json();
  await page.context().setExtraHTTPHeaders({ 'x-depot-profile-id': id });
  await page.context().addCookies([{ name: 'depot_profile_id', value: id, url: baseURL! }]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/settings');
  const root = page.locator('html');
  const radio = (name: string) => page.getByRole('radio', { name, exact: true });
  await radio('Test').click();
  await expect(root).toHaveAttribute('data-test-button', 'pill');
  await radio('Pearl switch').click();
  await expect(root).toHaveAttribute('data-test-switch', 'pearl');
  await radio('Dimpled switch').click();
  await expect(root).toHaveAttribute('data-test-switch', 'grip');
  await radio('Standard button').click();
  await expect(root).toHaveAttribute('data-test-button', 'default');
  await radio('Soft pill button').click();
  await expect(root).toHaveAttribute('data-test-button', 'pill');
  await page.getByTestId('theme-dark').click();
  await page.goto('/collections');
  await expect(root).toHaveAttribute('data-test-switch', 'grip');
  await expect(root).toHaveAttribute('data-test-button', 'pill');
  await page.getByTestId('create-collection-button').click();
  await page.getByLabel('Name', { exact: true }).fill('Soft inventory');
  await page.getByLabel('Faction').selectOption('necrons');
  await page.getByTestId('create-collection-submit').click();
  await page.getByTestId('add-collection-units-button').click();
  await page.getByTestId('datasheet-search').fill('Necron Warriors');
  await page.getByTestId('add-datasheet-necron-warriors').click();
  const editor = page.getByTestId('inventory-editor');
  const decrease = editor.getByRole('button', { name: 'Decrease model count' });
  await expect(decrease).toBeDisabled();
  await editor.getByRole('button', { name: 'Increase model count' }).click();
  await expect(editor.getByLabel('Quantity')).toHaveValue('2');
  await decrease.click();
  await expect(editor.getByLabel('Quantity')).toHaveValue('1');
  const field = editor.getByLabel('Model details (optional)');
  const label = editor.locator('.model-detail-field > span');
  const top = () => label.evaluate(el => el.getBoundingClientRect().top -
    el.parentElement!.getBoundingClientRect().top);
  await expect(field).toBeVisible();
  expect(await top()).toBeGreaterThan(0);
  await expect(field).not.toHaveAttribute('required');
  await field.focus();
  expect(await top()).toBeLessThan(0);
  await field.fill('Blue backpack');
  await field.blur();
  expect(await top()).toBeLessThan(0);
  const custom = radio('Custom loadout');
  await custom.check();
  await expect(custom).toHaveCSS('appearance', 'none');
  const name = editor.getByRole('textbox', { name: 'Custom loadout', exact: true });
  await expect(name).toHaveAttribute('required');
  await expect(editor.getByTestId('inventory-save')).toBeDisabled();
  await name.fill('Converted weapons');
  const stepper = editor.locator('.quantity-stepper:not(.model-quantity)').first();
  await expect(stepper.locator('button').last()).toHaveCSS('border-radius', '50%');
  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await editor.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
  }
  await editor.getByTestId('inventory-save').click();
  const stock = page.getByTestId('collection-inventory');
  await expect(stock).toContainText('Blue backpack');
  await stock.getByRole('button', { name: 'Sort models' }).click();
  await expect(field).toHaveValue('Blue backpack');
  await expect(editor.getByRole('button', { name: 'Increase model count' })).toBeDisabled();
  expect(await top()).toBeLessThan(0);
  await field.clear();
  await field.blur();
  expect(await top()).toBeGreaterThan(0);
});
