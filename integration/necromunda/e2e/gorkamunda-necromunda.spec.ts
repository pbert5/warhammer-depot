import { test, expect } from './fixtures';

test('Gorkamunda mob recruitment, vehicle exchange and portable roster', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const fits = async () =>
    expect(
      await page.evaluate(() =>
        [...document.querySelectorAll('main,dialog[open]')]
          .filter((e) => e.scrollWidth > e.clientWidth + 1)
          .map((e) => e.tagName)
      )
    ).toEqual([]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/necromunda');
  await page.getByRole('button', { name: /Ork Mobs.*Start mob/ }).click();
  await page.getByLabel('Gang name').fill('Mektown test ' + Date.now());
  await page.getByLabel('Allegiance').selectOption('Mork');
  await page.getByLabel('Warpaint').selectOption('Red');
  await fits();
  await button('Create gang').click();
  await expect(page.getByText('Mork · Red')).toBeVisible();
  await button('Add fighter').click();
  await expect(button('Choose Road Boss')).toHaveCount(0);
  await fits();
  await button('Choose Dakkaboss').click();
  await page.getByLabel('Fighter name').fill('Gorkamunda test boss');
  await page.getByLabel('Free starting skill').selectOption('Backstab');
  await page.getByRole('combobox', { name: 'Equipment', exact: true }).selectOption('Choppa');
  await button('Add equipment').click();
  await fits();
  await button('Save fighter').click();
  await expect(page.getByText('840 Teef remaining')).toBeVisible();
  await button('Manage gang, stash & vehicles').click();
  await page.getByLabel('Vehicle name').fill('Test trukk');
  await page.getByLabel('Locomotion').selectOption('Walker');
  await page.getByLabel('Main gun').selectOption('Rokkit Launcha');
  await page.getByLabel(/Spikey Feet/).check();
  await fits();
  await button('Add vehicle to roster · 245 Teef').click();
  await button('Save gang').click();
  await expect(page.getByText('595 Teef remaining')).toBeVisible();
  await page.reload();
  await expect(page.getByText(/Test trukk · Medium Walker/)).toBeVisible();
  const download = page.waitForEvent('download');
  await button('Export gang').click();
  const file = await (await download).path();
  await page.goto('/necromunda');
  await page.getByTestId('import-input').setInputFiles(file!);
  await button('Import as new gang').click();
  await expect(page.getByText('595 Teef remaining')).toBeVisible();
  await expect(page.getByText('Mork · Red')).toBeVisible();
  await fits();
  await page.goto('/necromunda');
  await page.getByRole('button', { name: /Gretchin Revolutionary Committee.*Start mob/ }).click();
  await page.getByLabel('Gang name').fill('Grot test ' + Date.now());
  await page.getByLabel('Revolutionary philosophy').selectOption('Kollectivists');
  await button('Create gang').click();
  await button('Add fighter').click();
  await button('Choose Killa Kan').click();
  await page.getByLabel('Fighter name').fill('Test Kan');
  await page.getByLabel('Built-in ranged weapon').selectOption('Burna');
  await page.getByLabel('Built-in melee weapon').selectOption('Killsaw');
  await button('Save fighter').click();
  await expect(page.getByText('750 Teef remaining')).toBeVisible();
  await expect(page.getByText(/to support them/)).toBeVisible();
  await fits();
  expect(errors).toEqual([]);
});

test('Squig ownership survives a copy and promoted prospects keep their card', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/necromunda');
  await page.getByRole('button', { name: /Ork Mobs.*Start mob/ }).click();
  await page.getByLabel('Gang name').fill('Squig test ' + Date.now());
  await page.getByLabel('Allegiance').selectOption('Gork');
  await page.getByLabel('Warpaint').selectOption('Blue');
  await button('Create gang').click();
  for (const type of ['Rukkboss', 'Pet Squig', 'Yoof']) {
    await button('Add fighter').click();
    await button('Choose ' + type).click();
    await page.getByLabel('Fighter name').fill('Test ' + type);
    if (type === 'Rukkboss') await page.getByLabel('Free starting skill').selectOption('Berserker');
    if (type === 'Pet Squig') await page.getByLabel('Squig owner').selectOption({ index: 1 });
    if (type === 'Yoof') await page.getByLabel('Skars', { exact: true }).fill('13');
    await button('Save fighter').click();
    await expect(button('Edit Test ' + type)).toBeVisible();
  }
  await button('Edit Test Yoof').click();
  await page.getByLabel(/Promote to Boy/).selectOption('Medicate');
  await expect(page.getByLabel('Base cost')).toHaveValue('45');
  await button('Save fighter').click();
  await expect(page.getByText('770 Teef remaining')).toBeVisible();
  const download = page.waitForEvent('download');
  await button('Export gang').click();
  const file = await (await download).path();
  await page.goto('/necromunda');
  await page.getByTestId('import-input').setInputFiles(file!);
  await button('Import as new gang').click();
  await expect(page.getByText('Owner · Test Rukkboss')).toBeVisible();
  await expect(page.getByText('770 Teef remaining')).toBeVisible();
});

test('Gorkamunda field guide separates equipment, chassis and campaign rules', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/necromunda/reference?game=gorkamunda');
  await button('Campaign').click();
  await page.getByLabel('Search guide').fill('Teef Thief');
  await expect(page.getByRole('heading', { name: '1 · Teef Thief' })).toBeVisible();
  await page.getByLabel(/Scrap collector keyword/).selectOption('Slave Grot');
  await button('Roll scrap sale').click();
  await expect(page.locator('output')).toContainText(/= (10|20|30) Teef after Wrap-up/);
  await button('Equipment').click();
  await page.getByLabel('Search Equipment').fill('Shokk Attackgun');
  await page.getByText('Shokk Attackgun', { exact: true }).click();
  await expect(page.getByText(/Bigmek only/)).toBeVisible();
  await page.getByRole('combobox', { name: 'Mob', exact: true }).selectOption('Gretchin Revolutionary Committee');
  await expect(page.getByText('Shokk Attackgun', { exact: true })).toHaveCount(0);
  await button('Vehicles').click();
  await expect(page.getByLabel('Chassis')).toHaveValue('Light');
  await expect(page.getByLabel('Chassis').locator('option')).toHaveCount(2);
  await page.getByLabel('Chassis').selectOption('Medium');
  await page.getByLabel('Main gun').selectOption('Splatapult');
  await expect(page.getByText('190 Teef', { exact: true })).toBeVisible();
  await button('Sources').click();
  await expect(page.getByRole('link', { name: /Teef System/ })).toHaveAttribute('href', /1PBzA3O/);
  await expect(page.getByRole('link', { name: /Gorkgo-Morkgo/ })).toHaveAttribute('href', /1xwPSRB/);
});
