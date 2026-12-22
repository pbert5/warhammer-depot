// Run from the standalone depot-test service against its web neighbour.
import { readFileSync } from 'node:fs';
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
    // A stretched link can receive the pointer event over the thumbnail.
    await photos.scrollIntoViewIfNeeded();
    const box = await photos.boundingBox();
    assert.ok(box);
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.waitForURL('**/faction/orks/datasheet/battlewagon');
    const detail = page.getByTestId('datasheet-fluff').locator('img');
    await detail.waitFor();
    assert.equal(await detail.getAttribute('src'), src);
    await page.goBack();
    await cards.first().waitFor();
    await page.goto('http://web/faction/aeldari');
    await cards.first().waitFor();
    await photos.first().waitFor();
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`Unit photos passed at ${width}px`);
  }
  // Use a fresh browser profile so settings changes are confined to this run.
  const page = await browser.newPage({ viewport: { width: 1366, height: 844 } });
  await page.goto('http://web/settings');
  for (const toggle of ['forge-world-units', 'legends-units']) {
    await page.getByTestId(toggle + '-toggle').click();
  }
  const factions = await (await page.request.get('http://web/data/index.json')).json();
  const manifest = readFileSync(new URL('./photos.txt', import.meta.url), 'utf8').trim().split('\n');
  const expected = new Map(manifest.map(line => {
    const [path, hash] = line.split(' ');
    return [path.replace(/\.(jpg|webp)$/, ''), hash];
  }));
  assert.equal(expected.size, manifest.length);
  const sources = new Map();
  for (const { slug } of factions) {
    const data = await (await page.request.get(`http://web/data/factions/${slug}/faction.json`)).json();
    const keys = data.datasheets.map(sheet => slug + '/' + sheet.slug).filter(key => expected.has(key));
    assert.ok(keys.length, `No coverage for ${slug}`);
    await page.goto('http://web/faction/' + slug);
    const cards = page.locator('#datasheet-results a');
    await expect(cards).toHaveCount(data.datasheets.length);
    let results;
    await expect.poll(async () => {
      results = await cards.evaluateAll(async links => Promise.all(links.map(async link => {
        const img = link.querySelector('img');
        if (!img) return null;
        img.loading = 'eager';
        await img.decode();
        return [new URL(link.href).pathname.split('/').pop(), img.src];
      })));
      return results.filter(Boolean).length;
    }).toBe(keys.length);
    const actual = new Set();
    for (const item of results.filter(Boolean)) {
      const [unit, src] = item;
      const key = slug + '/' + unit;
      assert.equal(new URL(src).origin, 'http://web');
      const hash = expected.get(key);
      assert.ok(hash, key);
      if (sources.has(hash)) assert.equal(sources.get(hash), src);
      sources.set(hash, src);
      actual.add(key);
      expected.delete(key);
    }
    assert.deepEqual(actual, new Set(keys));
    console.log(slug, actual.size, '/', data.datasheets.length);
  }
  assert.equal(expected.size, 0, 'No orphan photo entries');
} finally {
  await browser.close();
}
