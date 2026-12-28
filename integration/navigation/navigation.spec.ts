import { test, expect, type Page } from './fixtures';

async function observeMotion(page: Page) {
  await page.evaluate(() => {
    document.addEventListener('animationstart', (event) => {
      if (!event.pseudoElement.includes('depot-page')) return;
      const root = document.documentElement;
      const frame = [root.dataset.routeMotion, event.animationName, event.pseudoElement].join(':');
      root.dataset.observed = (root.dataset.observed ?? '') + frame + '|';
    });
  });
}

test('faction navigation reveals the selected card, switches tabs and returns to the list', async ({
  page
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/factions');
  const card = page.locator('a[href="/faction/orks"]');
  await expect(card).toBeVisible();
  await observeMotion(page);
  await card.evaluate((element) => element.scrollIntoView({ block: 'center' }));
  const main = page.locator('#app-content');
  const scroll = await main.evaluate((element) => element.scrollTop);
  const html = page.locator('html');
  const urls: string[] = [];
  page.on('framenavigated', (frame) => urls.push(frame.url()));
  await card.press('Enter');
  await expect(page).toHaveURL('/faction/orks');
  await expect(page.getByTestId('datasheet-search')).toBeVisible();
  await expect(html).toHaveAttribute('data-observed', /expand:depot-reveal:::view-transition-new/);
  await expect(html).not.toHaveAttribute('data-route-motion');
  expect(urls.some((url) => url.includes('filter=codex'))).toBe(false);
  await page.getByTestId('faction-tab-detachments').click();
  await expect(page).toHaveURL('/faction/orks/detachments');
  await expect(html).toHaveAttribute('data-observed', /tab-next:depot-arrive/);
  await page.goBack();
  await expect(page).toHaveURL('/factions');
  await expect(html).toHaveAttribute(
    'data-observed',
    /collapse:depot-reveal:::view-transition-old/
  );
  await expect(html).not.toHaveAttribute('data-route-motion');
  await expect(card).toBeInViewport();
  await expect(card).toBeFocused();
  expect(await main.evaluate((el) => el.scrollTop)).toBeCloseTo(scroll, 0);
  expect(await main.evaluate((el) => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(1);
});

test('reduced motion skips page effects and leaves in-place search responsive', async ({
  page
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/factions');
  await expect(page.getByTestId('faction-search')).toBeVisible();
  await observeMotion(page);
  await page.getByTestId('faction-search').fill('orks');
  await page.locator('a[href="/faction/orks"]').click();
  await expect(page).toHaveURL('/faction/orks');
  await expect(page.getByTestId('datasheet-search')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL('/factions');
  await expect(page.getByTestId('faction-search')).toHaveValue('orks');
  await expect(page.locator('html')).not.toHaveAttribute('data-observed');
});

test('section navigation reverses with the tab order and a detail page opens separately', async ({
  page
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/factions');
  await expect(page.getByTestId('faction-search')).toBeVisible();
  await observeMotion(page);
  const html = page.locator('html');
  const nav = page.getByRole('navigation', { name: 'Primary' });
  await nav.locator('a[href="/armies"]').click();
  await expect(page).toHaveURL('/armies');
  await expect(html).toHaveAttribute('data-observed', /next:depot-arrive/);
  await nav.locator('a[href="/factions"]').click();
  await expect(page).toHaveURL('/factions');
  await expect(html).toHaveAttribute('data-observed', /prev:depot-arrive/);
  await page.locator('a[href="/faction/orks"]').click();
  await expect(page).toHaveURL('/faction/orks');
  await page.locator('a[href="/faction/orks/datasheet/boyz"]').click();
  await expect(page).toHaveURL('/faction/orks/datasheet/boyz');
  await expect(html).toHaveAttribute('data-observed', /open:depot-arrive/);
  await page.goBack();
  await expect(page).toHaveURL('/faction/orks');
  await expect(html).toHaveAttribute('data-observed', /close:depot-arrive/);
});
