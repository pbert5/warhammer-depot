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
    if (new URL(request.url()).origin === new URL(page.url()).origin)
      failedRequests.push(`${request.method()} ${new URL(request.url()).pathname}`);
  });
  return { consoleErrors, failedRequests };
};

test.describe('game design standard catalogue coverage', () => {
  test('opens a real 40K entry for every visible faction, including imported variants', async ({
    page,
    request
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    const health = observeBrowserHealth(page);
    const indexResponse = await request.get('/data/index.json');
    expect(indexResponse.ok()).toBe(true);
    const factions = (await indexResponse.json()) as { slug: string; name?: string }[];
    expect(factions.length).toBeGreaterThan(0);

    for (const faction of factions) {
      // The shared upstream index also carries Adeptus Titanicus, which is not
      // a Warhammer 40,000 faction and has no 40K faction route card.
      if (faction.slug === 'adeptus-titanicus') continue;
      const dataResponse = await request.get(`/data/factions/${faction.slug}/faction.json`);
      expect(dataResponse.ok(), `catalogue JSON for ${faction.slug}`).toBe(true);
      const data = (await dataResponse.json()) as {
        datasheets: { slug: string; name: string }[];
      };
      expect(data.datasheets.length, `entries for ${faction.slug}`).toBeGreaterThan(0);
      const entry = data.datasheets[0];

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
      // A real rule/stat target is evidence that in-app help is reachable from the entry.
      const helpTarget = page.getByRole('button', { name: /stat key|ability|keyword|profile/i }).first();
      if (await helpTarget.count()) {
        await helpTarget.click();
        await expect(page.locator('dialog[open]').first()).toBeVisible();
        await page.keyboard.press('Escape');
      }
      await noOverflow(page);
    }

    expect(health.consoleErrors).toEqual([]);
    expect(health.failedRequests).toEqual([]);
  });

  test('opens a real AoS entry for every faction, including Legends-only factions', async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
    const health = observeBrowserHealth(page);
    await page.goto('/age-of-sigmar/reference', { waitUntil: 'domcontentloaded' });
    const legends = page.getByLabel('Include Legends units');
    if (await legends.count()) await legends.check();
    const faction = page.getByLabel('Faction', { exact: true });

    for (const entry of aosCatalogue.factions) {
      expect(entry.units.length, `units for ${entry.name}`).toBeGreaterThan(0);
      await faction.selectOption({ label: entry.name });
      const unit = entry.units.find((candidate) => !candidate.name.includes('Scourge')) ?? entry.units[0];
      await page.getByLabel('Search units').fill(unit.name);
      const card = page.locator('main .surface-card').filter({ hasText: unit.name }).first();
      await expect(card).toBeVisible();
      await expect(card).toContainText(entry.name);
      await expect(card).toContainText(/\d+ pts/);
      await expect(card.getByRole('link', { name: `Start army with ${unit.name}`, exact: true })).toBeVisible();
      const fact = card.getByRole('button').first();
      if (await fact.count()) {
        await fact.click();
        await expect(page.locator('dialog[open]').first()).toBeVisible();
        await page.keyboard.press('Escape');
      }
      await noOverflow(page);
    }

    expect(health.consoleErrors).toEqual([]);
    expect(health.failedRequests).toEqual([]);
  });

  test('opens a real profile for all six Epic factions and all five Necromunda houses', async ({
    page
  }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 390, height: 844 });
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

    expect(health.consoleErrors).toEqual([]);
    expect(health.failedRequests).toEqual([]);
  });
});
