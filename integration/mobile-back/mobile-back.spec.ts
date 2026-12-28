import { test, expect, type Page } from './fixtures';
import { createRoster, resetClientState } from './utils';

const touchSwipe = async (page: Page, from: [number, number], to: [number, number]) => {
  const client = await page.context().newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: from[0], y: from[1] }]
  });
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: to[0], y: to[1] }]
  });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await client.detach();
};

test('a left swipe follows the mobile Back link, including its list anchor', async ({
  page,
  isMobile
}) => {
  await page.goto('/factions');
  await expect(page.getByTestId('faction-search')).toBeVisible();
  await expect(page.getByTestId('mobile-back-button')).toHaveCount(0);
  await touchSwipe(page, [310, 350], [70, 350]);
  await expect(page).toHaveURL('/factions');

  const sheet = '/faction/orks/datasheet/boyz';
  await page.goto(sheet);
  await expect(page.getByRole('heading', { name: 'Boyz', exact: true }).first()).toBeVisible();
  const back = page.getByTestId('mobile-back-button');
  if (isMobile) await expect(back).toHaveAttribute('href', /^\/faction\/orks#\d+$/);
  else await expect(back).toHaveCount(0);
  const destination = isMobile ? await back.getAttribute('href') : sheet;

  await touchSwipe(page, [100, 240], [260, 240]); // right
  await touchSwipe(page, [180, 180], [180, 330]); // vertical
  await touchSwipe(page, [180, 180], [140, 180]); // short
  await expect(page).toHaveURL(sheet);

  await touchSwipe(page, [310, 240], [70, 240]);
  await expect(page).toHaveURL(destination!);
});

test('roster Back returns to Units before leaving the roster', async ({ page, isMobile }) => {
  await resetClientState(page);
  const { rosterBaseUrl } = await createRoster(page, { factionLabel: 'Orks' });
  const quickUrl = `${rosterBaseUrl}?view=quick`;
  const tabs = page.getByTestId('roster-tabs');
  const tab = (name: string) => tabs.getByRole('button', { name, exact: true });
  const back = page.getByTestId('mobile-back-button');

  await page.goto(`${quickUrl}&tab=rules#rules-movement`);
  await expect(page.locator('#rules-movement')).toBeInViewport();
  if (!isMobile) {
    await expect(back).toHaveCount(0);
    const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(crumbs.getByRole('link', { name: 'Rosters' })).toHaveAttribute('href', '/rosters');
    return;
  }

  for (const name of ['Rules', 'Detachment', 'Stratagems']) {
    if (name !== 'Rules') await tab(name).click();
    await expect(tab(name)).toHaveAttribute('aria-current', 'page');
    await expect(back).toHaveAccessibleName('Back to Units');
    await back.tap();
    await expect(page).toHaveURL(quickUrl);
    await expect(tab('Units')).toHaveAttribute('aria-current', 'page');
    await expect(back).toHaveAccessibleName('Back to Rosters');
  }

  await back.tap();
  await expect(page).toHaveURL('/rosters');
});
