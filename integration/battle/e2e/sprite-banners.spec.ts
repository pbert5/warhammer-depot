import { expect, test } from './fixtures';

test.use({ hasTouch: true });

test('a tap gives the sprite a local banner, a hold or throw does not', async ({
  page, request, e2eProfileId
}) => {
  const url = '/api/profile-configuration';
  const headers = { 'x-depot-profile-id': e2eProfileId };
  const original = await request.get(url, { headers });
  const profile = await original.json();
  const saved = await request.put(url, {
    headers: { ...headers, 'if-match': original.headers().etag },
    data: { ...profile, values: {
      ...profile.values, visualTheme: 'Nyan', neonExtreme: 'true', puppyCompanion: 'none',
      neonLaunchInterval: '0', neonBannerChance: '0', neonCatPool: '["apple--gif"]',
      neonRoamerCount: '1', neonPropLimit: '0', neonCatSize: '120', neonCatSizeSD: '0'
    } }
  });
  expect(saved.ok()).toBe(true);
  try {
    await page.setViewportSize({ width: 360, height: 844 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/settings');
    const sprite = page.getByRole('button', { name: /Pet Apple Nyan Cat/ });
    const counter = page.locator('.puppynet-counter');
    const banner = page.locator('.sprite-banner');
    await expect(sprite).toBeVisible();
    await sprite.tap();
    await expect(counter).toHaveText('0001');
    await expect(banner).toBeVisible();
    await expect(page.locator('.puppynet-cat-reply, .puppynet-pet')).toHaveCount(0);
    const first = await banner.textContent();
    const start = (await sprite.boundingBox())!;
    await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2);
    await page.mouse.down();
    await page.mouse.move(350, 750, { steps: 6 });
    await page.mouse.up();
    await expect(banner).toBeHidden();
    await expect(counter).toHaveText('0001');
    const placed = (await sprite.boundingBox())!;
    await page.mouse.move(placed.x + placed.width / 2, placed.y + placed.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(550);
    await page.mouse.up();
    await expect(counter).toHaveText('0001');
    await expect(banner).toBeHidden();
    await sprite.press('Enter');
    await expect(counter).toHaveText('0002');
    await expect(banner).toBeVisible();
    await expect(banner).not.toHaveText(first!);
    const box = (await banner.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
    expect(box.y).toBeGreaterThan(42);
    expect(box.y + box.height).toBeLessThanOrEqual(844);
    expect(Math.abs(placed.x - box.x - box.width)).toBeLessThan(12);
    await sprite.press('ArrowLeft');
    await expect.poll(async () => (await banner.boundingBox())!.x).toBeLessThan(box.x);
    await expect(banner).toHaveCount(0);
  } finally {
    const current = await request.get(url, { headers });
    const restored = await request.put(url, {
      headers: { ...headers, 'if-match': current.headers().etag }, data: profile
    });
    expect(restored.ok()).toBe(true);
  }
});
