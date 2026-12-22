// Run from the standalone depot-test service against its web neighbour.
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

const browser = await chromium.launch();
try {
  for (const width of [1366, 390, 360]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (r.request().resourceType() === 'image' && !r.ok()) errors.push(r.url());
    });
    await page.goto('http://web/faction/orks');
    const cards = page.locator('#datasheet-results a');
    await cards.first().waitFor();
    const photos = cards.locator('img');
    await expect.poll(() => cards.evaluateAll(async links => {
      if (!links.length) return false;
      return (await Promise.all(links.map(async link => {
        const img = link.querySelector('img');
        if (!img) return false;
        img.loading = 'eager';
        await img.decode();
        return link.isConnected && img.alt === '' && img.naturalWidth > 0 &&
          img.src.startsWith(location.origin + '/') && link.getBoundingClientRect().right <= innerWidth;
      }))).every(Boolean);
    })).toBe(true);
    await page.getByTestId('datasheet-role-battleline').click();
    await page.getByText('Boyz', { exact: true }).waitFor();
    assert.equal(await photos.count(), 2);
    await page.getByTestId('datasheet-role-all').click();
    await page.getByTestId('datasheet-search').fill('battlewagon');
    await cards.nth(1).waitFor({ state: 'detached' });
    assert.equal(await cards.count(), 1);
    const src = await photos.getAttribute('src');
    await photos.click();
    await page.waitForURL('**/faction/orks/datasheet/battlewagon');
    const detail = page.getByTestId('datasheet-fluff').locator('img');
    await detail.waitFor();
    assert.equal(await detail.getAttribute('src'), src);
    await page.goBack();
    await cards.first().waitFor();
    await page.goto('http://web/faction/aeldari');
    await cards.first().waitFor();
    assert.equal(await photos.count(), 0);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`Unit photos passed at ${width}px`);
  }
} finally {
  await browser.close();
}
