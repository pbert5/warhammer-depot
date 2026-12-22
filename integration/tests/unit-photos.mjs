// Run from the standalone depot-test service against its web neighbour.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { chromium, expect } from '@playwright/test';

// Both themes must serve the original photo bytes, including the studio
// backdrop. Only the frame's presentation should change.
async function checkPhoto(page, photo, large = false) {
  const dark = await page.locator('html.dark').count();
  const frame = photo.locator('..');
  await expect(frame).toHaveCSS('isolation', 'isolate');
  await expect(frame).toHaveCSS('background-image', dark ? /radial-gradient/ : 'none');
  await expect(photo).toHaveCSS('mix-blend-mode', dark ? 'multiply' : 'normal');
  const file = large ? 'previews.txt' : 'photos.txt';
  const manifest = readFileSync(new URL(file, import.meta.url), 'utf8');
  const path = (large ? 'large/' : '') + 'orks/battlewagon.jpg';
  const [, digest] = manifest.split('\n').find(line => line.startsWith(path + ' ')).split(' ');
  const response = await page.request.get(await photo.evaluate(img => img.currentSrc));
  assert.equal(createHash('sha256').update(await response.body()).digest('hex'), digest);
}

async function preview(page, scope, close = 'Escape') {
  const trigger = scope.getByRole('button', { name: 'Enlarge photo of Battlewagon' });
  await expect(trigger).toBeVisible();
  const url = page.url();
  await trigger.click();
  const popup = page.getByRole('dialog', { name: 'Battlewagon', exact: true });
  await expect(popup).toBeVisible();
  const photo = popup.getByAltText('Battlewagon');
  await expect.poll(() => photo.evaluate(img => img.naturalWidth)).toBeGreaterThan(600);
  await checkPhoto(page, photo, true);
  const box = await photo.boundingBox();
  assert.ok(box.width > 240 && box.x >= 0 && box.x + box.width <= page.viewportSize().width);
  if (close === 'Escape') await page.keyboard.press('Escape');
  else if (close === 'backdrop') await page.mouse.click(3, 3);
  else await popup.getByRole('button', { name: 'Close photo' }).click();
  await expect(popup).toHaveCount(0);
  await expect(trigger).toBeFocused();
  assert.equal(page.url(), url);
}

async function layout(page, name, scope = page) {
  const button = scope.getByRole('button', { name: name + ' view', exact: true });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-unit-view]')).toHaveAttribute('data-unit-view', name.toLowerCase());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
}

async function checkArmyViews(page) {
  // Keep all writes in this browser test, including when run against a live web container.
  const documents = { collections: new Map(), rosters: new Map() };
  await page.route('**/api/**', async route => {
    const request = route.request();
    const [, , kind, id] = new URL(request.url()).pathname.split('/');
    const store = documents[kind];
    if (!store) return route.fulfill({ status: 404, json: {} });
    if (request.method() === 'PUT') store.set(id, request.postDataJSON());
    return route.fulfill({ json: id ? store.get(id) ?? null : [...store.values()] });
  });
  await page.goto('http://web/faction/orks/datasheet/battlewagon');
  const bookmark = page.getByTestId('bookmark-datasheet-button');
  await bookmark.click();
  await expect(bookmark).toHaveAttribute('aria-label', 'Remove bookmark');
  await page.goto('http://web/');
  const saved = page.getByTestId('bookmark-card').filter({ hasText: 'Battlewagon' });
  await expect(page.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
  await expect(saved.locator('img')).toBeVisible();
  await saved.locator('img').click();
  await page.waitForURL('**/faction/orks/datasheet/battlewagon');
  await page.goto('http://web/collections');
  await page.getByTestId('create-collection-button').click();
  await page.getByLabel('Name', { exact: true }).fill('Photo test');
  await page.getByLabel('Faction').selectOption('orks');
  await page.getByTestId('create-collection-submit').click();
  await page.getByTestId('add-collection-units-button').click();
  await preview(page, page.getByTestId('inventory-card-battlewagon'));
  await layout(page, 'List');
  await page.getByRole('button', { name: 'Add configured units' }).click();
  const boyz = page.getByTestId('datasheet-card-boyz');
  const size = boyz.getByRole('combobox');
  const addBoyz = boyz.getByRole('button', { name: 'Add', exact: true });
  await size.selectOption({ index: 1 });
  await layout(page, 'Grid');
  await layout(page, 'List');
  await expect(boyz.locator('.unit-size-picker > span')).toHaveText('20 models');
  await expect(boyz.getByText('180 pts', { exact: true })).toBeVisible();
  const [image, selector, button] = await Promise.all(
    [boyz.locator('img'), size, addBoyz].map(control => control.boundingBox())
  );
  assert.ok(image.x + image.width <= selector.x && selector.x + selector.width <= button.x);
  assert.ok(Math.abs(selector.y - button.y) < 2 && button.y + button.height <= image.y + image.height);
  await addBoyz.click();
  await layout(page, 'Grid');
  await expect(page.getByRole('button', { name: /Review Selection/i })).toContainText('180 pts');
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Clear' }).click();
  await expect(page.getByTestId('unit-selection-summary')).toHaveCount(0);
  await page.getByTestId('datasheet-search').fill('Battlewagon');
  await page.waitForURL(/q=Battlewagon/i);
  const picker = page.getByTestId('datasheet-card-battlewagon');
  await preview(page, picker);
  assert.ok((await picker.locator('img').boundingBox()).width >= 100);
  await page.getByTestId('add-datasheet-battlewagon').click();
  const review = page.getByRole('button', { name: /Review Selection/i });
  await review.click();
  const summary = page.getByTestId('unit-selection-summary');
  await layout(page, 'List', summary);
  await layout(page, 'Grid', summary);
  await preview(page, summary);
  await summary.getByRole('button', { name: 'Confirm' }).click();
  const card = page.getByTestId('collection-unit-card');
  await preview(page, card, 'close');
  assert.ok((await card.locator('img').boundingBox()).width >= 100);
  await expect(page.getByTestId('roster-unit-profile')).toHaveCount(0);
  const collectionUrl = page.url();
  await card.getByTestId('collection-unit-toggle-details').click();
  await expect(card.getByTestId('roster-unit-profile')).toBeVisible();
  await layout(page, 'List');
  await layout(page, 'Grid');
  await expect(card.getByTestId('roster-unit-profile')).toBeVisible();
  await card.getByTestId('collection-unit-toggle-details').click();
  await card.getByText('Battlewagon', { exact: true }).click();
  await page.waitForURL('**/units/*/edit');
  await preview(page, page);
  await page.goto(collectionUrl);
  await page.getByTestId('toggle-selection-mode').click();
  await expect(card.getByTestId('unit-photo')).toHaveCount(0);
  await card.locator('img').click();
  await expect(card).toHaveAttribute('aria-checked', 'true');
  await page.getByTestId('cancel-selection').click();
  await page.getByTestId('create-roster-from-collection-button').click();
  await page.waitForURL('**/new-roster');
  const add = page.getByRole('button', { name: /Select Battlewagon for roster/ });
  await preview(page, page);
  await expect(add).toHaveAttribute('aria-pressed', 'false');
  await add.click();
  await layout(page, 'List');
  await expect(page.getByRole('button', { name: 'Remove Battlewagon from roster' })).toHaveAttribute('aria-pressed', 'true');
  await layout(page, 'Grid');
  await review.click();
  await summary.getByRole('button', { name: 'Confirm' }).click();
  await page.getByTestId('detachment-field').getByRole('switch').first().check();
  await page.getByTestId('submit-button').click();
  await page.waitForURL('**/rosters/*/edit');
  const edit = page.getByTestId('roster-unit-card-battlewagon');
  await layout(page, 'List');
  await layout(page, 'Grid');
  await preview(page, edit);
  const rosterUrl = page.url().replace(/\/edit$/, '');
  await edit.getByText('Battlewagon', { exact: true }).click();
  await page.waitForURL('**/units/*/edit');
  await preview(page, page);
  await page.goto(rosterUrl);
  await layout(page, 'List');
  await layout(page, 'Grid');
  await preview(page, page, 'backdrop');
  await expect(page.getByTestId('roster-unit-profile')).toHaveCount(0);
  for (const path of ['/rosters', '/collections', '/armies', '/', '/factions']) {
    await page.goto('http://web' + path);
    await layout(page, 'List');
    await layout(page, 'Grid');
    await expect(page.locator('main .unit-photo-frame img').first()).toBeVisible();
  }
  if (page.viewportSize().width === 360) {
    await page.goto('http://web/faction/orks/detachments');
    await layout(page, 'List');
    await layout(page, 'Grid');
    await expect(page.getByTestId('detachment-card').first()).toBeVisible();
    await page.goto(rosterUrl + '/add-units');
    await layout(page, 'List');
    await layout(page, 'Grid');
    await expect(page.getByTestId('datasheet-results')).toBeVisible();
    await page.goto(collectionUrl);
    await page.getByTestId('add-collection-units-button').click();
    await page.getByTestId('inventory-card-battlewagon').getByRole('button', { name: 'Add Battlewagon' }).click();
    await page.getByTestId('inventory-quantity').fill('2');
    await page.getByTestId('inventory-save').click();
    await page.waitForURL(collectionUrl);
    await layout(page, 'List');
    await layout(page, 'Grid');
    await expect(page.getByTestId('inventory-battlewagon')).toContainText('2 models');
  }
}

const browser = await chromium.launch();
try {
  for (const width of [1366, 390, 360]) {
    const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width, height: 844 } });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => {
      if (r.request().resourceType() === 'image' && !r.ok()) errors.push(r.url());
    });
    await page.goto('http://web/faction/orks');
    const cards = page.getByTestId('unit-catalogue-card');
    await cards.first().waitFor();
    const photos = cards.locator('img');
    await expect.poll(() => cards.evaluateAll(async links => {
      if (!links.length) return false;
      return (await Promise.all(links.map(async link => {
        const img = link.querySelector('img');
        if (!img) return false;
        img.loading = 'eager';
        await img.decode();
        const photo = img.getBoundingClientRect();
        const card = link.getBoundingClientRect();
        const labels = link.querySelectorAll('h2, button[data-testid^="datasheet-"]');
        if (photo.width < (innerWidth >= 1300 ? 200 : 150) || Math.abs(photo.width - photo.height) > 1 ||
            getComputedStyle(img).objectFit !== 'contain' ||
            photo.top < card.top || photo.bottom > card.bottom ||
            [...labels].some(label => label.getBoundingClientRect().left < photo.right)) return false;
        return link.isConnected && img.alt === '' && img.naturalWidth > 0 &&
          img.src.startsWith(location.origin + '/') && link.getBoundingClientRect().right <= innerWidth;
      }))).every(Boolean);
    })).toBe(true);
    await page.getByTestId('datasheet-role-battleline').click();
    await page.getByText('Boyz', { exact: true }).waitFor();
    await layout(page, 'Grid');
    const [first, second] = await photos.evaluateAll(items => items.map(img => img.getBoundingClientRect()));
    assert.ok(first.top === second.top && first.right < second.left && first.width >= 125);
    await layout(page, 'List');
    assert.equal(await photos.count(), 2);
    await page.getByTestId('datasheet-role-all').click();
    await page.getByTestId('datasheet-search').fill('battlewagon');
    await cards.nth(1).waitFor({ state: 'detached' });
    assert.equal(await cards.count(), 1);
    await layout(page, 'Grid');
    await expect(page.getByTestId('datasheet-search')).toHaveValue('battlewagon');
    const src = await photos.getAttribute('src');
    await cards.getByTestId('datasheet-points-info').click();
    const points = page.locator('dialog[data-testid^="datasheet-points-info-sheet-"]');
    await expect(points).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(points).toBeHidden();
    await preview(page, cards, 'backdrop');
    await cards.getByRole('link').click();
    await page.waitForURL('**/faction/orks/datasheet/battlewagon');
    const detail = page.getByTestId('datasheet-fluff').locator('img');
    await detail.waitFor();
    await checkPhoto(page, detail);
    assert.equal(await detail.getAttribute('src'), src);
    await preview(page, page);
    await page.goBack();
    await cards.first().waitFor();
    await page.goto('http://web/faction/aeldari');
    await cards.first().waitFor();
    await photos.first().waitFor();
    await checkArmyViews(page);
    assert.deepEqual(errors, []);
    await page.close();
    console.log(`Unit photos passed at ${width}px`);
  }
  // Use a fresh browser profile so settings changes are confined to this run.
  const page = await browser.newPage({ viewport: { width: 1366, height: 844 } });
  await page.goto('http://web/settings');
  await page.getByTestId('theme-dark').click();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByTestId('show-fluff-text-toggle').click();
  await expect(page.getByTestId('show-fluff-text-toggle')).toHaveAttribute('aria-checked', 'false');
  for (const toggle of ['forge-world-units', 'legends-units']) {
    await page.getByTestId(toggle + '-toggle').click();
    await expect(page.getByTestId(toggle + '-toggle')).toHaveAttribute('aria-checked', 'true');
  }
  await page.goto('http://web/faction/orks/datasheet/battlewagon');
  await page.getByTestId('unit-photo').waitFor();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.getByTestId('datasheet-fluff')).toHaveCount(0);
  await checkPhoto(page, page.getByTestId('unit-photo').locator('img'));
  await preview(page, page);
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
    const cards = page.getByTestId('unit-catalogue-card');
    await expect(cards).toHaveCount(data.datasheets.length);
    let results;
    await expect.poll(async () => {
      results = await cards.evaluateAll(async links => Promise.all(links.map(async link => {
        const img = link.querySelector('img');
        if (!img) return null;
        img.loading = 'eager';
        await img.decode();
        return [new URL(link.querySelector('a').href).pathname.split('/').pop(), img.src];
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
