import { expect, test } from './fixtures';
import { createRoster, resetClientState } from './utils';

test.use({ hasTouch: true });

test('explains the Stompa’s weapon keywords on the correct profiles in the card and sheet', async ({ page }) => {
  await resetClientState(page);
  const roster = await createRoster(page, { factionLabel: 'Orks' });
  await page.getByTestId('add-units-button').click();
  await page.getByTestId('datasheet-search').fill('Stompa', { timeout: 60_000 });
  await page.getByTestId('add-datasheet-stompa').click();
  await page.getByRole('button', { name: /Review Selection/i }).click();
  await page.getByTestId('unit-selection-summary').getByRole('button', { name: 'Confirm' }).click();
  await expect(page).toHaveURL(roster.rosterEditUrl);
  await page.goto(roster.rosterBaseUrl);

  const card = page.getByTestId('roster-unit-card-stompa');
  const gatler = card.getByRole('group', { name: 'Supa-gatler', exact: true });
  const aimed = gatler.locator('.attack-row').filter({ hasText: 'Aimed' });
  const pointBlank = gatler.locator('.attack-row').filter({ hasText: 'Point Blank' });
  const lethalHits = page.getByRole('button', { name: /Lethal Hits/i });
  const marker = aimed.locator(lethalHits);
  await expect(marker).toHaveText('LH*');
  await expect(aimed.getByRole('button', { name: /Sustained Hits 1/i })).toHaveText('SH1');
  await expect(pointBlank.locator(lethalHits)).toHaveCount(0);
  await expect(card.locator('.attack-row').filter({ hasText: 'Big Shoota' }).locator(lethalHits)).toHaveText('LH*');
  await expect(card.getByRole('button', { name: /^Cleave 4/i })).toHaveText('C4');

  // Fit the markers beside the profile, even where the weapon name needs its own line.
  for (const width of [390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await card.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    const markers = card.getByTestId('attack-summary').locator('button.weapon-marker');
    await expect(markers).toHaveCount(6);
    expect(await markers.evaluateAll(buttons => buttons.every(button => {
      const range = button.closest('.attack-row')!.querySelector('.weapon-profile-stats > button')!.getBoundingClientRect();
      const mark = button.getBoundingClientRect();
      return mark.top < range.bottom && mark.bottom > range.top;
    }))).toBe(true);
  }

  await marker.press('Enter');
  const popup = page.getByRole('dialog', { name: /Lethal Hits/i });
  await expect(popup).toContainText(/automatic wound/i);
  await expect(popup).toContainText(/neither MONSTER nor VEHICLE/i);
  await expect(popup).toContainText(/11th edition.*Core Rules/i);
  await page.keyboard.press('Escape');
  await expect(popup).toBeHidden();
  await expect(marker).toBeFocused();

  await card.getByRole('button', { name: /Unit sheet for Stompa/ }).click();
  const sheet = page.getByTestId('unit-sheet').getByTestId('attack-summary');
  const sheetMarker = sheet.getByRole('group', { name: 'Supa-gatler', exact: true }).locator(lethalHits);
  for (const width of [1280, 390, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(sheetMarker).toBeVisible();
    expect(await sheet.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true);
    if (width === 1280) await sheetMarker.press('Space');
    else await sheetMarker.tap();
    await expect(popup).toBeVisible();
    await expect.poll(() => popup.evaluate(dialog => {
      const { top, right, bottom, left } = dialog.getBoundingClientRect();
      return top >= 0 && left >= 0 && right <= window.innerWidth && bottom <= window.innerHeight;
    })).toBe(true);
    await page.keyboard.press('Escape');
    await expect(sheetMarker).toBeFocused();
  }
});
