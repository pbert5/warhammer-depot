import { expect, test, type Locator, type Page } from '@playwright/test';

const datasheet = '/faction/orks/datasheet/boyz';
const placementLabel = 'Desktop context popup placement';
const infantryChip = 'keyword-chip-Infantry';

async function setPlacement(page: Page, value: string) {
  await page.goto('/settings');
  const placement = page.getByLabel(placementLabel);
  await placement.selectOption(value);
  await expect(placement).toHaveValue(value);
}

async function bounds(locator: Locator) {
  const box = await locator.boundingBox();
  if (!box) throw new Error('Expected a visible popup or trigger');
  return box;
}

test('uses a tagged catalogue thumbnail when the weapon has no dedicated crop', async ({ page }) => {
  await page.goto('/faction/orks/datasheet/kommandos');
  await page.getByRole('button', { name: 'Ranged weapon icon, Burna', exact: true }).click();
  const popup = page.getByRole('dialog', { name: 'Ranged weapon icon', exact: true });
  const thumbnail = popup.getByRole('img', { name: 'Burna on a miniature' });
  await expect(thumbnail).toHaveAttribute('src', /\/kommandos\/thumbnails\/.*burna/);
  await expect.poll(() => thumbnail.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await expect(popup).toContainText(/Torrent/i);
});

test('opens context popups beside the click and restores focus on Escape', async ({ page }) => {
  await page.goto('/settings');
  await expect(page.getByLabel(placementLabel)).toHaveValue('near-click');
  await page.goto(datasheet);
  const chip = page.getByTestId(infantryChip);
  await chip.click({ position: { x: 4, y: 4 } });
  const trigger = await bounds(chip);

  const dialog = page.getByRole('dialog', { name: 'Infantry' });
  await expect(dialog).toBeVisible();
  const popup = await bounds(dialog);
  const clickX = trigger.x + 4;
  const clickY = trigger.y + 4;
  expect(
    Math.min(Math.abs(popup.x - clickX), Math.abs(popup.x + popup.width - clickX))
  ).toBeLessThan(40);
  expect(
    Math.min(Math.abs(popup.y - clickY), Math.abs(popup.y + popup.height - clickY))
  ).toBeLessThan(40);
  expect(popup.x).toBeGreaterThanOrEqual(0);
  expect(popup.y).toBeGreaterThanOrEqual(0);
  expect(popup.x + popup.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(popup.y + popup.height).toBeLessThanOrEqual(page.viewportSize()!.height);

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(chip).toBeFocused();
  await chip.press('Enter');
  await expect(dialog).toBeVisible();
});

test('saves center placement and centers a datasheet ability', async ({ page }) => {
  await setPlacement(page, 'center');
  await page.reload();
  await expect(page.getByLabel(placementLabel)).toHaveValue('center');
  await page.goto(datasheet);
  await page.getByTestId(/^datasheet-abilities-tag-/).first().click();
  const dialog = page.getByTestId('ability-sheet');
  await expect(dialog).toBeVisible();
  const { width, height } = page.viewportSize()!;
  const popup = await bounds(dialog);
  expect(Math.abs(popup.x + popup.width / 2 - width / 2)).toBeLessThan(2);
  expect(Math.abs(popup.y + popup.height / 2 - height / 2)).toBeLessThan(2);
});

for (const edge of ['top', 'bottom', 'left', 'right'] as const) {
  test(`places the weapon stat key at the ${edge} edge`, async ({ page }) => {
    await setPlacement(page, edge);
    await page.goto(datasheet);
    await page.getByRole('button', { name: /stat key/i }).first().click();
    const dialog = page.getByRole('dialog', { name: 'Weapon stat key' });
    await expect(dialog).toBeVisible();
    const { width, height } = page.viewportSize()!;
    await expect.poll(async () => {
      const popup = await bounds(dialog);
      return Math.abs({
        top: popup.y,
        bottom: height - popup.y - popup.height,
        left: popup.x,
        right: width - popup.x - popup.width
      }[edge]);
    }).toBeLessThan(2);
  });
}

for (const width of [390, 360]) {
  test(`keeps the bottom sheet at ${width}px when desktop placement is center`, async ({ page }) => {
    await setPlacement(page, 'center');
    const height = 844;
    await page.setViewportSize({ width, height });
    await page.goto(datasheet);
    await page.getByTestId(infantryChip).click();
    const dialog = page.getByRole('dialog', { name: 'Infantry' });
    await expect(dialog).toBeVisible();
    await expect.poll(async () => {
      const popup = await bounds(dialog);
      return Math.abs(height - popup.y - popup.height);
    }).toBeLessThan(2);
    expect((await bounds(dialog)).width).toBe(width);
  });
}

for (const width of [1280, 360]) {
  test(`explains inline weapon rules inside an ability and dismisses on the next tap at ${width}px`, async ({ browser, baseURL }) => {
    const context = await browser.newContext({ baseURL, viewport: { width, height: 844 }, hasTouch: true });
    const page = await context.newPage();
    try {
      await page.goto('/faction/orks/datasheet/big-mek-in-mega-armour');
      await page.getByRole('button', { name: /^more dakka$/i }).tap();
      const ability = page.getByTestId('ability-sheet');
      const keyword = ability.getByRole('button', { name: /sustained hits 1/i });
      await keyword.tap();
      const definition = page.getByText('Each critical hit scores 1 additional hit.', { exact: true });
      await expect(definition).toBeVisible();
      const box = await bounds(definition);
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
      await definition.tap();
      await expect(definition).toBeHidden();
      await expect(ability).toBeVisible();
      await keyword.press('Enter');
      await expect(definition).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(definition).toBeHidden();
      await expect(ability).toBeVisible();
    } finally {
      await context.close();
    }
  });
}
