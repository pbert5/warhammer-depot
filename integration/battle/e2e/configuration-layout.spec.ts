import { expect, test } from './fixtures';
import type { Page } from '@playwright/test';

const widths = [1480, 1220, 920, 760, 390, 360] as const;
const sheets = [
  'overview',
  'appearance',
  'symbols',
  'factions',
  'usage',
  'units',
  'images',
  'packs',
  'transfer'
] as const;

type LayoutReport = {
  viewport: number;
  documentWidth: number;
  widestRight: number;
  horizontalOverflow: Array<{ tag: string; role: string; overflow: string }>;
};

async function layoutReport(page: Page) {
  return page.evaluate<LayoutReport>(() => {
    const viewport = document.documentElement.clientWidth;
    const nodes = [...document.querySelectorAll<HTMLElement>('*')];
    const horizontalOverflow = nodes
      .filter((node) => node.scrollWidth > node.clientWidth + 1)
      .filter((node) => !['CAPTION', 'LABEL'].includes(node.tagName))
      .map((node) => ({
        tag: node.tagName.toLowerCase(),
        role: node.getAttribute('role') ?? '',
        overflow: getComputedStyle(node).overflowX
      }))
      .filter(({ overflow }) => ['auto', 'scroll'].includes(overflow))
      .slice(0, 20);
    const widestRight = Math.max(
      document.documentElement.scrollWidth,
      ...nodes.map((node) => Math.ceil(node.getBoundingClientRect().right))
    );
    return {
      viewport,
      documentWidth: document.documentElement.scrollWidth,
      widestRight,
      horizontalOverflow
    };
  });
}

async function openSheet(page: Page, sheet: string) {
  const picker = page.getByLabel('Configuration sheet', { exact: true });
  if (await picker.isVisible().catch(() => false)) {
    await picker.selectOption(sheet);
    return;
  }
  const label = sheet === 'factions' ? 'Faction symbols' : sheet;
  await page.getByRole('button', { name: new RegExp('^' + label + '$', 'i') }).click();
}

test.describe('Configuration responsive layout', () => {
  for (const width of widths) {
    test('fits all configuration sheets at ' + width + 'px', async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      for (const sheet of sheets) {
        await page.goto('/settings/configuration?sheet=' + sheet);
        await expect(page.getByTestId('configuration-editor')).toBeVisible();
        const report = await layoutReport(page);
        expect(report.viewport, sheet + ' at ' + width + 'px').toBe(width);
        expect(report.documentWidth, sheet + ' at ' + width + 'px').toBeLessThanOrEqual(width + 1);
        expect(report.widestRight, sheet + ' at ' + width + 'px').toBeLessThanOrEqual(width + 1);
        expect(
          report.horizontalOverflow,
          sheet + ' at ' + width + 'px has an uncontained horizontal scroller'
        ).toEqual([]);
      }
    });
  }

  test('keeps the picker bounded and unit details usable on a phone', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await page.goto('/settings/configuration?sheet=symbols');
    const target = page.locator('.configuration-symbol-target-row button').first();
    await expect(target).toBeVisible();
    await expect(page.locator('.configuration-symbol-picker')).toBeVisible();
    expect(
      await page.locator('.configuration-main').evaluate((node) => node.scrollHeight)
    ).toBeLessThan(1000);
    await openSheet(page, 'units');
    await page.getByLabel('Search units').fill('boyz');
    const row = page.getByTestId('unit-row-breaka-boyz');
    await row.getByRole('button', { name: 'Edit Breaka Boyz' }).click();
    await expect(row.getByLabel('Breaka Boyz headings')).toBeVisible();
    expect((await layoutReport(page)).widestRight).toBeLessThanOrEqual(361);
    await row.getByRole('button', { name: 'Collapse Breaka Boyz' }).click();
    await expect(row.getByLabel('Breaka Boyz headings')).toBeHidden();
  });

  test('mobile sheet navigation stays reachable and appearance drafts can be discarded', async ({
    page
  }) => {
    for (const width of [390, 360]) {
      await page.setViewportSize({ width, height: 844 });
      await page.goto('/settings/configuration?sheet=appearance');
      await expect(page.getByTestId('configuration-editor')).toBeVisible();
      await openSheet(page, 'transfer');
      await expect(page.getByRole('heading', { name: /import and export/i })).toBeVisible();
      await openSheet(page, 'appearance');
      const preview = page.getByRole('button', {
        name: /preview without my overrides/i
      });
      await preview.click();
      await expect(preview).toHaveAttribute('aria-pressed', 'true');
      await preview.click();
      await expect(preview).toHaveAttribute('aria-pressed', 'false');
      const scale = page.getByLabel('Edit Text scale', { exact: true });
      await page.getByRole('button', { name: 'Compare layers' }).click();
      await expect(page.locator('.appearance-effective').first()).toBeVisible();
      expect((await layoutReport(page)).horizontalOverflow).toEqual([]);
      await scale.fill('123');
      await expect(page.getByRole('button', { name: 'Save changes' })).toBeInViewport();
      await expect(page.getByRole('button', { name: 'Discard draft' })).toBeVisible();
      await page.getByRole('button', { name: 'Discard draft' }).click();
      await expect(scale).not.toHaveValue('123');
      const report = await layoutReport(page);
      expect(report.documentWidth).toBeLessThanOrEqual(width + 1);
      expect(report.widestRight).toBeLessThanOrEqual(width + 1);
    }
  });
});
