import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

type AosFaction = { name: string; units: { name: string }[] };
type AosCatalogue = { factions: AosFaction[] };
type EpicProfile = { faction: string; name: string };

const aosCatalogue = JSON.parse(
  readFileSync(new URL('../../../aos/web/catalogue.json', import.meta.url), 'utf8')
) as AosCatalogue;
const epicCatalogue = JSON.parse(
  readFileSync(new URL('../../../epic/web/profiles.json', import.meta.url), 'utf8')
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
    if (message.type() === 'error') consoleErrors.push(message.text());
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
      const dataResponse = await request.get(`/data/factions/${faction.slug}/faction.json`);
      expect(dataResponse.ok(), `catalogue JSON for ${faction.slug}`).toBe(true);
      const data = (await dataResponse.json()) as {
        datasheets: { slug: string; name: string }[];
      };
      expect(data.datasheets.length, `entries for ${faction.slug}`).toBeGreaterThan(0);
      const entry = data.datasheets[0];

      await page.goto(`/faction/${faction.slug}`, { waitUntil: 'domcontentloaded' });
      await expect(page.getByTestId('unit-catalogue-card').first()).toBeVisible();
      await expect(page.getByText(entry.name, { exact: true }).first()).toBeVisible();
      await page.getByTestId('unit-catalogue-card').first().getByRole('link').click();
      await expect(page.getByRole('heading', { name: entry.name, exact: true })).toBeVisible();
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
      const unit = entry.units[0];
      await page.getByLabel('Search units').fill(unit.name);
      const result = page.getByRole('link', { name: unit.name, exact: true }).first();
      await expect(result).toBeVisible();
      await result.click();
      await expect(page.getByRole('heading', { name: unit.name, exact: true })).toBeVisible();
      await noOverflow(page);
      await page.goBack({ waitUntil: 'domcontentloaded' });
      await expect(faction).toHaveValue(entry.name);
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
