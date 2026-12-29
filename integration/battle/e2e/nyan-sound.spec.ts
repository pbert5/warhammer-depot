import { expect, test, type Page } from './fixtures';
import { flightClips } from '../src/configuration/neon/flight-clips';

type SoundWindow = Window & { playedCues?: string[] };

async function openScene(page: Page, count: number) {
  await page.route('**/api/profile-configuration', async route => {
    const response = await route.fetch();
    const personal = await response.json();
    await route.fulfill({ response, json: {
      ...personal, values: {
        ...personal.values, visualTheme: 'Nyan', neonExtreme: 'true', neonMusic: 'off',
        neonBorders: 'hot', neonYeetDamping: '0', neonRoamerCount: String(count), neonLaunchInterval: '0',
        neonPropLimit: '0', puppyCompanion: 'none', neonCatPool: '["aqua--gif","lime--gif"]',
        neonCatSize: '128', neonCatSizeSD: '0'
      }
    } });
  });
  await page.setViewportSize({ width: count === 1 ? 390 : 1280, height: 844 });
  await page.clock.install();
  await page.goto('/settings');
  const cats = page.locator('.neon-scene__wanderer');
  await expect(cats).toHaveCount(count);
  const cat = cats.first();
  await expect(cat).toBeVisible();
  await page.clock.pauseAt(new Date(await page.evaluate(() => Date.now()) + 180));
  // Launch both cats facing the same way so their hit targets line up on a sweep.
  await page.evaluate(() => {
    const random = Math.random;
    Math.random = () => 0.75;
    for (const actor of document.querySelectorAll('.neon-scene__wanderer')) {
      actor.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' }));
    }
    Math.random = random;
  });

  // Observe the real audio graph without replacing playback or the decoded buffer.
  await page.evaluate(clips => {
    const played: string[] = [];
    (window as SoundWindow).playedCues = played;
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (when, offset, duration) {
      start.call(this, when, offset, duration);
      if (!this.buffer || this.context.state !== 'running' || !duration) return;
      const ms = Math.round((offset ?? 0) * 1000);
      const bank = Object.entries(clips).find(([, times]) => times.slice(0, -1).some(time => time === ms));
      if (bank) played.push(bank[0]);
    };
  }, flightClips);
  const sounds = () => page.evaluate(() => (window as SoundWindow).playedCues ?? []);

  await cat.press('Enter');
  await expect.poll(sounds).toEqual(['pet']);
  const rect = (await cat.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await expect(cat).toHaveAttribute('data-dragging', 'true');
  return { cat, cats, sounds };
}

test('Extreme Nyan sounds one bump when a grabbed cat sweeps into another', async ({ page }) => {
  const { cats, sounds } = await openScene(page, 2);
  const target = (await cats.last().boundingBox())!;
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2);
  await page.clock.runFor(120);
  await page.mouse.up();
  await expect.poll(sounds).toEqual(['pet', 'grab', 'bump', 'drop']);
});

test('Extreme Nyan plays a hot throw, rebounds and split, and respects mute', async ({ page }) => {
  const { cat, sounds } = await openScene(page, 1);
  await page.mouse.move(100, 350);
  await page.clock.runFor(112);
  await page.mouse.move(145, 350);
  await page.mouse.move(200, 350);
  await page.mouse.up();
  await page.clock.runFor(560);
  await expect.poll(sounds).toEqual(expect.arrayContaining(['grab', 'throw', 'wall', 'spark', 'split']));
  const played = await sounds();
  expect(played.filter(kind => kind === 'pet')).toHaveLength(1);
  await page.getByRole('slider', { name: 'Sound intensity' }).press('Home');
  await page.clock.runFor(100);
  await cat.press('Enter');
  await page.clock.runFor(80);
  expect(await sounds()).toEqual(played);
});
