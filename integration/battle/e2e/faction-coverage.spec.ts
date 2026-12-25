import { expect, test, type Page } from './fixtures';
import { readFileSync } from 'node:fs';

type AosFaction = { name: string; units: { name: string }[] };
type AosCatalogue = { factions: AosFaction[] };
type EpicProfile = { faction: string; name: string };

const aosCatalogue = JSON.parse(
  readFileSync(new URL('../src/aos/catalogue.json', import.meta.url), 'utf8')
) as AosCatalogue;
const epicCatalogue = JSON.parse(
  readFileSync(new URL('../src/epic/profiles.json', import.meta.url), 'utf8')
) as { profiles: EpicProfile[] };

const noOverflow = async (page: Page) => {
  expect(
    await page.evaluate(() =>
      [...document.querySelectorAll('main, dialog[open], dialog[open] [role="dialog"] > div')]
        .filter((node) => node.scrollWidth > node.clientWidth + 1)
        .map((node) => node.tagName)
    )
  ).toEqual([]);
};

const observeBrowserHealth = (page: Page) => {
  const consoleErrors: string[] = [];
  const failedRequests: string[] = [];
  const httpFailures: string[] = [];
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') {
      const text = message.text();
      // The disposable Compose browser requests Google-hosted fonts with the
      // profile header and Google rejects that cross-origin preflight. It is
      // outside Depot's origin and unrelated to catalogue behaviour.
      if (!/Access to font at .*fonts\.gstatic\.com|Failed to load resource: net::ERR_FAILED/.test(text))
        consoleErrors.push(text);
    }
  });
  page.on('requestfailed', (request) => {
    const url = new URL(request.url());
    // Gang deletion intentionally navigates away immediately after the
    // mutation; Chromium may report the cancelled request as failed although
    // the API has already accepted it.
    if (request.method() === 'DELETE' && url.pathname.startsWith('/api/gangs/') &&
        request.failure()?.errorText === 'net::ERR_ABORTED') return;
    if (url.origin === new URL(page.url()).origin)
      failedRequests.push(`${request.method()} ${url.pathname}`);
  });
  page.on('response', (response) => {
    if (response.status() >= 400 && new URL(response.url()).origin === new URL(page.url()).origin)
      httpFailures.push(`${response.status()} ${new URL(response.url()).pathname}`);
  });
  return { consoleErrors, failedRequests, httpFailures };
};

test.describe('game design standard catalogue coverage', () => {
  test('opens a real 40K entry for every visible faction, including imported variants', async ({
    page,
    request
  }) => {
    test.setTimeout(240_000);
    const health = observeBrowserHealth(page);
    const indexResponse = await request.get('/data/index.json');
    expect(indexResponse.ok()).toBe(true);
    const factions = (await indexResponse.json()) as { slug: string; name?: string }[];
    expect(factions.length).toBeGreaterThan(0);

    await page.goto('/settings', { waitUntil: 'domcontentloaded' });
    for (const toggleId of ['forge-world-units-toggle', 'legends-units-toggle']) {
      const toggle = page.getByTestId(toggleId);
      await expect(toggle).toBeVisible();
      if ((await toggle.getAttribute('aria-checked')) !== 'true') await toggle.click();
      await expect(toggle).toHaveAttribute('aria-checked', 'true');
    }

    for (const faction of factions) {
      const dataResponse = await request.get(`/data/factions/${faction.slug}/faction.json`);
      expect(dataResponse.ok(), `catalogue JSON for ${faction.slug}`).toBe(true);
      const data = (await dataResponse.json()) as {
        datasheets: { slug: string; name: string }[];
      };
      expect(data.datasheets.length, `entries for ${faction.slug}`).toBeGreaterThan(0);
      if (faction.slug === 'adeptus-titanicus') {
        expect(data.datasheets, 'Adeptus Titanicus playable Forge World sheets').toHaveLength(4);
      }

      await page.goto(`/faction/${faction.slug}`, { waitUntil: 'domcontentloaded' });
      const card = page.getByTestId('unit-catalogue-card').first();
      await expect(card, `visible catalogue card for ${faction.slug}`).toBeVisible();
      const detailLink = card.locator('a[href*="/datasheet/"]').first();
      await expect(detailLink).toBeVisible();
      const detailPath = await detailLink.getAttribute('href');
      expect(data.datasheets.some((sheet) => detailPath?.endsWith(`/datasheet/${sheet.slug}`))).toBe(
        true
      );
      await detailLink.click();
      await expect(page).toHaveURL(/\/faction\/[^/]+\/datasheet\/[^/]+/);
      await expect(page.getByTestId('datasheet-profile')).toBeVisible();
      const helpTarget = page.getByTestId('datasheet-profile')
        .getByRole('button', { name: /^(Move|Toughness|Save|Wounds|Leadership|Objective Control),/ })
        .first();
      await expect(helpTarget, `in-app explanation target for ${faction.slug}`).toHaveCount(1);
      await helpTarget.click();
      await expect(page.locator('dialog[open]').first()).toBeVisible();
      await page.keyboard.press('Escape');
      await noOverflow(page);
    }

    expect(health.consoleErrors).toEqual([]);
    expect(health.failedRequests).toEqual([]);
    expect(health.httpFailures).toEqual([]);
  });

  test('opens a real AoS entry for every faction, including Legends-only factions', async ({ page }) => {
    test.setTimeout(240_000);
    const health = observeBrowserHealth(page);
    await page.goto('/age-of-sigmar/reference', { waitUntil: 'domcontentloaded' });
    const legends = page.getByLabel('Include Legends units');
    await legends.check();
    const faction = page.getByLabel('Faction', { exact: true });

    for (const entry of aosCatalogue.factions) {
      expect(entry.units.length, `units for ${entry.name}`).toBeGreaterThan(0);
      await faction.selectOption({ label: entry.name });
      const unit = entry.units[0];
      await page.getByLabel('Search units').fill(unit.name);
      const card = page.locator('main .surface-card').filter({ hasText: unit.name }).first();
      await expect(card).toBeVisible();
      await expect(card).toContainText(entry.name);
      await expect(card).toContainText(/\d+ pts/);
      await expect(card.getByRole('link', { name: `Start army with ${unit.name}`, exact: true })).toBeVisible();
      const fact = card.getByRole('button', { name: /^\d+ pts$/i });
      await expect(fact, `in-place explanation target for ${entry.name}`).toHaveCount(1);
      await fact.click();
      await expect(page.getByRole('dialog', { name: 'Battle points', exact: true })).toBeVisible();
      await page.keyboard.press('Escape');
      await noOverflow(page);
    }

    expect(health.consoleErrors).toEqual([]);
    expect(health.failedRequests).toEqual([]);
    expect(health.httpFailures).toEqual([]);
  });

  test('checks each N26 faction, its profile count and an in-app characteristic', async ({ page }) => {
    test.setTimeout(150_000);
    const health = observeBrowserHealth(page);
    const counts = {
      'Ash Waste Nomads': 10,
      'Chaos Helot Cult': 7,
      'Corpse Grinder Cult': 5,
      'Free Ogryns': 4,
      'Genestealer Cults': 8,
      'House Cawdor': 11,
      'House Delaque': 9,
      'House Escher': 19,
      'House Goliath': 17,
      'House Orlock': 18,
      'House Van Saar': 8,
      'Ironhead Squat Prospectors': 10,
      Outcasts: 6,
      'Palanite Enforcers': 10,
      'Spyrer Hunting Party': 6,
      'The Malstrain': 5,
      Venators: 24
    };
    await page.goto('/necromunda/reference?edition=2026&house=Ash+Waste+Nomads');
    const chips = page.getByRole('group', { name: 'Filter by faction' });
    await expect(chips.getByRole('button')).toHaveCount(Object.keys(counts).length + 1);
    for (const [house, count] of Object.entries(counts)) {
      const chip = chips.getByRole('button', { name: house, exact: true });
      await expect(chip.locator('[data-munda-glyph="gang"]'), house).toBeVisible();
      await chip.click();
      await expect(chip).toHaveAttribute('aria-pressed', 'true');
      const cards = page.locator('article').filter({ has: page.locator('h3 [data-munda-glyph="fighter"]') });
      await expect(cards, house).toHaveCount(count);
      await cards.first().getByRole('button', { name: /^Movement,/ }).click();
      await expect(page.getByTestId('necromunda-context'), house).toContainText('N26');
      await noOverflow(page);
      await page.keyboard.press('Escape');
    }
    expect(health.consoleErrors).toEqual([]);
    expect(health.failedRequests).toEqual([]);
    expect(health.httpFailures).toEqual([]);
  });

  test('opens a real profile for all six Epic factions and five dual-edition Necromunda houses', async ({
    page
  }) => {
    test.setTimeout(240_000);
    const health = observeBrowserHealth(page);

    await page.goto('/epic-40k/reference', { waitUntil: 'domcontentloaded' });
    const epicFactions = ['Chaos', 'Eldar', 'Imperium', 'Orks', 'Squats', 'Tyranids'];
    for (const faction of epicFactions) {
      await page.getByRole('link', { name: faction, exact: true }).click();
      const profile = epicCatalogue.profiles.find((entry) => entry.faction === faction);
      expect(profile, `profile for ${faction}`).toBeTruthy();
      await expect(page.getByRole('link', { name: profile!.name, exact: true }).first()).toBeVisible();
      await page.getByRole('link', { name: profile!.name, exact: true }).first().click();
      await expect(page.getByRole('heading', { name: profile!.name, exact: true })).toBeVisible();
      const epicFact = page.getByRole('button', { name: /^(Speed|Range|Firepower|Assault|Armour) / }).first();
      await expect(epicFact, `in-app explanation target for Epic ${faction}`).toHaveCount(1);
      await epicFact.click();
      await expect(page.locator('dialog[open]').first()).toBeVisible();
      await page.keyboard.press('Escape');
      await noOverflow(page);
      await page.goto('/epic-40k/reference', { waitUntil: 'domcontentloaded' });
    }

    await page.goto('/necromunda', { waitUntil: 'domcontentloaded' });
    const houses = ['House Cawdor', 'House Delaque', 'House Escher', 'House Goliath', 'House Orlock'];
    for (const house of houses) {
      const shortcut = page.getByRole('button', { name: `Start a gang with ${house}`, exact: true });
      await expect(shortcut).toBeVisible();
      await shortcut.click();
      await expect(page.getByRole('combobox', { name: 'Gang type', exact: true })).toHaveValue(house);
      await expect(page.getByRole('button', { name: `Enlarge photo for ${house}`, exact: true })).toBeVisible();
      await noOverflow(page);
      await page.goto('/necromunda', { waitUntil: 'domcontentloaded' });
    }

    // Every house has both edition families in the preset picker. Exercise a
    // real preset and a stat explanation at the narrow viewport for each one.
    for (const house of houses) {
      await page.getByRole('button', { name: 'New gang', exact: true }).click();
      await page.getByLabel('Gang name').fill(`Coverage ${house} ${Date.now()}`);
      await page.getByRole('combobox', { name: 'Gang type', exact: true }).selectOption(house);
      await page.getByRole('button', { name: 'Create gang', exact: true }).click();
      for (const edition of ['2023', '2026'] as const) {
        await page.getByRole('button', { name: 'Add fighter', exact: true }).click();
        const picker = page.getByTestId('fighter-preset-picker');
        await expect(picker, `${house} ${edition} picker`).toBeVisible();
        await picker.getByLabel('Preset edition', { exact: true }).selectOption(edition);
        const preset = picker.locator('article').first();
        await expect(preset, `${house} ${edition} preset`).toBeVisible();
        const stat = preset.getByRole('button', { name: /^Movement,/ }).first();
        await expect(stat, `${house} ${edition} stat explanation`).toHaveCount(1);
        await stat.click();
        await expect(page.getByTestId('necromunda-context')).toContainText(edition === '2023' ? '2023' : 'N26');
        await page.keyboard.press('Escape');
        const selectedType = await preset.getByRole('heading', { level: 3 }).innerText();
        await preset.getByRole('button', { name: /^Choose / }).click();
        await expect(page.getByRole('combobox', { name: 'Fighter type', exact: true })).toHaveValue(selectedType.trim());
        await expect(page.getByLabel('Fighter name')).toBeVisible();
        await page.getByRole('button', { name: 'Cancel', exact: true }).click();
      }
      await page.getByRole('button', { name: 'Delete gang', exact: true }).click();
      await page.locator('dialog[open]').getByRole('button', { name: 'Delete gang', exact: true }).click();
    }

    expect(health.consoleErrors).toEqual([]);
    expect(health.failedRequests).toEqual([]);
    expect(health.httpFailures).toEqual([]);
  });
});
