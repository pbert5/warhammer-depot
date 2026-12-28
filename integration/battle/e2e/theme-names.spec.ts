import { expect, test } from './fixtures';

test('Transfem and Extreme Nyan show the same catalogue aliases and preserve original search terms', async ({
  baseURL,
  page,
  request
}) => {
  const created = await request.post('/api/profiles', {
    data: { displayName: 'E2E theme aliases', kind: 'e2e' }
  });
  await expect(created).toBeOK();
  const { id } = (await created.json()) as { id: string };
  await page.context().setExtraHTTPHeaders({ 'x-depot-profile-id': id });
  await page.context().addCookies([{ name: 'depot_profile_id', value: id, url: baseURL! }]);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const theme = page.locator('html');
  const heading = page.getByRole('heading', { level: 1 });

  for (const [name, id, width] of [
    ['Transfem Puppygirl', 'puppygirl', 1280],
    ['Nyan', 'neon', 390]
  ] as const) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto('/settings');
    await page.getByRole('radio', { name, exact: true }).click();
    await expect(theme).toHaveAttribute('data-depot-theme', id);
    if (id === 'neon') {
      const extreme = page.getByRole('switch', { name: 'Extreme Nyan' });
      await expect(extreme).not.toBeChecked();
      await extreme.click();
      await expect(extreme).toBeChecked();
    } else {
      await expect(page.getByRole('switch', { name: 'Extreme Puppygirl' })).not.toBeChecked();
    }

    await page.goto('/faction/orks?q=Breaka+Boyz');
    const search = page.getByTestId('datasheet-search');
    await expect(search).toHaveValue('Breaka Boyz');
    await page.getByTestId('datasheet-results').getByText('Breakup Boys', { exact: true }).click();
    await expect(page).toHaveURL(/\/faction\/orks\/datasheet\/breaka-boyz$/);
    await expect(heading).toHaveText('Breakup Boys');

    await page.goto('/faction/orks/datasheet/bigboss');
    await expect(page).toHaveURL(/\/faction\/orks\/datasheet\/bigboss$/);
    await expect(heading).toHaveText('Girl Boss');
    await expect(page.getByTestId('datasheet-profile')).toContainText('Girl Boss');

    await page.setViewportSize({ width: 360, height: 844 });
    await page.goto('/faction/orks/datasheet/gorkanaut');
    await expect(heading).toHaveText('Gorkanaut: Heavy Metal Femme');
    await expect(heading).toHaveCSS('white-space', 'normal');
    const overflow = await page.locator('#app-content').evaluate(
      (element) => element.scrollWidth - element.clientWidth
    );
    expect(overflow).toBeLessThanOrEqual(1);

    await page.goto('/faction/emperor-s-children');
    await expect(heading).toHaveText("Emperor's Good Girls");
  }

  await page.goto('/settings');
  await page.getByRole('radio', { name: 'Classic Depot', exact: true }).click();
  await expect(theme).toHaveAttribute('data-depot-theme', 'classic');
  await page.goto('/faction/orks/datasheet/bigboss');
  await expect(heading).toHaveText('Bigboss');
});
