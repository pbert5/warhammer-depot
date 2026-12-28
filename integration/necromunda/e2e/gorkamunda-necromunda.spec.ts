import { test, expect } from './fixtures';

test('Gorkamunda mob launcher starts collapsed and keeps its reference accessible', async ({
  page
}) => {
  await page.goto('/necromunda');
  const launcher = page.getByRole('button', { name: 'Gorkamunda', exact: true });
  const reference = page.getByRole('link', { name: 'Gorkamunda reference' });
  const orks = page.getByRole('button', { name: /Ork Mobs.*Start mob/ });
  const grots = page.getByRole('button', { name: /Gretchin Revolutionary Committee.*Start mob/ });

  await expect(launcher).toHaveAttribute('aria-expanded', 'false');
  await expect(orks).toBeHidden();
  await expect(grots).toBeHidden();
  await expect(reference).toBeVisible();

  await launcher.press('Enter');
  await expect(launcher).toBeFocused();
  await expect(launcher).toHaveAttribute('aria-expanded', 'true');
  await expect(orks).toBeVisible();
  await expect(grots).toBeVisible();
  await launcher.press('Space');
  await expect(launcher).toHaveAttribute('aria-expanded', 'false');
  await expect(orks).toBeHidden();
  await expect(grots).toBeHidden();

  await launcher.click();
  await page.reload();
  await expect(launcher).toHaveAttribute('aria-expanded', 'false');
  await reference.click();
  await expect(page).toHaveURL(/\/necromunda\/reference\?section=gorkamunda$/);
  await expect(page.getByRole('heading', { name: 'Gorkamunda', exact: true })).toBeVisible();
});

test('preset inspection controls stay usable and changing a draft requires confirmation', async ({
  page
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/necromunda');
  await button('Gorkamunda').click();
  await page.getByRole('button', { name: /Ork Mobs.*Start mob/ }).click();
  await page.getByLabel('Gang name').fill('Preset controls ' + Date.now());
  await page.getByLabel('Allegiance').selectOption('Gork');
  await page.getByLabel('Warpaint').selectOption('Blue');
  await button('Create gang').click();
  await button('Add fighter').click();

  const picker = page.getByTestId('fighter-preset-picker');
  const rows = picker.getByRole('list', { name: 'Fighter presets' }).getByRole('listitem');
  await expect(rows.nth(2)).toBeInViewport({ ratio: 1 });
  const search = picker.getByRole('searchbox');
  await search.fill('Pet Squig');
  await expect(rows.first().getByRole('group', { name: 'Kit' })).toContainText('Bite');
  await search.fill('Boy');
  await expect(rows.filter({ has: button('View Boy details') })).toContainText('1 specialisation choice');
  await search.fill('dakka');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Inspiring');
  await expect(rows.first()).toContainText('140 Teef');
  await expect(rows.first().getByRole('group', { name: 'Kit' })).toContainText('None included');
  await expect(rows.first()).toContainText('1 free skill');
  await expect(rows.first().getByLabel('Basic stats').getByText('5″', { exact: true })).toBeVisible();
  await rows.first().getByRole('button', { name: /Base.*Teef/ }).click();
  await expect(page.getByTestId('necromunda-context')).toContainText('recruitment cost');
  await page.keyboard.press('Escape');
  await button('View Dakkaboss details').press('Enter');
  const boss = page.getByTestId('fighter-preset-detail');
  await boss.locator('dt button').first().click();
  await expect(page.getByText('Movement', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await boss.getByRole('button', { name: 'Choose Dakkaboss', exact: true }).click();
  await page.getByLabel('Fighter name').fill('Draft boss');
  await page.getByLabel('Base cost').fill('210');
  await button('Back to presets').click();
  await button('Choose Dakkaboss').click();
  await expect(page.getByLabel('Base cost')).toHaveValue('210');
  await button('Back to presets').click();
  await button('Choose Ardboss').click();
  await expect(page.getByRole('alertdialog')).toContainText('Replace this fighter preset?');
  const preview = page.getByRole('alertdialog');
  await expect(preview.locator('[data-munda-glyph="fighter"]')).toBeVisible();
  await expect(preview.locator('[data-munda-glyph="equipment"]')).toBeVisible();
  await expect(page.getByLabel('Fighter name')).toHaveValue('Draft boss');
  await button('Keep editing').click();
  await expect(page.getByLabel('Fighter name')).toHaveValue('Draft boss');
  await button('Back to presets').click();
  await button('Choose Ardboss').click();
  await button('Replace with Ardboss').click();
  await expect(page.getByLabel('Fighter type')).toHaveValue('Ardboss');
});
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
  await button('Gorkamunda').click();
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
  const gear = page.getByTestId('gork-equipment-results');
  await expect(gear).toHaveAttribute('data-layout', 'list');
  await expect(gear.getByRole('heading')).toHaveText(['Weapons', 'Armour', 'Wargear']);
  await page.getByLabel('Search Equipment', { exact: true }).fill('Choppa');
  await page.getByRole('button', { name: 'Grid', exact: true }).click();
  await expect(gear).toHaveAttribute('data-layout', 'grid');
  await expect(page.getByLabel('Search Equipment', { exact: true })).toHaveValue('Choppa');
  const equip = gear.getByRole('button', { name: 'Equip Choppa', exact: true });
  const choppa = gear.getByTestId('gork-equipment-card').filter({
    has: page.getByRole('button', { name: 'Equip Choppa', exact: true })
  });
  await expect(choppa).toContainText('S+1');
  await equip.click();
  await fits();
  await button('Save fighter').click();
  await expect(page.getByText('840 Teef remaining')).toBeVisible();
  await button('Manage gang, stash & vehicles').click();
  await page.getByLabel('Vehicle name').fill('Test trukk');
  await page.getByLabel('Locomotion').selectOption('Walker');
  await page.getByLabel('Main gun').selectOption('Rokkit Launcha');
  await page.getByRole('checkbox', { name: 'Spikey Feet' }).check();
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
  await button('Gorkamunda').click();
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
  await button('Gorkamunda').click();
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
  const armoury = page.getByRole('region', { name: 'Ork Mobs armoury' });
  const view = armoury.getByRole('group', { name: 'Equipment view' });
  await expect(view.getByRole('button', { name: 'List' })).toHaveAttribute('aria-pressed', 'true');
  await expect(armoury.getByRole('region', { name: 'Weapons', exact: true })).toBeVisible();
  await expect(armoury.getByRole('region', { name: 'Armour', exact: true })).toBeVisible();
  await page.getByLabel('Search Equipment').fill('Shokk Attackgun');
  await view.getByRole('button', { name: 'Grid', exact: true }).click();
  await expect(page.getByLabel('Search Equipment')).toHaveValue('Shokk Attackgun');
  await page.getByText('Shokk Attackgun', { exact: true }).click();
  const gun = page.getByRole('dialog', { name: 'Shokk Attackgun', exact: true });
  await expect(gun).toContainText('Bigmek only');
  await gun.getByRole('button', { name: 'Shokk', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Shokk', exact: true })).toContainText('Intelligence');
  await page.keyboard.press('Escape');
  await expect(gun.getByRole('button', { name: 'Shokk', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(gun).toBeHidden();
  await page
    .getByRole('combobox', { name: 'Mob', exact: true })
    .selectOption('Gretchin Revolutionary Committee');
  const grotArmoury = page.getByRole('region', { name: 'Gretchin Revolutionary Committee armoury' });
  await expect(grotArmoury).toBeVisible();
  await expect(grotArmoury.getByText('Shokk Attackgun', { exact: true })).toHaveCount(0);
  await page
    .getByRole('group', { name: 'Gorkamunda reference' })
    .getByRole('button', { name: 'Vehicles' })
    .click();
  await expect(page.getByRole('combobox', { name: 'Chassis', exact: true })).toHaveValue('Light');
  await expect(
    page.getByRole('combobox', { name: 'Chassis', exact: true }).locator('option')
  ).toHaveCount(2);
  await button('Manoeuvrable').click();
  await expect(page.getByRole('dialog', { name: 'Manoeuvrable' })).toContainText('90°');
  await page.keyboard.press('Escape');
  await page.getByRole('combobox', { name: 'Chassis', exact: true }).selectOption('Medium');
  await page.getByLabel('Main gun').selectOption('Splatapult');
  await expect(page.getByText('190 Teef', { exact: true })).toBeVisible();
  await button('Sources').click();
  await expect(page.getByRole('link', { name: /Teef System/ })).toHaveAttribute('href', /1PBzA3O/);
  await expect(page.getByRole('link', { name: /Gorkgo-Morkgo/ })).toHaveAttribute(
    'href',
    /1xwPSRB/
  );
});

test('Gorkamunda portraits match the fighter in the gallery, sheet and enlarged view', async ({
  page
}) => {
  await page.goto('/necromunda/reference?section=gorkamunda');
  const gallery = page.getByRole('region', { name: 'Fighter gallery' });
  const portrait = (name: string) =>
    gallery.getByRole('button', { name: 'View ' + name + ' details', exact: true }).locator('img');
  const checkProfile = async (name: string, asset: RegExp, caption: string) => {
    await expect(portrait(name)).toHaveAttribute('src', asset);
    await gallery.getByRole('button', { name: 'View ' + name + ' details', exact: true }).click();
    const sheet = page.getByRole('dialog', { name, exact: true });
    const enlarge = sheet.getByRole('button', { name: 'Enlarge photo for ' + name });
    await expect(enlarge.locator('img')).toHaveAttribute('src', asset);
    await enlarge.click();
    const photo = page.getByTestId('necromunda-photo-dialog');
    await expect(photo).toHaveAccessibleName(name);
    await expect(photo.locator('img')).toHaveAttribute('src', asset);
    await photo.locator('img').evaluate((img: HTMLImageElement) => img.decode());
    await expect(photo.locator('figcaption')).toContainText(caption);
    await page.keyboard.press('Escape');
    await expect(enlarge).toBeFocused();
    await page.keyboard.press('Escape');
  };

  await checkProfile('Boy', /\/ork-boy-with-slugga-and-choppa-/, 'Ork Boy with slugga and choppa');
  await expect(portrait('Yoof')).toHaveAttribute('src', /\/ork-boy-with-stikkbomb-/);
  await page
    .getByRole('combobox', { name: 'Mob', exact: true })
    .selectOption('Gretchin Revolutionary Committee');
  await checkProfile('Banna Wava', /\/makari-with-banner-/, 'Makari carrying the Waaagh! banner');
  await expect(portrait('Squigherder')).toHaveAttribute('src', /\/goblin-with-leashed-squig-/);
  await expect(portrait('Snotling Swarm')).toHaveAttribute('src', /\/snotling-swarm-/);
  await expect(portrait('Sneaky Git')).toHaveAttribute('src', /\/grot-kommando-/);
  await expect(portrait('Noizy Git')).toHaveAttribute('src', /\/goblin-with-horn-/);
  await expect(portrait('Pet Squig')).toHaveAttribute('src', /\/cave-squig-/);
  await expect(portrait('Loyal Attack Squig')).toHaveAttribute('src', /\/armoured-cave-squig-/);
});

test('Gorkamunda equipment and chassis show each mob’s gear and vehicle types', async ({
  page
}) => {
  await page.goto('/necromunda/reference?section=gorkamunda');
  const tabs = page.getByRole('group', { name: 'Gorkamunda reference' });
  const photo = (name: string) =>
    page.getByRole('button', { name: 'Enlarge photo for ' + name, exact: true }).locator('img');
  for (const mob of ['Ork Mobs', 'Gretchin Revolutionary Committee']) {
    await page.getByRole('combobox', { name: 'Mob', exact: true }).selectOption(mob);
    await tabs.getByRole('button', { name: 'Equipment' }).click();
    const armoury = page.getByRole('region', { name: mob + ' armoury' });
    await expect(photo('Pet Squig')).toHaveAttribute('src', /\/cave-squig-/);
    await expect(photo('Loyal Attack Squig')).toHaveAttribute('src', /\/armoured-cave-squig-/);
    await expect(photo('Ammo Runt')).toHaveAttribute('src', /\/ammo-runt-/);
    if (mob === 'Ork Mobs') {
      await expect(photo('Banna')).toHaveAttribute('src', /\/nob-with-banna-/);
      await expect(photo('Grot Whip')).toHaveAttribute('src', /\/runtherd-with-whip-/);
      await expect(photo('Grot Zappa')).toHaveAttribute('src', /\/runtherd-with-zappa-/);
      await expect(photo('Killsaw')).toHaveAttribute('src', /\/meganob-with-killsaws-/);
    } else {
      await expect(photo('Squig Prod')).toHaveAttribute('src', /\/goblin-with-squig-prod-/);
      await expect(photo('War Squig')).toHaveAttribute('src', /\/squig-hopper-/);
    }
    await armoury
      .locator('button[aria-label^="Enlarge photo for "] img')
      .evaluateAll((images: HTMLImageElement[]) =>
        Promise.all(
          images.map((image) => {
            image.loading = 'eager';
            return image.decode();
          })
        )
      );
    await tabs.getByRole('button', { name: 'Vehicles' }).click();
    await expect(photo('Medium chassis')).toHaveAttribute('src', /\/trukk-/);
    if (mob === 'Ork Mobs') {
      await expect(photo('Heavy chassis')).toHaveAttribute('src', /\/gunwagon-/);
    } else {
      await expect(photo('Light chassis')).toHaveAttribute('src', /\/grot-tanks\//);
    }
  }
});

test('Banna Wava keeps its profile and banner rules when the portrait fails', async ({ page }) => {
  await page.route('**/makari-with-banner-*.webp', (route) => route.abort());
  await page.goto('/necromunda/reference?section=gorkamunda');
  await page
    .getByRole('combobox', { name: 'Mob', exact: true })
    .selectOption('Gretchin Revolutionary Committee');
  await page.getByRole('button', { name: 'View profile for Banna Wava' }).click();
  const sheet = page.getByRole('dialog', { name: 'Banna Wava', exact: true });
  await expect(sheet.getByText('Banner (included)', { exact: true })).toBeVisible();
  await expect(sheet.getByText(/Multiple banners do not stack/)).toBeVisible();
  await expect(sheet.getByRole('button', { name: 'Enlarge photo for Banna Wava' })).toHaveCount(0);
});

test('Illustrated Gorkamunda reference opens from Necromunda and covers both mobs', async ({
  page
}) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const loaded = async (selector: string, count: number) => {
    const images = page.locator(selector);
    await expect(images).toHaveCount(count);
    await images.evaluateAll(async (nodes) =>
      Promise.all(
        nodes.map(async (node) => {
          const img = node as HTMLImageElement;
          img.loading = 'eager';
          await img.decode();
          if (new URL(img.src).origin !== location.origin || !img.naturalWidth)
            throw Error(img.alt);
        })
      )
    );
  };
  await page.goto('/necromunda/reference');
  const nav = page.getByRole('navigation', { name: 'Reference sections' });
  const gork = nav.getByRole('button', { name: 'Gorkamunda' });
  await page.getByLabel('Search reference').fill('Orlock');
  await gork.click();
  await expect(gork).toHaveAttribute('aria-current', 'page');
  await expect(page).toHaveURL(/section=gorkamunda/);
  await expect(page.getByLabel('Search reference')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Gorkamunda', exact: true })).toBeVisible();
  await page.goBack();
  await expect(page.getByLabel('Search reference')).toHaveValue('Orlock');
  await page.goForward();
  await expect(gork).toHaveAttribute('aria-current', 'page');
  await page.reload();
  await expect(gork).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('main a[href*="game=gorkamunda"]')).toHaveCount(0);
  const gallery = '[aria-label="Fighter gallery"] img';
  await loaded(gallery, 13);
  const opener = button('Enlarge photo for Dakkaboss');
  await opener.click();
  const photo = page.getByTestId('necromunda-photo-dialog');
  await expect(photo).toHaveAccessibleName('Dakkaboss');
  await loaded('dialog[open] img', 1);
  await page.keyboard.press('ArrowRight');
  await expect(photo).toHaveAccessibleName('Ardboss');
  await loaded('dialog[open] img', 1);
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await page.getByLabel('Search Fighters').fill('Bigmek');
  await loaded(gallery, 3);
  await button('View profile for Bigmek').click();
  const fighterSheet = page.getByRole('dialog', { name: 'Bigmek', exact: true });
  const fighterPager = page.getByRole('navigation', { name: 'Fighter navigation' });
  await expect(fighterPager.getByRole('status')).toContainText('3 of 3');
  await expect(fighterPager.getByRole('button', { name: 'Next', exact: true })).toHaveAttribute(
    'aria-disabled',
    'true'
  );
  await fighterPager.getByRole('button', { name: 'Previous', exact: true }).click();
  await expect(fighterPager.getByRole('status')).toContainText('2 of 3');
  await expect(fighterSheet).toBeHidden();
  await fighterPager.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(fighterSheet).toHaveAccessibleName('Bigmek');
  await page.getByText(/Available equipment \(/).click();
  await expect(page.getByText('Shokk Attackgun', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await page
    .getByRole('combobox', { name: 'Mob', exact: true })
    .selectOption('Gretchin Revolutionary Committee');
  await loaded(gallery, 14);
  await page
    .getByRole('group', { name: 'Gorkamunda reference' })
    .getByRole('button', { name: 'Vehicles' })
    .click();
  await loaded('main button[aria-label^="Enlarge photo for "] img', 2);
  await button('Equipment').click();
  await expect(button('Enlarge photo for Grot Blasta')).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true);
  await nav.getByRole('button', { name: 'Vehicles' }).click();
  await expect(page.getByRole('region', { name: 'Gorkamunda' })).toHaveCount(0);
  await expect(page.getByLabel('Search reference')).toBeVisible();
});

test('Gorkamunda rules PDF opens on demand inside the reference', async ({ page }) => {
  const url = 'https://gorkamorka.co.uk/uploads/gorkamunda-26.pdf';
  await page.route(url, (route) => route.fulfill({ contentType: 'text/html', body: 'Preview' }));
  await page.goto('/necromunda/reference?section=gorkamunda');
  const controls = page.getByRole('group', { name: 'Gorkamunda reference' });
  const viewer = page.locator('iframe[title="Gorkamorkamunda 26 rules PDF"]');
  await expect(controls).toBeVisible();
  await expect(viewer).toHaveCount(0);
  await controls.getByRole('button', { name: 'Rules PDF' }).click();
  await expect(viewer).toBeVisible();
  await expect(viewer).toHaveAttribute('src', url);
  const fallback = page.getByRole('link', { name: 'Open PDF in new tab' });
  await expect(fallback).toHaveAttribute('href', url);
  await expect(fallback).toHaveAttribute('target', '_blank');
  await expect(fallback).toHaveAttribute('rel', /noreferrer/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await controls.getByRole('button', { name: 'Fighters' }).click();
  await expect(viewer).toHaveCount(0);
});

test('a GRC recruit, saved skills and nested rule explanations keep the gang open', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 844 });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  const dialog = (name: string) => page.getByRole('dialog', { name, exact: true });
  await page.goto('/necromunda');
  await button('Gorkamunda').click();
  await page.getByRole('button', { name: /Gretchin Revolutionary Committee.*Start mob/ }).click();
  await page.getByLabel('Gang name').fill('Rule checks ' + Date.now());
  await page.getByLabel('Revolutionary philosophy').selectOption('Self-Preservationists');
  await button('Create gang').click();
  await button('Self-Preservationists').click();
  await expect(dialog('Self-Preservationists')).toContainText('Long Range');
  await page.keyboard.press('Escape');
  const gang = page.url();
  await button('Add fighter').click();
  await button('Choose Scrapper').click();
  await page.getByLabel('Fighter name').fill('Draft Scrapper');
  await button('Cunning').press('Enter');
  const skill = dialog('Cunning').getByRole('button', { name: 'Overwatch', exact: true });
  await skill.press('Space');
  await expect(dialog('Overwatch')).toContainText('interrupt');
  await page.keyboard.press('Escape');
  await expect(skill).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(button('Cunning')).toBeFocused();
  await expect(page.getByLabel('Fighter name')).toHaveValue('Draft Scrapper');
  await page.getByLabel('Free starting skill').selectOption('Overwatch');
  await button('Save fighter').click();
  await expect(button('Edit Draft Scrapper')).toBeVisible();
  await page.reload();
  await button('Inspiring').click();
  await expect(dialog('Inspiring')).toContainText('Group Activation');
  await page.keyboard.press('Escape');
  await expect(button('Inspiring')).toBeFocused();
  await page.getByText('Fighter rules', { exact: true }).click();
  await button('Head Honcho').click();
  await expect(dialog('Head Honcho')).toContainText('leader');
  await expect(page).toHaveURL(gang);
  expect(page.context().pages()).toHaveLength(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
