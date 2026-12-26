import { test, expect, type Page } from './fixtures';

async function fits(page: Page) {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('main,dialog[open],dialog[open] [role=dialog] > div')]
        .filter((node) => node.scrollWidth > node.clientWidth + 1)
        .map((node) => node.tagName)
    )
  ).toEqual([]);
}

test('build an Epic army from a preset, update points and import a copy', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const name = 'Epic test ' + Date.now();
  const game = page.getByRole('combobox', { name: 'Game system' });
  await page.goto('/');
  await game.selectOption('/epic-40k');
  await expect(page.getByRole('heading', { name: 'Epic 40,000', exact: true })).toBeVisible();
  await fits(page);
  await button('New army').click();
  await page.getByLabel('Army name').fill(name);
  await page.getByRole('combobox', { name: 'Faction', exact: true }).selectOption('Orks');
  await page.getByLabel('Points limit').fill('20');
  await fits(page);
  await button('Create army').click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await button('Add detachment').click();
  await page.getByLabel('Detachment template').selectOption({ label: 'Ork Warband' });
  await expect(page.getByLabel('Detachment name')).toHaveValue('Ork Warband');
  await button('Create detachment').click();
  await expect(page.getByText('20 pts remaining')).toBeVisible();
  await button('Add unit').click();
  await page.getByLabel('Search units').fill('Ork Unit');
  await page.getByRole('button', { name: /Main force.*Ork Unit.*9 pts/i }).click();
  await expect(page.getByLabel('Points each')).toHaveValue('9');
  await page.getByLabel('Quantity').fill('3');
  await expect(page.locator('dialog[open]')).toContainText('3 stands · typically 15 models');
  await fits(page);
  await button('Save unit').click();
  await expect(page.getByText('7 pts over budget')).toBeVisible();
  await button('Edit Ork Unit').click();
  await page.getByLabel('Quantity').fill('2');
  await button('Save unit').click();
  await expect(page.getByText('2 pts remaining')).toBeVisible();
  await page.reload();
  await expect(page.getByText('2× Ork Unit')).toBeVisible();
  await fits(page);
  const download = page.waitForEvent('download');
  await button('Export army').click();
  const file = await (await download).path();
  const original = page.url();
  await page.goto('/epic-40k');
  await page.getByTestId('import-input').setInputFiles(file!);
  await button('Import as new army').click();
  await expect(page.getByText('2 pts remaining')).toBeVisible();
  expect(page.url()).not.toEqual(original);
  await button('Remove Ork Unit').click();
  await button('Remove unit').click();
  await expect(page.getByText('20 pts remaining')).toBeVisible();
  await button('Delete army').click();
  await page.locator('dialog[open]').getByRole('button', { name: 'Delete army' }).click();
  await expect(page.getByRole('link', { name: new RegExp(name) })).toHaveCount(1);
  await game.selectOption('/necromunda');
  await expect(button('New gang')).toBeVisible();
  await game.selectOption('/');
  await expect(page.getByTestId('home-hero')).toBeVisible();
  expect(errors).toEqual([]);
});

test('browse Epic reference by faction and open unit rules in-app', async ({ page }) => {
  await page.goto('/epic-40k/reference');
  await expect(page.getByRole('combobox', { name: 'Game system' })).toHaveValue('/epic-40k');
  await expect(page.locator('main a[href^="http"], main [target="_blank"]')).toHaveCount(0);
  for (const faction of ['Chaos', 'Eldar', 'Imperium', 'Orks', 'Squats', 'Tyranids']) {
    await expect(page.getByRole('link', { name: faction, exact: true })).toHaveCount(1);
  }
  await expect(page.getByRole('link', { name: 'Land Raider', exact: true })).toHaveCount(0);
  await page.getByRole('link', { name: 'Imperium', exact: true }).click();
  await expect(page).toHaveURL(/\/epic-40k\/reference\/imperium\/?$/);
  await expect(page.getByRole('heading', { name: 'Imperium', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Unit profiles/ })).toBeVisible();
  await expect(page.getByRole('tab', { name: /Detachments/ })).toBeVisible();
  const search = page.getByLabel('Search Epic reference');
  await search.pressSequentially('Land Raider');
  await expect(search).toHaveValue('Land Raider');
  await expect(page.getByRole('link', { name: 'Land Raider', exact: true })).toHaveCount(1);
  await fits(page);
  await page.getByRole('link', { name: 'Land Raider', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Land Raider', exact: true })).toBeVisible();
  await expect(page.getByText('Model breakdown', { exact: true })).toBeVisible();
  await expect(page.getByText('1 vehicle model', { exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Speed 20cm', exact: true })).toBeVisible();
  await expect(page.locator('main a[href^="http"], main [target="_blank"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Speed 20cm', exact: true }).click();
  await expect(page.locator('dialog[open]')).toContainText('Speed');
  await expect(page.locator('dialog[open]')).toContainText('20cm');
  await page.locator('dialog[open]').getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Transport (2)', exact: true }).click();
  await expect(page.locator('dialog[open]')).toContainText('Transport');
  await expect(page.locator('dialog[open]')).toContainText('5cm');
  await page.locator('dialog[open]').getByRole('button', { name: 'Close', exact: true }).click();
  for (const [stat, detail] of [
    ['Range 45cm', 'centimetres'],
    ['Firepower 2 x Anti-tank', '4+'],
    ['Assault 2', 'support'],
    ['Armour 6+', '6+']
  ]) {
    const trigger = page.getByRole('button', { name: stat, exact: true });
    await trigger.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('dialog[open]')).toContainText(detail);
    await fits(page);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
  }
  await page.goBack();
  await expect(search).toHaveValue('Land Raider');
  await fits(page);
});

test('pages through the visible Epic unit profiles without losing the reference filter', async ({ page }) => {
  const listUrl = '/epic-40k/reference/imperium?q=land';
  await page.goto(listUrl);
  const first = page.locator('main a[href*="/units/"]').first();
  const second = page.locator('main a[href*="/units/"]').nth(1);
  await expect(first).toBeVisible();
  const nextPath = await second.getAttribute('href');
  await first.click();
  await expect(page.getByRole('navigation', { name: 'Epic unit navigation' })).toBeVisible();
  const pager = page.getByRole('navigation', { name: 'Epic unit navigation' });
  await expect(pager).toContainText('1 of');
  await expect(pager.getByRole('button', { name: 'Previous', exact: true })).toHaveAttribute('aria-disabled', 'true');
  const next = pager.getByRole('button', { name: 'Next', exact: true });
  await expect(next).toBeInViewport({ ratio: 1 });
  const position = () => next.evaluate((element) => {
    const { x, y } = element.getBoundingClientRect();
    return [Math.round(x), Math.round(y)];
  });
  const anchor = await position();
  await next.click();
  await expect(page).toHaveURL(nextPath!);
  await expect(page.getByRole('navigation', { name: 'Epic unit navigation' })).toContainText('2 of');
  await expect.poll(position).toEqual(anchor);
  await page.goBack();
  await expect(page).toHaveURL(listUrl);
  await expect(page.locator('main a[href*="/units/"]').first()).toBeVisible();
});

test('shows Epic range and melee marks and links roster choices to reference', async ({ page }) => {
  await page.goto('/epic-40k/reference/imperium');
  await page.getByLabel('Search Epic reference').fill('Land Raider');
  await page.getByRole('link', { name: 'Land Raider', exact: true }).click();
  const range = page.getByRole('button', { name: 'Range 45cm', exact: true });
  const assault = page.getByRole('button', { name: 'Assault 2', exact: true });
  await expect(range).toContainText('45cm');
  await expect(range.locator('svg')).toHaveCount(1);
  await expect(assault).toContainText('2');
  await expect(assault.locator('svg')).toHaveCount(1);
  await page.goto('/epic-40k/reference/imperium/detachments/E40K_Imperium_SM_Detachment');
  await page.getByRole('link', { name: 'Start an army', exact: true }).click();
  await page.getByLabel('Army name').fill('Epic linked profile ' + Date.now());
  await page.getByRole('button', { name: 'Create army' }).click();
  await page.getByRole('button', { name: 'Add unit' }).click();
  await expect(page.getByRole('link', { name: /full reference/i }).first()).toBeVisible();
});

test('search all factions, inspect a special rule on a card, then open its profile', async ({
  page
}) => {
  await page.goto('/epic-40k/reference');
  const search = page.getByLabel('Search Epic reference');
  for (const [name, rule, explanation] of [
    ['Griffon mortar', 'Artillery', 'direct line of fire'],
    ['Demolisher support tank', 'Close Support', 'Firepower']
  ]) {
    await search.fill(name);
    await page.getByRole('button', { name: rule, exact: true }).click();
    await expect(page.locator('dialog[open]')).toContainText(explanation);
    await fits(page);
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name, exact: true }).click();
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
    await page.goBack();
    await expect(search).toHaveValue(name);
  }
  await search.fill('No matching faction or unit');
  await expect(page.getByText(/No matches/)).toBeVisible();
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(page.getByRole('link', { name: 'Orks', exact: true })).toBeVisible();
});

test('browse faction detachments and open their choices without leaving Depot', async ({
  page
}) => {
  await page.goto('/epic-40k/reference/imperium');
  await expect(page.getByRole('heading', { name: 'Imperium', exact: true })).toBeVisible();
  await page.getByRole('tab', { name: /Detachments/ }).click();
  const search = page.getByLabel('Search Epic reference');
  await search.fill('Space Marine Detachment');
  await expect(
    page.getByRole('link', { name: 'Space Marine Detachment', exact: true })
  ).toHaveCount(1);
  await page.getByRole('link', { name: 'Space Marine Detachment', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Space Marine Detachment', exact: true })
  ).toBeVisible();
  const choice = page.getByRole('button', { name: /^2 Space Marine Units/ });
  await expect(choice).toBeVisible();
  await choice.click();
  await expect(page.locator('dialog[open]')).toContainText('2 Space Marine Units');
  await expect(page.locator('dialog[open]')).toContainText('Main force');
  await expect(page.locator('dialog[open]')).toContainText('2 stands · typically 10 models');
  await page.locator('dialog[open]').getByRole('button', { name: 'Close', exact: true }).click();
  await expect(choice).toBeFocused();
  const captain = page.getByRole('button', { name: /^Captain \(SM w\. Hero\)/ });
  await captain.click();
  const hero = page.locator('dialog[open]').getByRole('button', { name: 'Hero', exact: true });
  await hero.click();
  await expect(page.locator('dialog[open] dialog[open]')).toContainText('Save');
  await page.keyboard.press('Escape');
  await expect(hero).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(captain).toBeFocused();
  await page.getByRole('link', { name: 'Start an army', exact: true }).click();
  await expect(page.getByLabel('First detachment')).toHaveValue('E40K_Imperium_SM_Detachment');
  await page.getByLabel('Army name').fill('Epic reference ' + Date.now());
  await page.getByRole('button', { name: 'Create army' }).click();
  await expect(page.getByRole('heading', { name: 'Space Marine Detachment' })).toBeVisible();
  await expect(page.getByText('2 Space Marine Units', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Add unit' }).click();
  await expect(
    page.getByRole('button', { name: /Main force.*2 Space Marine Units.*30 pts/i })
  ).toHaveCount(1);
  await fits(page);
});

test('read a variant and follow the detachment choice back to its base profile', async ({
  page
}) => {
  await page.goto('/epic-40k/reference/imperium');
  await page.getByLabel('Search Epic reference').fill('Vanquisher');
  await page.getByRole('link', { name: 'Leman Russ battle tank', exact: true }).click();
  await page.getByRole('button', { name: 'Leman Russ Vanquisher', exact: true }).click();
  await expect(page.locator('dialog[open]')).toContainText('Tank Destroyer');
  await fits(page);
  await page.keyboard.press('Escape');
  await page.getByRole('link', { name: /Imperial Guard Tank Detachment/ }).click();
  await page.getByRole('button', { name: /^Leman Russ Battle Tank/i }).click();
  await page
    .locator('dialog[open]')
    .getByRole('link', { name: /Leman Russ battle tank/i })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Leman Russ battle tank', exact: true })
  ).toBeVisible();
  await expect(page.locator('dialog[open]')).toHaveCount(0);
});
