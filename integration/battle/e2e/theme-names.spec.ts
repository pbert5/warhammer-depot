import { expect, test } from './fixtures';

test('Transfem and Nyan show the same catalogue aliases and preserve original search terms', async ({
  page
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const theme = page.locator('html');
  const heading = page.getByRole('heading', { level: 1 });

  for (const [name, id, width] of [
    ['Transfem Puppygirl', 'puppygirl', 1280],
    ['Nyan', 'neon', 390]
  ] as const) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/settings');
    await page.getByRole('radio', { name, exact: true }).check();
    await expect(theme).toHaveAttribute('data-depot-theme', id);
    if (id === 'puppygirl') {
      await expect(page.getByRole('switch', { name: 'Extreme Puppygirl' })).not.toBeChecked();
    }

    await page.goto('/faction/orks');
    const search = page.getByTestId('datasheet-search');
    await search.fill('Bigboss');
    await expect(search).toHaveValue('Bigboss');
    await page.getByText('Girl Boss', { exact: true }).first().click();
    await expect(page).toHaveURL(/\/faction\/orks\/datasheet\/bigboss$/);
    await expect(heading).toHaveText('Girl Boss');
    await expect(page.getByTestId('datasheet-profile')).toContainText('Girl Boss');

    await page.setViewportSize({ width: 360, height: 844 });
    await page.goto('/faction/orks/datasheet/breaka-boyz');
    await expect(heading).toHaveText('Breakup Boys');
    await page.goto('/faction/orks/datasheet/gorkanaut');
    await expect(heading).toHaveText('Gorkanaut: Heavy Metal Femme');
    await expect(heading).toHaveCSS('white-space', 'normal');
    const overflow = await page.locator('#app-content').evaluate(
      (element) => element.scrollWidth - element.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);
  }

  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Classic Depot', exact: true }).check();
  await expect(theme).toHaveAttribute('data-depot-theme', 'classic');
  await page.goto('/faction/orks/datasheet/bigboss');
  await expect(heading).toHaveText('Bigboss');
});
