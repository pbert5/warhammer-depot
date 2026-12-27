import { test, expect, type Page } from './fixtures';

const noOverflow = async (page: Page) => {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('main,dialog[open],dialog[open] [role=dialog] > div')]
        .filter((element) => element.scrollWidth > element.clientWidth + 1)
        .map((element) => element.tagName)
    )
  ).toEqual([]);
};

const externalLinksAreSafe = async (page: Page) => {
  const links = page.locator('main a[target="_blank"]');
  const count = await links.count();
  expect(count).toBeGreaterThan(0);
  for (let index = 0; index < count; index += 1) {
    await expect(links.nth(index)).toHaveAttribute('rel', /(^| )noopener( |$)/);
    await expect(links.nth(index)).toHaveAttribute('href', /^https:\/\//);
  }
};

test.describe('Age of Sigmar', () => {
  test('switches between the army library and 40K', async ({ page }) => {
    const errors: string[] = [];
    const failedRequests: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('requestfailed', (request) => {
      if (new URL(request.url()).origin === new URL(page.url()).origin)
        failedRequests.push(request.url());
    });

    await page.goto('/age-of-sigmar');
    await expect(page.getByRole('heading', { name: 'Age of Sigmar' })).toBeVisible();
    await noOverflow(page);

    await page.getByRole('combobox', { name: 'Game system' }).selectOption('/');
    await expect(page.getByTestId('home-hero')).toBeVisible();
    await page.getByRole('combobox', { name: 'Game system' }).selectOption('/age-of-sigmar');
    await expect(page.getByRole('heading', { name: 'Age of Sigmar' })).toBeVisible();
    expect(errors).toEqual([]);
    expect(failedRequests).toEqual([]);
  });

  test('searches the unit reference and starts an army from a unit', async ({ page }) => {
    await page.goto('/age-of-sigmar/reference');
    await expect(page.getByRole('heading', { name: 'Reference', exact: true })).toBeVisible();
    await externalLinksAreSafe(page);

    const search = page.getByLabel('Search units');
    await expect(search).toBeVisible();
    await search.fill('Liberators');
    await expect(page.getByText('Liberators', { exact: true }).first()).toBeVisible();
    await search.fill('this unit does not exist');
    await expect(page.getByText(/no matches|no units/i)).toBeVisible();
    await search.clear();
    await expect(page.getByRole('group', { name: 'Grand Alliance', exact: true })).toBeVisible();
    await search.fill('Liberators');
    await noOverflow(page);

    await page
      .getByRole('link', { name: /Start army with Liberators/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/age-of-sigmar(?:\?.*)?$/);
    await expect(page.getByRole('button', { name: /create army/i })).toBeVisible();
  });

  test('browses the reference by Grand Alliance, faction and unit', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 844 });
    await page.goto('/age-of-sigmar/reference');
    const alliances = page.getByRole('group', { name: 'Grand Alliance', exact: true });
    await expect(alliances.getByRole('link')).toHaveCount(4);
    for (const name of ['Order', 'Chaos', 'Death', 'Destruction']) {
      await expect(alliances.getByRole('link', { name, exact: true })).toBeVisible();
    }
    const startArmyLinks = page.getByRole('link', { name: /^Start army with / });
    await expect(startArmyLinks).toHaveCount(0);
    await noOverflow(page);

    await alliances.getByRole('link', { name: 'Destruction', exact: true }).press('Enter');
    const factions = page.getByRole('group', { name: 'Destruction factions', exact: true });
    await expect(factions.getByRole('link')).toHaveCount(6);
    await expect(startArmyLinks).toHaveCount(0);
    await factions.getByRole('link', { name: 'Kruleboyz', exact: true }).click();
    const unit = page.getByRole('link', { name: 'Beast-skewer Killbow', exact: true });
    await expect(unit).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Ardboy Big Boss', exact: true })).toHaveCount(
      0
    );
    await noOverflow(page);

    await unit.press('Enter');
    await expect(
      page.getByRole('heading', { name: 'Beast-skewer Killbow', exact: true })
    ).toBeVisible();
    await expect(startArmyLinks).toHaveCount(1);
    await expect(startArmyLinks).toHaveAttribute(
      'href',
      '/age-of-sigmar?faction=Kruleboyz&unit=Beast-skewer+Killbow'
    );
    await page.goBack();
    await expect(unit).toBeVisible();
    await page.goBack();
    await expect(factions).toBeVisible();
    await page.goForward();
    await expect(unit).toBeVisible();

    await page.getByRole('link', { name: 'Destruction', exact: true }).click();
    await factions.getByRole('link', { name: 'Bonesplitterz', exact: true }).click();
    await expect(page.getByLabel('Include Legends units')).toBeChecked();
    await expect(startArmyLinks).toHaveCount(12);
  });

  test('explains reference edge cases and keeps fact sheets in place', async ({ page }) => {
    await page.goto('/age-of-sigmar/reference?faction=Cities+of+Sigmar&unit=Freeguild+Command+Corps+Auxiliaries');
    const points = page.getByRole('button', { name: '0 pts', exact: true });
    await expect(points).toBeVisible();
    await points.focus();
    await page.keyboard.press('Enter');
    const pointsSheet = page.getByRole('dialog', { name: 'Battle points', exact: true });
    await expect(pointsSheet).toContainText('zero value is source data');
    expect(page.url()).toContain('/age-of-sigmar/reference');
    await page.keyboard.press('Escape');
    await expect(points).toBeFocused();
    const coverage = page.getByRole('button', { name: 'Coverage', exact: true });
    await coverage.click();
    const coverageSheet = page.getByRole('dialog', { name: 'Coverage', exact: true });
    await expect(coverageSheet).toContainText('Warscroll weapons, abilities');
    await expect(coverageSheet.getByRole('link', { name: /Official battle profiles/ })).toHaveAttribute(
      'target',
      '_blank'
    );
    await page.keyboard.press('Escape');
    await expect(coverage).toBeFocused();

    await page.goto(
      '/age-of-sigmar/reference?faction=Cities+of+Sigmar&unit=Brethren+of+the+Bolt'
    );
    await expect(page.getByText('Brethren of the Bolt', { exact: true })).toBeVisible();
    const legends = page.getByRole('button', { name: 'Legends', exact: true });
    await legends.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('dialog', { name: 'Legends', exact: true })).toContainText(
      'battlepack or event'
    );
    await page.keyboard.press('Escape');
    await expect(legends).toBeFocused();
  });

  test('opens roster facts without leaving the unit details sheet', async ({ page }) => {
    const name = `AoS facts ${Date.now()}`;
    await page.goto('/age-of-sigmar');
    await page.getByRole('button', { name: /new army/i }).click();
    await page.getByLabel('Army name').fill(name);
    await page.getByRole('combobox', { name: 'Faction', exact: true }).selectOption({ label: 'Stormcast Eternals' });
    await page.getByRole('button', { name: 'Create army', exact: true }).click();
    await page.getByRole('button', { name: 'Add unit', exact: true }).click();
    await page.getByLabel('Search units').fill('Liberators');
    await page.getByRole('button', { name: /^Liberators\b/i }).first().click();
    await page.getByRole('button', { name: 'Save unit', exact: true }).click();
    await page.getByRole('button', { name: 'Liberators', exact: true }).click();
    const details = page.getByRole('dialog', { name: 'Liberators', exact: true });
    await expect(details.getByText(/Reference · Age of Sigmar 4th edition/)).toBeVisible();
    await details.getByRole('button', { name: 'Coverage', exact: true }).click();
    await expect(page.getByRole('dialog', { name: 'Coverage', exact: true })).toContainText(
      'role flags'
    );
    await page.keyboard.press('Escape');
    const models = details.getByRole('button', { name: '5 models', exact: true });
    await models.focus();
    await page.keyboard.press('Enter');
    const unitSize = page.getByRole('dialog', { name: 'Unit size', exact: true });
    await expect(unitSize).toContainText('contains 5 models');
    await page.keyboard.press('Escape');
    await expect(unitSize).toBeHidden();
    await expect(models).toBeFocused();
    await expect(details).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(details).toBeHidden();
    await expect(page.getByRole('heading', { name })).toBeVisible();
  });

  test('pages through Age of Sigmar unit details in roster order', async ({ page }) => {
    const name = `AoS pager ${Date.now()}`;
    await page.goto('/age-of-sigmar');
    await page.getByRole('button', { name: /new army/i }).click();
    await page.getByLabel('Army name').fill(name);
    await page.getByRole('combobox', { name: 'Faction', exact: true }).selectOption({ label: 'Stormcast Eternals' });
    await page.getByRole('button', { name: 'Create army', exact: true }).click();

    const addUnit = async (profile: string) => {
      await page.getByRole('button', { name: 'Add unit', exact: true }).click();
      await page.getByLabel('Search units').fill(profile);
      await page.getByRole('button', { name: new RegExp(`^${profile}\\b`, 'i') }).first().click();
      await page.getByRole('button', { name: 'Save unit', exact: true }).click();
    };
    await addUnit('Liberators');
    await addUnit('Vindictors');

    const first = page.getByRole('button', { name: 'Liberators', exact: true });
    await first.click();
    const details = page.getByRole('dialog', { name: 'Liberators', exact: true });
    const next = page.getByRole('navigation', { name: 'Age of Sigmar unit navigation' })
      .getByRole('button', { name: 'Next', exact: true });
    await expect(details.getByRole('button', { name: 'Previous', exact: true })).toHaveAttribute('aria-disabled', 'true');
    await expect(details.getByRole('status')).toContainText('1 of 2');
    await details.evaluate((dialog) => Promise.allSettled(dialog.getAnimations().map((animation) => animation.finished)));
    await expect(next).toBeInViewport({ ratio: 1 });
    const position = () => next.evaluate((element) => {
      const { x, y } = element.getBoundingClientRect();
      return [Math.round(x), Math.round(y)];
    });
    const anchor = await position();
    await next.click();
    await expect(page.getByRole('dialog', { name: 'Vindictors', exact: true })).toBeVisible();
    await expect.poll(position).toEqual(anchor);
    await expect(page.getByRole('dialog', { name: 'Vindictors', exact: true }).getByRole('status')).toContainText('2 of 2');
    await expect(page.getByRole('dialog', { name: 'Vindictors', exact: true }).getByRole('button', { name: 'Next', exact: true })).toHaveAttribute('aria-disabled', 'true');
    await page.keyboard.press('Escape');
    await expect(first).toBeVisible();
  });

  test('creates, reloads, and exports a separate AoS army', async ({ page }) => {
    const name = `AoS browser army ${Date.now()}`;
    await page.goto('/age-of-sigmar');
    await page.getByRole('button', { name: /new army/i }).click();
    await page.getByLabel('Army name').fill(name);
    const faction = page.getByRole('combobox', { name: 'Faction', exact: true });
    await faction.selectOption({ label: 'Stormcast Eternals' });
    await page.getByRole('button', { name: 'Create army', exact: true }).click();
    await expect(page.getByRole('heading', { name })).toBeVisible();

    await page.getByRole('button', { name: 'Add unit', exact: true }).click();
    await page.getByLabel('Search units').fill('Liberators');
    await page
      .getByRole('button', { name: /^Liberators\b/i })
      .first()
      .click();
    await page.getByLabel('Reinforced').check();
    await page.getByRole('combobox', { name: 'Regiment' }).selectOption('1');
    await page.getByRole('button', { name: 'Save unit', exact: true }).click();
    await expect(page.getByText('Liberators', { exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByText('Liberators', { exact: true })).toBeVisible();
    await noOverflow(page);

    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export army', exact: true }).click();
    const original = page.url();
    const file = await (await download).path();
    expect(file).toBeTruthy();
    await page.goto('/age-of-sigmar');
    await expect(page.getByRole('button', { name: 'Import army', exact: true })).toBeVisible();
    const importInput = page.locator('input[type="file"]').first();
    await expect(importInput).toBeAttached();
    await importInput.setInputFiles(file!);
    await page.getByRole('button', { name: 'Import as new army', exact: true }).click();
    await expect(page.getByText('Liberators', { exact: true })).toBeVisible();
    expect(page.url()).not.toBe(original);
    await expect(page.getByRole('heading', { name })).toBeVisible();
  });
});

test('edits a general from unit details, charges for lore, and deletes a duplicate safely', async ({
  page
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const name = 'AoS regiment ' + Date.now();
  await page.goto('/age-of-sigmar/reference?faction=Stormcast+Eternals');
  await page.getByLabel('Search units').fill('Knight-Arcanum');
  await page.getByRole('link', { name: 'Start army with Knight-Arcanum', exact: true }).click();
  await page.getByLabel('Army name').fill(name);
  await page.getByLabel('Points limit').fill('120');
  await page.getByText('Faction rules & notes', { exact: true }).click();
  await page.getByLabel('Manifestation lore', { exact: true }).fill('Forbidden Power');
  await expect(page.getByLabel('Manifestation lore points')).toHaveValue('20');
  await button('Create army').click();
  await expect(page.getByText('General', { exact: true })).toBeVisible();
  await expect(page.getByText('10 pts over limit')).toBeVisible();
  await button('Knight-Arcanum').click();
  const details = page.getByRole('dialog', { name: 'Knight-Arcanum', exact: true });
  const edit = details.getByRole('button', { name: 'Edit unit', exact: true });
  const editor = page.getByRole('dialog', { name: 'Edit unit', exact: true });
  const regiment = editor.getByRole('combobox', { name: 'Regiment', exact: true });
  await expect(details.getByText('General', { exact: true })).toBeVisible();
  await noOverflow(page);
  await edit.click();
  await regiment.selectOption('0');
  await editor.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(details.getByText('General', { exact: true })).toBeVisible();
  await edit.click();
  await expect(regiment).toHaveValue('1');
  await page.keyboard.press('Escape');
  await expect(details.getByText('General', { exact: true })).toBeVisible();
  await edit.click();
  await expect(regiment).toHaveValue('1');
  await regiment.selectOption('0');
  await editor.getByRole('button', { name: 'Save unit', exact: true }).click();
  await expect(details.getByRole('button', { name: 'Auxiliaries', exact: true })).toBeVisible();
  await details.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Auxiliaries' })).toBeVisible();
  await page.reload();
  await expect(page.getByText('10 pts over limit')).toBeVisible();
  await button('Knight-Arcanum').click();
  await expect(details.getByRole('button', { name: 'Auxiliaries', exact: true })).toBeVisible();
  await details.getByRole('button', { name: 'Close', exact: true }).click();
  await button('Duplicate army').click();
  await button('Save copy').click();
  await expect(page.getByRole('heading', { name: name + ' (copy)' })).toBeVisible();
  await button('Remove Knight-Arcanum').click();
  await button('Remove unit').click();
  await expect(page.getByText('100 pts remaining')).toBeVisible();
  await button('Delete army').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Delete army' }).click();
  await expect(page.getByRole('link', { name: new RegExp(name) })).toHaveCount(1);
  await noOverflow(page);
});

test('saves a custom faction, edits a custom hero and rejects a wrong-system file', async ({
  page
}) => {
  await page.goto('/age-of-sigmar');
  await page.getByTestId('import-input').setInputFiles({
    name: 'wrong.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify({ gameSystem: 'necromunda', version: 1 }))
  });
  await expect(page.getByRole('alert')).toContainText('Age of Sigmar army');
  await page.getByRole('button', { name: 'New army', exact: true }).click();
  await page.getByLabel('Army name').fill('Test custom ' + Date.now());
  const faction = page.getByRole('combobox', { name: 'Faction', exact: true });
  await faction.selectOption('Skaven');
  await page.getByLabel('Battle formation', { exact: true }).fill('Test formation');
  await page.getByLabel('Battle formation points').fill('30');
  await faction.selectOption('custom');
  await expect(page.getByLabel('Battle formation', { exact: true })).toHaveValue('');
  await page.getByLabel('Custom faction', { exact: true }).fill('Test faction');
  await page.getByRole('button', { name: 'Create army' }).click();
  await page.getByRole('button', { name: 'Add unit', exact: true }).click();
  await page.getByLabel('Unit name').fill('Test commander');
  await page.getByLabel('Base points').fill('150');
  await page.getByLabel('Hero', { exact: true }).check();
  await expect(page.getByLabel('Regiment leader')).toBeChecked();
  await page.getByRole('button', { name: 'Save unit' }).click();
  await expect(page.getByText('1850 pts remaining')).toBeVisible();
  await page.getByRole('button', { name: 'Edit Test commander' }).click();
  await page.getByLabel('Base points').fill('130');
  await page.getByRole('button', { name: 'Save unit' }).click();
  await expect(page.getByText('1870 pts remaining')).toBeVisible();
  await noOverflow(page);
});
